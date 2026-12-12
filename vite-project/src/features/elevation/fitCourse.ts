/**
 * FIT course writer — a Garmin course file with course points.
 *
 * Why FIT as well as GPX: in a FIT course every course point carries a real
 * type, so a gel stop shows on a Garmin watch with the energy-gel icon and in
 * Up Ahead with the distance to go. Through GPX, Garmin Connect turns nearby
 * waypoints into course points but does not reliably keep their type.
 *
 * This is a small, dependency-free encoder for exactly the messages a course
 * needs (file_id, course, lap, event, record, course_point), written from the
 * FIT protocol and the Garmin "course file" layout. Unit tests decode the
 * output with Garmin's own SDK (@garmin/fitsdk) to prove it is valid.
 */

import type { Course, PlacedGelStop } from "./gelPlan";

/** FIT timestamps count seconds from 1989-12-31T00:00:00Z. */
const FIT_EPOCH_S = 631065600;

/** course_point.type values from the FIT profile (Profile.xlsx). */
export const FIT_COURSE_POINT = {
  generic: 0,
  food: 4,
  water: 3,
  aid_station: 28,
  energy_gel: 32,
  sports_drink: 33,
} as const;

const Base = {
  enum: 0x00,
  uint8: 0x02,
  sint32: 0x85,
  uint16: 0x84,
  uint32: 0x86,
  string: 0x07,
  uint32z: 0x8c,
} as const;
type Base = (typeof Base)[keyof typeof Base];

type FieldDef = { num: number; size: number; base: Base };
type Value = number | string;

// --- CRC (FIT SDK, nibble table) -------------------------------------------
const CRC_TABLE = [
  0x0000, 0xcc01, 0xd801, 0x1400, 0xf001, 0x3c00, 0x2800, 0xe401, 0xa001, 0x6c00,
  0x7800, 0xb401, 0x5000, 0x9c01, 0x8801, 0x4400,
];
function crc16(bytes: Uint8Array, crc = 0): number {
  for (const byte of bytes) {
    let tmp = CRC_TABLE[crc & 0xf];
    crc = (crc >> 4) & 0x0fff;
    crc = crc ^ tmp ^ CRC_TABLE[byte & 0xf];
    tmp = CRC_TABLE[crc & 0xf];
    crc = (crc >> 4) & 0x0fff;
    crc = crc ^ tmp ^ CRC_TABLE[(byte >> 4) & 0xf];
  }
  return crc;
}

// --- Byte writer -------------------------------------------------------------
class Writer {
  private buf = new Uint8Array(4096);
  private view = new DataView(this.buf.buffer);
  length = 0;

  private grow(n: number) {
    if (this.length + n <= this.buf.length) return;
    let size = this.buf.length * 2;
    while (size < this.length + n) size *= 2;
    const next = new Uint8Array(size);
    next.set(this.buf.subarray(0, this.length));
    this.buf = next;
    this.view = new DataView(next.buffer);
  }
  u8(v: number) {
    this.grow(1);
    this.view.setUint8(this.length, v);
    this.length += 1;
  }
  u16(v: number) {
    this.grow(2);
    this.view.setUint16(this.length, v, true);
    this.length += 2;
  }
  u32(v: number) {
    this.grow(4);
    this.view.setUint32(this.length, v >>> 0, true);
    this.length += 4;
  }
  i32(v: number) {
    this.grow(4);
    this.view.setInt32(this.length, v, true);
    this.length += 4;
  }
  bytes(b: Uint8Array) {
    this.grow(b.length);
    this.buf.set(b, this.length);
    this.length += b.length;
  }
  result(): Uint8Array {
    return this.buf.slice(0, this.length);
  }
}

/** UTF-8 bytes, cut on a character boundary to fit `size` with a null at the end. */
function fitString(s: string, size: number): Uint8Array {
  const out = new Uint8Array(size);
  let used = 0;
  const enc = new TextEncoder();
  for (const ch of s) {
    const b = enc.encode(ch);
    if (used + b.length > size - 1) break;
    out.set(b, used);
    used += b.length;
  }
  return out; // the rest is already 0
}

