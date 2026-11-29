const FIT_EPOCH = 631065600;
const HALF = 21.0975;

function fitCrc(bytes) {
  let crc = 0;
  for (const byte of bytes) {
    crc ^= byte;
    for (let bit = 0; bit < 8; bit++) crc = (crc >>> 1) ^ (crc & 1 ? 0xa001 : 0);
  }
  return crc;
}

function decodeFit(buffer) {
  const bytes = new Uint8Array(buffer);
  const view = new DataView(buffer);
  if (bytes.length < 14 || String.fromCharCode(...bytes.subarray(8, 12)) !== ".FIT") {
    throw new Error("This file does not have a FIT header.");
  }
  const header = bytes[0];
  const end = header + view.getUint32(4, true);
  if (header < 12 || end + 2 !== bytes.length) throw new Error("FIT file size does not match its header.");
  if (fitCrc(bytes) !== 0) throw new Error("FIT checksum failed.");
  const definitions = new Map();
  const sessions = [];
  const records = [];
  let offset = header;
  let previousTimestamp;
  function requireBytes(size) {
    if (offset + size > end) throw new Error("Unexpected end of FIT records.");
  }
  function fieldValue(size, type, littleEndian) {
    switch (type & 31) {
      case 0:
      case 2: {
        if (size !== 1) return;
        const value = bytes[offset];
        return value === 255 ? undefined : value;
      }
      case 4: {
        if (size !== 2) return;
        const value = view.getUint16(offset, littleEndian);
        return value === 65535 ? undefined : value;
      }
      case 5: {
        if (size !== 4) return;
        const value = view.getInt32(offset, littleEndian);
        return value === 2147483647 ? undefined : value;
      }
      case 6: {
        if (size !== 4) return;
        const value = view.getUint32(offset, littleEndian);
        return value === 4294967295 ? undefined : value;
      }
    }
  }

  while (offset < end) {
    const flags = bytes[offset++];
    const compressed = Boolean(flags & 128);
    const local = compressed ? (flags >> 5) & 3 : flags & 15;
    if (!compressed && flags & 64) {
      requireBytes(5);
      const littleEndian = bytes[offset + 1] === 0;
      const message = view.getUint16(offset + 2, littleEndian);
      const count = bytes[offset + 4];
      offset += 5;
      requireBytes(3 * count);
      const fields = Array.from({length: count}, () => {
        const field = [bytes[offset], bytes[offset + 1], bytes[offset + 2]];
        offset += 3;
        return field;
      });
      let developerSize = 0;
      if (flags & 32) {
        requireBytes(1);
        const developerCount = bytes[offset++];
        requireBytes(3 * developerCount);
        for (let index = 0; index < developerCount; index++) {
          developerSize += bytes[offset + 1];
          offset += 3;
        }
      }
      definitions.set(local, {message, fields, littleEndian, developerSize});
      continue;
    }
    const definition = definitions.get(local);
    if (!definition) throw new Error("FIT record has no definition.");
    const {message, fields, littleEndian, developerSize} = definition;
    const values = {};
    if (compressed) {
      if (previousTimestamp === undefined) throw new Error("FIT timestamp is missing.");
      const timestampOffset = flags & 31;
      const previousOffset = previousTimestamp % 32;
      values[253] = previousTimestamp - previousOffset + timestampOffset + (timestampOffset < previousOffset ? 32 : 0);
    }
    for (const [number, size, type] of fields) {
      if (number === 253 && compressed) continue;
      requireBytes(size);
      if (number === 253 || message === 18 || (message === 20 && [0, 1, 2, 5, 78].includes(number))) {
        values[number] = fieldValue(size, type, littleEndian);
      }
      offset += size;
    }
    requireBytes(developerSize);
    offset += developerSize;
    previousTimestamp = values[253] ?? previousTimestamp;
    if (message === 18) sessions.push(values);
    if (message === 20 && values[253] !== undefined) {
      const altitude = values[78] ?? values[2];
      records.push({
        time: values[253],
        metres: values[5] === undefined ? undefined : values[5] / 100,
        lat: values[0] === undefined ? undefined : values[0] * 180 / 2**31,
        lon: values[1] === undefined ? undefined : values[1] * 180 / 2**31,
        elevation: altitude === undefined ? undefined : altitude / 5 - 500,
      });
    }
  }
  return {sessions, records};
}

function bestKilometre(records, session) {
  if (session.metres < 1000) return null;
  const points = [{time: session.start, metres: 0}];
  const end = session.start + session.elapsed;
  for (const point of records) {
    if (point.time < session.start || point.time > end) continue;
    const previous = points.at(-1);
    if (point.time < previous.time || point.metres < previous.metres) return null;
    if (point.time === previous.time || point.metres === previous.metres) continue;
    points.push(point);
  }
  if (points.length < 20 || points.at(-1).metres > session.metres * 1.03 ||
      points.at(-1).metres < session.metres * 0.9) return null;
  const usable = points.at(-1).metres;
  const sample = [];
  const breaks = [];
  let position = 1;
  for (let metres = 0; metres <= usable; metres += 100) {
    while (points[position].metres < metres) position++;
    const left = points[position - 1];
    const right = points[position];
    sample.push(left.time + (right.time - left.time) * (metres - left.metres) / (right.metres - left.metres));
    breaks.push(right.time - left.time > 30 || right.metres - left.metres > 150);
  }
  let best = Infinity;
  for (let index = 10; index < sample.length; index++) {
    if (breaks.slice(index - 10, index + 1).some(Boolean)) continue;
    const time = sample[index] - sample[index - 10];
    if (time > 120) best = Math.min(best, time);
  }
  return Number.isFinite(best) ? best : null;
}

function importFit(buffer) {
  const {sessions, records} = decodeFit(buffer);
  const distances = records.filter(record => record.metres !== undefined);
  const runs = sessions.filter(session => session[5] === 1 && session[2] > 0 &&
    session[7] > 0 && session[9] > 0);
  if (!runs.length) throw new Error("No running session with time and distance was found.");
  return runs.map(session => {
    const run = {
      start: session[2],
      elapsed: session[7] / 1000,
      metres: session[9] / 100,
    };
    return {...run, fastestKm: bestKilometre(distances, run)};
  });
}

function comparableRun(earliest, runs, benchmarkStart) {
  if (!earliest) return null;
  return runs.filter(run => run.start > earliest.start && run.start < benchmarkStart &&
    Math.abs(run.metres / earliest.metres - 1) <= .10)
    .sort((a, b) => Math.abs(a.metres - earliest.metres) - Math.abs(b.metres - earliest.metres) ||
      b.start - a.start)[0] ?? null;
}
