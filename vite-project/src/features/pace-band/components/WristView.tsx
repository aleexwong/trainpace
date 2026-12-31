import { useEffect, useRef, useState } from "react";
import { createWristScene, type WristScene } from "../wrist-scene";
import type { Band } from "../types";
import { BandFlat } from "./BandFlat";

interface WristViewProps {
  band: Band;
  turn: number;
  onTurn: (degrees: number) => void;
}

/** Default export so the page can load Three.js in its own chunk. */
export default function WristView({ band, turn, onTurn }: WristViewProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const sceneRef = useRef<WristScene | null>(null);
  const [failed, setFailed] = useState(false);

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
    return () => {
      observer.disconnect();
      sceneRef.current = null;
      scene.dispose();
    };
  }, []);

  useEffect(() => sceneRef.current?.setBand(band), [band]);
  useEffect(() => sceneRef.current?.setTurn(turn), [turn]);

  // Up and down on a phone still scrolls the page (touch-pan-y); sideways
  // turns the wrist. A mouse can drag either way.
  const drag = useRef<{ x: number; y: number; turn: number } | null>(null);
  const endDrag = () => {
    drag.current = null;
  };

  return (
    <>
      <canvas
        ref={canvasRef}
        role="img"
        aria-label={`Pace band on a ${band.wristMm / 10} cm wrist`}
        className={`h-full w-full cursor-grab touch-pan-y active:cursor-grabbing ${failed ? "hidden" : "block"}`}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          drag.current = { x: e.clientX, y: e.clientY, turn };
        }}
        onPointerMove={(e) => {
          if (!drag.current) return;
          const moved = e.clientX - drag.current.x + (e.clientY - drag.current.y);
          onTurn(Math.max(-180, Math.min(180, Math.round(drag.current.turn + moved * 0.6))));
        }}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
      />
      {failed && <BandFlat band={band} />}
    </>
  );
}
