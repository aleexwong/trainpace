import { useCallback, useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import type { ArmModel } from "../arm-model";
import { createWristScene, type View, type WristScene } from "../wrist-scene";
import type { Band, Hand } from "../types";
import { BandFlat } from "./BandFlat";

const DEGREES_PER_PX = 0.55;
const MAX_ZOOM = 3;
/** Seen from the elbow side, so each hand gets the mirrored angle. */
const startView = (hand: Hand): View => ({ roll: 0, yaw: hand === "left" ? -14 : 14, zoom: 1 });
const HANDS: { value: Hand; label: string }[] = [
  { value: "left", label: "Left" },
  { value: "right", label: "Right" },
];

const reducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

interface WristViewProps {
  arm: ArmModel;
  band: Band;
  hand: Hand;
  onHandChange: (hand: Hand) => void;
}

/** Default export so the page can load Three.js in its own chunk. */
export default function WristView({ arm, band, hand, onHandChange }: WristViewProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const sceneRef = useRef<WristScene | null>(null);
  const view = useRef<View>(startView(hand));
  const shownHand = useRef(hand);
  const frame = useRef(0);
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  /** Degrees per millisecond of the current drag. */
  const speed = useRef({ roll: 0, yaw: 0, time: 0 });
  const [failed, setFailed] = useState(false);

  const move = useCallback((change: Partial<View>) => {
    view.current = { ...view.current, ...change };
    sceneRef.current?.setView(view.current);
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current!;
    let scene: WristScene;
    try {
      scene = createWristScene(canvas, arm);
    } catch {
      setFailed(true);
      return;
    }
    sceneRef.current = scene;
    scene.setHand(shownHand.current);
    scene.setView(view.current);
    const observer = new ResizeObserver(() => scene.resize());
    observer.observe(canvas);

    // Swing into place once, to show that this is an object you can turn.
    if (!reducedMotion()) {
      const start = performance.now();
      const to = startView(shownHand.current);
      const swing = (now: number) => {
        const left = (1 - Math.min(1, Math.max(0, now - start) / 1600)) ** 3;
        move({ yaw: to.yaw - Math.sign(to.yaw) * 95 * left, roll: to.roll - 50 * left });
        if (left > 0) frame.current = requestAnimationFrame(swing);
      };
      frame.current = requestAnimationFrame(swing);
    }
    return () => {
      cancelAnimationFrame(frame.current);
      observer.disconnect();
      sceneRef.current = null;
      scene.dispose();
    };
  }, [arm, move]);

  useEffect(() => sceneRef.current?.setBand(band), [band]);

  useEffect(() => {
    if (hand === shownHand.current) return;
    shownHand.current = hand;
    cancelAnimationFrame(frame.current);
    sceneRef.current?.setHand(hand);
    move(startView(hand));
  }, [hand, move]);

  /** Let the arm run on after a swipe, like a scrolling list. */
  const glide = () => {
    let { roll, yaw } = speed.current;
    if (reducedMotion() || performance.now() - speed.current.time > 80) return;
    let before = performance.now();
    const step = (now: number) => {
      const elapsed = Math.max(0, now - before);
      before = now;
      const slow = Math.exp(-elapsed / 300);
      roll *= slow;
      yaw *= slow;
      move({ roll: view.current.roll + roll * elapsed, yaw: view.current.yaw + yaw * elapsed });
      if (Math.hypot(roll, yaw) > 0.01) frame.current = requestAnimationFrame(step);
    };
    frame.current = requestAnimationFrame(step);
  };

  const spread = () => {
    const [a, b] = [...pointers.current.values()];
    return Math.hypot(a.x - b.x, a.y - b.y);
  };

  const onPointerMove = (e: React.PointerEvent) => {
    const last = pointers.current.get(e.pointerId);
    if (!last) return;
    const point = { x: e.clientX, y: e.clientY };

    if (pointers.current.size === 2) {
      const before = spread();
      pointers.current.set(e.pointerId, point);
      const zoom = view.current.zoom * (spread() / Math.max(1, before));
      move({ zoom: Math.min(MAX_ZOOM, Math.max(1, zoom)) });
      return;
    }

    pointers.current.set(e.pointerId, point);
    const roll = (point.y - last.y) * DEGREES_PER_PX;
    const yaw = -(point.x - last.x) * DEGREES_PER_PX;
    move({ roll: view.current.roll + roll, yaw: view.current.yaw + yaw });
    const time = performance.now();
    const elapsed = Math.max(8, time - speed.current.time);
    speed.current = {
      roll: speed.current.roll * 0.4 + (roll / elapsed) * 0.6,
      yaw: speed.current.yaw * 0.4 + (yaw / elapsed) * 0.6,
      time,
    };
  };

  return (
    <>
      <canvas
        ref={canvasRef}
        role="img"
        tabIndex={0}
        aria-label={`Pace band on a ${band.wristMm / 10} cm ${hand} wrist, in 3D. Use the arrow keys to turn it, and plus and minus to zoom.`}
        className={cn("h-full w-full cursor-grab touch-none focus:outline-none active:cursor-grabbing", failed ? "hidden" : "block")}
        onKeyDown={(e) => {
          const { roll, yaw, zoom } = view.current;
          const change = {
            ArrowUp: { roll: roll - 10 },
            ArrowDown: { roll: roll + 10 },
            ArrowLeft: { yaw: yaw + 10 },
            ArrowRight: { yaw: yaw - 10 },
            "+": { zoom: Math.min(MAX_ZOOM, zoom * 1.2) },
            "=": { zoom: Math.min(MAX_ZOOM, zoom * 1.2) },
            "-": { zoom: Math.max(1, zoom / 1.2) },
          }[e.key];
          if (!change) return;
          e.preventDefault();
          cancelAnimationFrame(frame.current);
          move(change);
        }}
        onDoubleClick={() => {
          cancelAnimationFrame(frame.current);
          move(startView(hand));
        }}
        onPointerDown={(e) => {
          cancelAnimationFrame(frame.current);
          e.currentTarget.setPointerCapture(e.pointerId);
          pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
          speed.current = { roll: 0, yaw: 0, time: performance.now() };
        }}
        onPointerMove={onPointerMove}
        onPointerUp={(e) => {
          const wasPinch = pointers.current.size > 1;
          pointers.current.delete(e.pointerId);
          if (!wasPinch) glide();
          speed.current = { roll: 0, yaw: 0, time: 0 };
        }}
        onPointerCancel={(e) => pointers.current.delete(e.pointerId)}
      />
      {failed ? (
        <BandFlat band={band} />
      ) : (
        <div role="group" aria-label="Wrist" className="absolute bottom-2 left-2 flex rounded-lg bg-white p-0.5 text-sm">
          {HANDS.map(({ value, label }) => (
            <button
              key={value}
              type="button"
              aria-pressed={hand === value}
              onClick={() => onHandChange(value)}
              // Taller than it looks: 44 px to tap.
              className={cn(
                "relative h-8 w-14 rounded-md p-0 before:absolute before:-inset-y-1.5 before:inset-x-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                hand === value ? "bg-gray-200 text-gray-900" : "text-gray-600"
              )}
            >
              {label}
            </button>
          ))}
        </div>
      )}
    </>
  );
}
