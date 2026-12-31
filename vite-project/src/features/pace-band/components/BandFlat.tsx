import type { Band } from "../types";

/** The band laid flat. Shown when the browser cannot draw 3D. */
export function BandFlat({ band }: { band: Band }) {
  return (
    <svg
      viewBox={`0 0 ${band.widthMm} ${band.lengthMm}`}
      className="mx-auto h-full bg-white"
      role="img"
      aria-label="Your pace band, laid flat"
    >
      {band.shapes.map((s, i) => {
        const fill = `rgb(${Array(3).fill(Math.round(s.gray * 255)).join(",")})`;
        return s.kind === "rect" ? (
          <rect key={i} x={s.x} y={s.y} width={s.w} height={s.h} fill={fill} />
        ) : (
          <text
            key={i}
            x={s.x}
            y={s.y}
            fontSize={s.size}
            fill={fill}
            fontWeight="bold"
            fontFamily="Helvetica, Arial, sans-serif"
          >
            {s.text}
          </text>
        );
      })}
    </svg>
  );
}
