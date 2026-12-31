import type { Band } from "../types";

/** The half-way gap between two rows, so no row is cut in two. */
function middleGap({ shapes, printed }: Band): number {
  const rows = shapes.filter((s) => s.kind === "text" && s.y < printed.bottom);
  const baselines = [...new Set(rows.map((r) => r.y))].sort((a, b) => a - b);
  const middle = (printed.top + printed.bottom) / 2;
  const next = baselines.findIndex((y) => y > middle);
  const size = rows.find((r) => r.y === baselines[next]);
  const capHeight = size?.kind === "text" ? size.size * 0.72 : 0;
  return (baselines[next - 1] + baselines[next] - capHeight) / 2;
}

/**
 * The printed part laid flat, in two halves side by side so the times stay
 * readable. Shown when the browser cannot draw 3D.
 */
export function BandFlat({ band }: { band: Band }) {
  const { top, bottom } = band.printed;
  const gap = middleGap(band);
  const height = Math.max(gap - top, bottom - gap);
  const halves = [top, gap];

  return (
    <div role="img" aria-label="Your pace band, laid flat" className="flex h-full justify-start gap-3 p-2">
      {halves.map((from, half) => {
        const length = half === 0 ? gap - top : bottom - gap;
        return (
          <svg key={half} viewBox={`0 ${from} ${band.widthMm} ${height}`} className="h-full">
            <svg x={0} y={from} width={band.widthMm} height={length} viewBox={`0 ${from} ${band.widthMm} ${length}`}>
              <rect x={0} y={from} width={band.widthMm} height={length} fill="#fff" />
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
          </svg>
        );
      })}
    </div>
  );
}
