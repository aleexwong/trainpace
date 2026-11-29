const LONGITUDE_SCALE = Math.cos(49.28 * Math.PI / 180);
const START = [-123.1093, 49.2432]; // Queen Elizabeth Park, Midlothian Avenue
const FINISH = [-123.1224, 49.2880]; // West Pender Street near Thurlow

function separation([lon0, lat0], [lon1, lat1]) {
  return Math.hypot((lon0 - lon1) * LONGITUDE_SCALE, lat0 - lat1) * 111195;
}

function interpolate(points, target, column = 1) {
  let left = 0, right = points.length - 1;
  while (right - left > 1) {
    const middle = Math.floor((left + right) / 2);
    if (target < points[middle][0]) right = middle;
    else left = middle;
  }
  const a = points[left], b = points[right];
  const weight = Math.max(0, Math.min(1, (target - a[0]) / (b[0] - a[0])));
  return a[column] + weight * (b[column] - a[column]);
}

function raceProfile(buffer, year) {
  const {sessions, records} = decodeFit(buffer);
  const running = sessions.filter(session => session[5] === 1 && session[7] > 0 && session[9] > 0);
  if (running.length !== 1) throw new Error(`${year}: choose a FIT file with one running session.`);
  const raw = running[0];
  const race = {
    label: `BMO Half Marathon ${year}`,
    start: raw[2],
    elapsed: raw[7] / 1000,
    metres: raw[9] / 100,
    fastestKm: null,
  };
  const date = new Date((race.start + FIT_EPOCH) * 1000);
  if (Number.isNaN(date.getTime())) throw new Error(`${year}: the FIT start time is missing.`);
  const dateParts = new Intl.DateTimeFormat("en-CA", {timeZone: "America/Vancouver", year: "numeric", month: "2-digit", day: "2-digit"}).formatToParts(date);
  const parts = Object.fromEntries(dateParts.map(({type, value}) => [type, value]));
  const raceDate = `${parts.year}-${parts.month}-${parts.day}`;
  const expected = year === 2025 ? "2025-05-04" : "2026-05-03";
  if (raceDate !== expected || race.metres < 20000 || race.metres > 22500) {
    throw new Error(`${year}: choose the BMO half-marathon FIT file for ${expected}.`);
  }
  const byDistance = new Map([[0, 0], [HALF, race.elapsed]]);
  const byPosition = new Map();
  const byElevation = new Map();
  for (const row of records) {
    const time = row.time - race.start;
    if (time < -1 || time > race.elapsed + 1) continue;
    const km = row.metres / race.metres * HALF;
    if (km > 0 && km < HALF && time > 0 && time < race.elapsed) byDistance.set(km, time);
    if (row.lon !== undefined && row.lat !== undefined) byPosition.set(time, [row.lon, row.lat]);
    if (row.elevation !== undefined) byElevation.set(time, row.elevation);
  }
  const order = (a, b) => a[0] - b[0];
  const times = [...byDistance].sort(order);
  const positions = [...byPosition].map(([time, xy]) => [time, ...xy]).sort(order);
  const altitudes = [...byElevation].sort(order);
  const range = series => series.length > 30 && series[0][0] < 30 && series.at(-1)[0] > race.elapsed - 30;
  if (times.length < 30 || times.some(([km, time], i) => i > 0 &&
      (time < times[i-1][1] || km - times[i-1][0] > .5)) || !range(positions) || !range(altitudes) ||
      separation(positions[0].slice(1), START) > 350 || separation(positions.at(-1).slice(1), FINISH) > 350) {
    throw new Error(`${year}: the file needs continuous distance, GPS and elevation records on the BMO course.`);
  }
  const time = km => interpolate(times, km);
  return {
    race, time,
    xy: km => {
      const seconds = time(km);
      return [interpolate(positions, seconds), interpolate(positions, seconds, 2)];
    },
    elevation: km => interpolate(altitudes, time(km)),
  };
}

function makeComparison(first, second) {
  const reference = raceProfile(first, 2025);
  const latest = raceProfile(second, 2026);
  const edges = [...Array.from({length: 22}, (_, i) => i), HALF];
  const samples = [...Array.from({length: 844}, (_, i) => i / 40), HALF];
  const anchors = [...new Set([...samples.filter((_, i) => i % 2 === 0), ...edges, HALF / 2])].sort((a,b) => a-b);
  const matchStep = HALF / 4220;
  const alignment = [[0, 0]];
  let largeMismatches = 0;
  for (const km of anchors.slice(1, -1)) {
    const point = reference.xy(km);
    const lower = Math.max(0, km - .5);
    const upper = Math.min(HALF, km + .5);
    let best = lower, closest = Infinity;
    for (let index = Math.ceil(lower / matchStep); index * matchStep <= upper; index++) {
      const candidate = index * matchStep;
      const error = separation(point, latest.xy(candidate));
      if (error >= closest) continue;
      best = candidate;
      closest = error;
    }
    if (closest > 130) largeMismatches++;
    alignment.push([km, Math.max(best, alignment.at(-1)[1])]);
  }
  alignment.push([HALF, HALF]);
  if (largeMismatches / anchors.length > .02) throw new Error("The GPS tracks diverge too far for a reliable course comparison.");
  const matched = km => interpolate(alignment, km);
  const times = edges.map(km => [reference.time(km), latest.time(matched(km))]);
  const gaps = edges.map((km, i) => [km, times[i][1] - times[i][0]]);
  const splits = edges.slice(0, -1).map((km, i) => ({
    label: km === 21 ? "21 km–finish" : `${km}–${km + 1} km`,
    time2025: times[i + 1][0] - times[i][0],
    time2026: times[i + 1][1] - times[i][1],
  }));
  const smooth = (profile, distance, index) => {
    const elevations = samples.slice(Math.max(0, index - 5), index + 6)
      .map(km => profile.elevation(distance(km))).sort((a,b) => a - b);
    return elevations[Math.floor(elevations.length / 2)];
  };
  const track = samples.map((km, i) => [
    km, ...latest.xy(matched(km)), smooth(reference, km => km, i), smooth(latest, matched, i),
  ]);
  const places = [
    [14, "Pipeline Road", "Climb through Stanley Park toward Stanley Park Drive"],
    [18, "Brockton Point", "Seawall on the east side of Stanley Park"],
    [19, "Coal Harbour seawall", "Waterfront toward the park exit and Denman Street"],
    [20, "Denman to West Georgia", "Off the seawall and uphill toward West Pender Street"],
  ];
  const segments = places.map(([lo, place, description]) => ({
    lo, hi: lo + 1, place, description,
    net: Math.round(latest.elevation(matched(lo + 1)) - latest.elevation(matched(lo))),
    delta: gaps[lo + 1][1] - gaps[lo][1],
  }));
  return {raceData: {runs: [reference.race, latest.race], splits, gaps}, courseData: {...basemap, track, segments}};
}