class FitMessages {
  private w = new Writer();
  private defined = new Map<number, string>();

  /** Writes a definition (when the layout changed) and then the data. */
  write(local: number, global: number, fields: FieldDef[], values: Value[]) {
    const key = `${global}:${fields.map((f) => `${f.num}/${f.size}/${f.base}`).join(",")}`;
    if (this.defined.get(local) !== key) {
      this.w.u8(0x40 | local);
      this.w.u8(0); // reserved
      this.w.u8(0); // little endian
      this.w.u16(global);
      this.w.u8(fields.length);
      for (const f of fields) {
        this.w.u8(f.num);
        this.w.u8(f.size);
        this.w.u8(f.base);
      }
      this.defined.set(local, key);
    }
    this.w.u8(local);
    fields.forEach((f, i) => {
      const v = values[i];
      switch (f.base) {
        case Base.enum:
        case Base.uint8:
          this.w.u8(v as number);
          break;
        case Base.uint16:
          this.w.u16(v as number);
          break;
        case Base.uint32:
        case Base.uint32z:
          this.w.u32(v as number);
          break;
        case Base.sint32:
          this.w.i32(v as number);
          break;
        case Base.string:
          this.w.bytes(fitString(v as string, f.size));
          break;
      }
    });
  }

  /** The finished file: 14-byte header, records, file CRC. */
  file(): Uint8Array {
    const data = this.w.result();
    const header = new Uint8Array(14);
    const hv = new DataView(header.buffer);
    hv.setUint8(0, 14);
    hv.setUint8(1, 0x20); // protocol 2.0
    hv.setUint16(2, 21223, true); // profile version 21.223
    hv.setUint32(4, data.length, true);
    header.set([0x2e, 0x46, 0x49, 0x54], 8); // ".FIT"
    hv.setUint16(12, crc16(header.subarray(0, 12)), true);

    const out = new Uint8Array(14 + data.length + 2);
    out.set(header, 0);
    out.set(data, 14);
    const crc = crc16(out.subarray(0, 14 + data.length));
    new DataView(out.buffer).setUint16(14 + data.length, crc, true);
    return out;
  }
}

const semicircles = (deg: number) => Math.round(deg * (2 ** 31 / 180));
const SINT32_INVALID = 0x7fffffff;
const UINT16_INVALID = 0xffff;
const altitude = (ele?: number) =>
  Number.isFinite(ele)
    ? Math.min(0xfffe, Math.max(0, Math.round(((ele as number) + 500) * 5)))
    : UINT16_INVALID;

export interface FitCourseOptions {
  name: string;
  /** Pace used for the record timestamps (the watch's virtual partner). */
  paceMinPerKm: number;
  /** When the file was made. Fixed in tests so output is stable. */
  createdAt?: Date;
}

const NAME_SIZE = 16; // course point names: Garmin shows about 15 characters
const COURSE_NAME_SIZE = 32;

