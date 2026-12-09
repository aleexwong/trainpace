import "./hero-topo.css";

// A real map, not a drawing: the Newton Hills stretch of the Boston Marathon
// (Wellesley Lower Falls to Cleveland Circle, roughly miles 15.5 to 22.5).
//
// - Contours: 5 m interval, every 25 m drawn heavier, traced from the AWS
//   Terrain Tiles DEM (USGS 1/3 arc-second data in this area) at zoom 14.
//   They live in a static file so ~76 KB of path data stays out of the JS bundle.
// - Route: the course geometry from OpenStreetMap relation 11680552 (ODbL),
//   projected into the same Web Mercator frame as the contours.
//
// Both share the 1600x900 viewBox, so the route sits on the terrain it really
// crosses. To regenerate, project new data into this frame the same way.
const ROUTE =
  "M500.0,458.8L528.3,432.7L534.4,425.9L539.1,416.8L550.6,383.5L556.6,373.2L566.8,361.4L570.5,358.8L575.0,357.3L599.4,353.7L621.7,343.7L660.9,307.7L676.4,300.1L689.3,277.8L694.5,270.7L733.2,231.4L755.9,180.5L764.8,167.2L777.6,179.3L792.4,186.1L802.3,187.8L842.6,188.9L857.6,192.6L869.2,199.1L888.5,215.1L895.8,218.4L902.3,219.5L913.6,219.1L919.6,217.9L925.0,215.7L933.9,209.9L938.5,209.0L944.5,209.9L959.2,216.5L965.8,217.4L970.9,215.7L986.3,207.1L995.1,204.1L1004.9,203.3L1016.7,204.8L1022.1,204.6L1028.3,203.2L1041.5,197.6L1053.5,196.2L1063.7,197.9L1078.2,203.6L1085.9,205.5L1093.7,205.9L1110.6,204.2L1122.5,205.7L1127.9,208.3L1134.6,213.9L1145.1,227.6L1152.5,230.7L1158.4,230.1L1167.4,226.7L1173.4,225.5L1209.9,224.4L1225.3,222.8L1241.8,219.8L1256.8,220.6L1289.2,225.8L1296.7,226.1L1304.8,223.8L1318.4,214.7L1324.3,212.8L1330.8,212.2L1344.2,214.7L1351.8,213.3L1355.1,211.0L1369.7,194.1L1375.6,190.0L1385.8,185.3L1406.9,180.4L1424.6,178.9L1456.1,180.0L1471.6,182.6L1488.4,188.9L1512.6,203.2L1517.5,204.1L1520.0,203.3";

const START = { x: 500, y: 458.8 };
const FINISH = { x: 1520, y: 203.3 };
// Highest point of the segment on the DEM (73 m): the top of Heartbreak Hill.
const HEARTBREAK = { x: 1296.7, y: 226.1 };

/** Animated topo map of the real Newton Hills: the course draws in, then a pace dot runs it. */
export function HeroTopo() {
  return (
    <svg
      className="tp-topo absolute inset-0 h-full w-full"
      viewBox="0 0 1600 900"
      preserveAspectRatio="xMaxYMid slice"
      aria-hidden="true"
    >
      <image
        href="/images/landing/newton-hills-contours.svg"
        width="1600"
        height="900"
        className="tp-topo-contours"
      />
      <path d={ROUTE} pathLength={1} className="tp-topo-route-glow" />
      <path id="tp-topo-route" d={ROUTE} pathLength={1} className="tp-topo-route" />
      <circle cx={START.x} cy={START.y} r="7" className="tp-topo-marker" />
      <circle cx={FINISH.x} cy={FINISH.y} r="7" className="tp-topo-marker tp-topo-finish" />

      <g className="tp-topo-label font-display">
        <line x1={HEARTBREAK.x} y1={HEARTBREAK.y - 8} x2={HEARTBREAK.x} y2={HEARTBREAK.y - 40} />
        <text x={HEARTBREAK.x} y={HEARTBREAK.y - 50} textAnchor="middle">
          Heartbreak Hill · 73 m
        </text>
      </g>
      <text x="1568" y="862" textAnchor="end" className="tp-topo-caption font-display">
        Boston Marathon, Newton Hills · 5 m contours · Route © OpenStreetMap contributors
      </text>

      <g className="tp-topo-dot">
        <circle r="16" className="tp-topo-dot-pulse" />
        <circle r="6" />
        <animateMotion dur="14s" begin="2.6s" repeatCount="indefinite" rotate="auto">
          <mpath href="#tp-topo-route" />
        </animateMotion>
      </g>
    </svg>
  );
}
