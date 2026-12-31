import { useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import ReactGA from "react-ga4";
import { getPreferredUnit, savePreferredUnit } from "@/lib/distanceUnit";
import {
  DEFAULT_WRIST_MM,
  MAX_WRIST_MM,
  MIN_WRIST_MM,
  RACES,
  SPLITS,
  buildBand,
  formatClock,
  isValidGoal,
  splitsFor,
} from "../band-math";
import { buildBandPdf, guessPaper } from "../band-pdf";
import { printPdf, savePdf } from "../print-band";
import type { RaceId, SplitId } from "../types";

const STORAGE_KEY = "trainpace:pace-band";

function savedSettings(): string {
  try {
    return localStorage.getItem(STORAGE_KEY) ?? "";
  } catch {
    return "";
  }
}

/** Settings from a link or the last visit. Anything invalid gets the default. */
function readSettings(params: URLSearchParams) {
  const raceParam = params.get("race") ?? "";
  const race: RaceId = Object.keys(RACES).includes(raceParam) ? (raceParam as RaceId) : "marathon";
  const splitParam = params.get("every") ?? "";
  const split: SplitId = (splitsFor(race) as string[]).includes(splitParam) ? (splitParam as SplitId) : getPreferredUnit();
  const goal = Math.floor(Number(params.get("goal")));
  const goalSeconds = isValidGoal(race, goal) ? goal : RACES[race].defaultSeconds;
  const wrist = Math.round(Number(params.get("wrist")) / 5) * 5;
  const wristMm = wrist >= MIN_WRIST_MM && wrist <= MAX_WRIST_MM ? wrist : DEFAULT_WRIST_MM;
  return { race, split, goalSeconds, wristMm };
}

const SIXTY = Array.from({ length: 60 }, (_, i) => i);
const twoDigits = (n: number) => String(n).padStart(2, "0");

/** Only minutes and seconds that make a possible goal, so there is no wrong choice. */
const validSeconds = (race: RaceId, hours: number, minutes: number) =>
  SIXTY.filter((s) => isValidGoal(race, hours * 3600 + minutes * 60 + s));
const validMinutes = (race: RaceId, hours: number) =>
  SIXTY.filter((m) => validSeconds(race, hours, m).length > 0);
const nearest = (valid: number[], wanted: number) =>
  Math.min(valid[valid.length - 1], Math.max(valid[0], wanted));

export function usePaceBand() {
  const [params, setParams] = useSearchParams();
  const [initial] = useState(() =>
    readSettings(params.size ? params : new URLSearchParams(savedSettings()))
  );
  const [race, setRaceState] = useState(initial.race);
  const [goalSeconds, setGoalSeconds] = useState(initial.goalSeconds);
  const [split, setSplitState] = useState(initial.split);
  const [wristMm, setWristMm] = useState(initial.wristMm);

  const hours = Math.floor(goalSeconds / 3600);
  const minutes = Math.floor((goalSeconds % 3600) / 60);
  const seconds = goalSeconds % 60;
  /** Moves to the nearest possible time when the exact one is not. */
  const setGoal = (h: number, m: number, s: number) => {
    const minute = nearest(validMinutes(race, h), m);
    const second = nearest(validSeconds(race, h, minute), s);
    setGoalSeconds(h * 3600 + minute * 60 + second);
  };
  const band = useMemo(
    () => buildBand({ race, goalSeconds, split, wristMm }),
    [race, goalSeconds, split, wristMm]
  );

  // Keep the settings in the URL and for the next visit. Delayed, because
  // Safari blocks a page that rewrites its URL on every step of a slider.
  const query = new URLSearchParams({
    race,
    goal: String(goalSeconds),
    every: split,
    wrist: String(wristMm),
  }).toString();
  const savedQuery = useRef(query);
  useEffect(() => {
    if (query === savedQuery.current) return;
    const id = setTimeout(() => {
      savedQuery.current = query;
      setParams(query, { replace: true });
      try {
        localStorage.setItem(STORAGE_KEY, query);
      } catch {
        // Storage blocked: the URL still holds the settings.
      }
    }, 400);
    return () => clearTimeout(id);
  }, [query, setParams]);

  const pdf = (): [content: string, name: string] => [
    buildBandPdf(band, guessPaper()),
    `pace-band-${race}-${formatClock(goalSeconds).replace(/:/g, "-")}.pdf`,
  ];

  const [minHours, maxHours] = RACES[race].hours;

  return {
    race,
    /** A time for one distance means nothing for another, so it resets too. */
    setRace: (next: RaceId) => {
      setRaceState(next);
      if (!splitsFor(next).includes(split)) setSplitState(SPLITS[split].unit);
      setGoalSeconds(RACES[next].defaultSeconds);
    },
    hours,
    hourOptions: Array.from({ length: maxHours - minHours + 1 }, (_, i) => ({
      value: minHours + i,
      label: `${minHours + i} h`,
    })),
    setHours: (next: number) => setGoal(next, minutes, seconds),
    minutes,
    minuteOptions: validMinutes(race, hours).map((m) => ({
      value: m,
      label: `${twoDigits(m)} min`,
    })),
    setMinutes: (next: number) => setGoal(hours, next, seconds),
    seconds,
    secondOptions: validSeconds(race, hours, minutes).map((s) => ({
      value: s,
      label: `${twoDigits(s)} sec`,
    })),
    setSeconds: (next: number) => setGoal(hours, minutes, next),
    split,
    splitOptions: splitsFor(race).map((id) => ({ value: id, label: SPLITS[id].label })),
    setSplit: (next: SplitId) => {
      setSplitState(next);
      savePreferredUnit(SPLITS[next].unit);
    },
    wristMm,
    setWristMm,
    band,
    print: () => {
      void printPdf(...pdf());
      ReactGA.event({ category: "Pace Band", action: "Printed", label: race });
    },
    save: () => {
      savePdf(...pdf());
      ReactGA.event({ category: "Pace Band", action: "Saved PDF", label: race });
    },
  };
}