export function buildFitCourse(
  course: Course,
  gelStops: PlacedGelStop[],
  opts: FitCourseOptions
): Uint8Array {
  if (course.points.length < 2) throw new Error("The course needs at least two points.");

  const created = Math.floor((opts.createdAt ?? new Date()).getTime() / 1000) - FIT_EPOCH_S;
  const secPerKm = Math.max(1, opts.paceMinPerKm) * 60;
  const timeAt = (km: number) => created + Math.round(km * secPerKm);
  const first = course.points[0];
  const last = course.points[course.points.length - 1];
  const end = timeAt(course.totalKm);
  const totalMs = (end - created) * 1000;

  const m = new FitMessages();

  // file_id (0): type=course(6), manufacturer=development(255)
  m.write(
    0,
    0,
    [
      { num: 0, size: 1, base: Base.enum },
      { num: 1, size: 2, base: Base.uint16 },
      { num: 2, size: 2, base: Base.uint16 },
      { num: 3, size: 4, base: Base.uint32z },
      { num: 4, size: 4, base: Base.uint32 },
    ],
    [6, 255, 0, 1, created]
  );

  // course (31): sport=running(1), name
  m.write(
    1,
    31,
    [
      { num: 4, size: 1, base: Base.enum },
      { num: 5, size: COURSE_NAME_SIZE, base: Base.string },
    ],
    [1, opts.name.trim() || "TrainPace route"]
  );

  // lap (19): the whole course as one lap
  m.write(
    2,
    19,
    [
      { num: 253, size: 4, base: Base.uint32 }, // timestamp
      { num: 2, size: 4, base: Base.uint32 }, // start_time
      { num: 3, size: 4, base: Base.sint32 }, // start_position_lat
      { num: 4, size: 4, base: Base.sint32 }, // start_position_long
      { num: 5, size: 4, base: Base.sint32 }, // end_position_lat
      { num: 6, size: 4, base: Base.sint32 }, // end_position_long
      { num: 7, size: 4, base: Base.uint32 }, // total_elapsed_time (ms)
      { num: 8, size: 4, base: Base.uint32 }, // total_timer_time (ms)
      { num: 9, size: 4, base: Base.uint32 }, // total_distance (cm)
    ],
    [
      end,
      created,
      semicircles(first.lat),
      semicircles(first.lng),
      semicircles(last.lat),
      semicircles(last.lng),
      totalMs,
      totalMs,
      Math.round(course.totalKm * 100000),
    ]
  );

  const eventFields: FieldDef[] = [
    { num: 253, size: 4, base: Base.uint32 }, // timestamp
    { num: 0, size: 1, base: Base.enum }, // event = timer(0)
    { num: 1, size: 1, base: Base.enum }, // event_type
    { num: 4, size: 1, base: Base.uint8 }, // event_group
  ];
  m.write(3, 21, eventFields, [created, 0, 0, 0]); // start

  const recordFields: FieldDef[] = [
    { num: 253, size: 4, base: Base.uint32 }, // timestamp
    { num: 0, size: 4, base: Base.sint32 }, // position_lat
    { num: 1, size: 4, base: Base.sint32 }, // position_long
    { num: 2, size: 2, base: Base.uint16 }, // altitude (scale 5, offset 500)
    { num: 5, size: 4, base: Base.uint32 }, // distance (cm)
  ];
  course.points.forEach((p, i) => {
    const km = course.cumKm[i];
    m.write(4, 20, recordFields, [
      timeAt(km),
      semicircles(p.lat),
      semicircles(p.lng),
      altitude(p.ele),
      Math.round(km * 100000),
    ]);
  });

  m.write(3, 21, eventFields, [end, 0, 9, 0]); // stop_disable_all

  const cpFields: FieldDef[] = [
    { num: 254, size: 2, base: Base.uint16 }, // message_index
    { num: 1, size: 4, base: Base.uint32 }, // timestamp
    { num: 2, size: 4, base: Base.sint32 }, // position_lat
    { num: 3, size: 4, base: Base.sint32 }, // position_long
    { num: 4, size: 4, base: Base.uint32 }, // distance (cm)
    { num: 5, size: 1, base: Base.enum }, // type
    { num: 6, size: NAME_SIZE, base: Base.string }, // name
  ];
  gelStops.forEach((s, i) => {
    m.write(5, 32, cpFields, [
      i,
      timeAt(s.km),
      Number.isFinite(s.lat) ? semicircles(s.lat) : SINT32_INVALID,
      Number.isFinite(s.lng) ? semicircles(s.lng) : SINT32_INVALID,
      Math.round(s.km * 100000),
      FIT_COURSE_POINT.energy_gel,
      s.name,
    ]);
  });

  return m.file();
}

/** "Boston-Marathon.gpx" → "Boston-Marathon.fit". */
export function fitFilename(gpxName: string): string {
  return gpxName.replace(/\.gpx$/i, "") + ".fit";
}
