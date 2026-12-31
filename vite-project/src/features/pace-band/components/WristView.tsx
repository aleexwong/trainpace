import { useCallback, useEffect, useRef, useState } from "react";
import { createWristScene, type WristScene } from "../wrist-scene";
import type { Band } from "../types";
import { BandFlat } from "./BandFlat";

const DEGREES_PER_PX = 0.6;

const reducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Default export so the page can load Three.js in its own chunk. */
export default function WristView({ band }: { band: Band }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const sceneRef = useRef<WristScene | null>(null);
  const turn = useRef(0);
  const frame = useRef(0);
  const drag = useRef<{ x: number; y: number; time: number; speed: number } | null>(null);
  const [failed, setFailed] = useState(false);

  const setTurn = useCallback((degrees: number) => {
    // Keep the value in -180..180 so the wrist can turn without end.
    turn.current = ((((degrees + 180) % 360) + 360) % 360) - 180;
    sceneRef.current?.setTurn(turn.current);
    canvasRef.current?.setAttribute("aria-valuenow", String(Math.round(turn.current)));
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current!;
    let scene: WristScene;
    try {
      scene = createWristScene(canvas);
    } catch {
      setFailed(true);
      return;
    }
    sceneRef.current = scene;
    const observer = new ResizeObserver(() => scene.resize());
    observer.observe(canvas);

    // Rock the wrist once, to show that it turns.
    if (!reducedMotion()) {
      const start = performance.now();
      const rock = (now: number) => {
        const t = Math.min(1, Math.max(0, now - start) / 1400);
        setTurn(-28 * Math.sin(t * Math.PI * 2) * (1 - t));
        if (t < 1) frame.current = requestAnimationFrame(rock);
      };
      frame.current = requestAnimationFrame(rock);
    }
    return () => {
      cancelAnimationFrame(frame.current);
      observer.disconnect();
      sceneRef.current = null;
      scene.dispose();
    };
  }, [setTurn]);

  useEffect(() => sceneRef.current?.setBand(band), [band]);

  /** Let the wrist run on after a swipe, like a scrolling list. */
  const release = () => {
    const last = drag.current;
    drag.current = null;
    if (!last || reducedMotion() || performance.now() - last.time > 80) return;
    let { speed } = last;
    let before = performance.now();
    const glide = (now: number) => {
      const elapsed = Math.max(0, now - before);
      before = now;
      speed *= Math.exp(-elapsed / 300);
      setTurn(turn.current + speed * elapsed);
      if (Math.abs(speed) > 0.01) frame.current = requestAnimationFrame(glide);
    };
    frame.current = requestAnimationFrame(glide);
  };

  return (
    <>
      <canvas
        ref={canvasRef}
        role="slider"
        tabIndex={0}
        aria-label="Turn wrist"
        aria-valuemin={-180}
        aria-valuemax={180}
        aria-valuenow={0}
        // Up and down on a phone still scrolls the page; sideways turns the wrist.
        className={`h-full w-full cursor-grab touch-pan-y rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring active:cursor-grabbing ${failed ? "hidden" : "block"}`}
        onKeyDown={(e) => {
          const step = { ArrowRight: 10, ArrowDown: 10, ArrowLeft: -10, ArrowUp: -10 }[e.key];
          if (!step) return;
          e.preventDefault();
          cancelAnimationFrame(frame.current);
          setTurn(turn.current + step);
        }}
        onPointerDown={(e) => {
          cancelAnimationFrame(frame.current);
          e.currentTarget.setPointerCapture(e.pointerId);
          drag.current = { x: e.clientX, y: e.clientY, time: performance.now(), speed: 0 };
        }}
        onPointerMove={(e) => {
          const last = drag.current;
          if (!last) return;
          const time = performance.now();
          const moved = (e.clientX - last.x + e.clientY - last.y) * DEGREES_PER_PX;
          const speed = moved / Math.max(8, time - last.time);
          setTurn(turn.current + moved);
          drag.current = { x: e.clientX, y: e.clientY, time, speed: last.speed * 0.4 + speed * 0.6 };
        }}
        onPointerUp={release}
        onPointerCancel={() => {
          drag.current = null;
        }}
      />
      {failed && <BandFlat band={band} />}
    </>
  );
}
