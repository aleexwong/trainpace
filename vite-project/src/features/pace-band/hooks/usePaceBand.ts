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
} from "../band-math";
import { buildBandPdf, guessPaper } from "../band-pdf";
import { printPdf } from "../print-band";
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
  const split: SplitId = Object.keys(SPLITS).includes(splitParam) ? (splitParam as SplitId) : getPreferredUnit();
  const goal = Math.floor(Number(params.get("goal")) / 60) * 60;
  const goalSeconds = isValidGoal(race, goal) ? goal : RACES[race].defaultSeconds;
  const wrist = Math.round(Number(params.get("wrist")) / 5) * 5;
  const wristMm = wrist >= MIN_WRIST_MM && wrist <= MAX_WRIST_MM ? wrist : DEFAULT_WRIST_MM;
  return { race, split, goalSeconds, wristMm };
}

/** Only minutes that make a possible goal, so there is no wrong choice. */
const validMinutes = (race: RaceId, hours: number) =>
  Array.from({ length: 60 }, (_, m) => m).filter((m) => isValidGoal(race, hours * 3600 + m * 60));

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
  const minutes = (goalSeconds % 3600) / 60;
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

  const [minHours, maxHours] = RACES[race].hours;

  return {
    race,
    /** A time for one distance means nothing for another, so it resets too. */
    setRace: (next: RaceId) => {
      setRaceState(next);
      setGoalSeconds(RACES[next].defaultSeconds);
    },
    hours,
    hourOptions: Array.from({ length: maxHours - minHours + 1 }, (_, i) => ({
      value: minHours + i,
      label: `${minHours + i} h`,
    })),
    setHours: (next: number) => {
      const valid = validMinutes(race, next);
      const nearest = Math.min(valid[valid.length - 1], Math.max(valid[0], minutes));
      setGoalSeconds(next * 3600 + nearest * 60);
    },
    minutes,
    minuteOptions: validMinutes(race, hours).map((m) => ({
      value: m,
      label: `${String(m).padStart(2, "0")} min`,
    })),
    setMinutes: (next: number) => setGoalSeconds(hours * 3600 + next * 60),
    split,
    setSplit: (next: SplitId) => {
      setSplitState(next);
      savePreferredUnit(next === "mi" ? "mi" : "km");
    },
    wristMm,
    setWristMm,
    band,
    print: () => {
      const name = `pace-band-${race}-${formatClock(goalSeconds).replace(/:/g, "-")}.pdf`;
      void printPdf(buildBandPdf(band, guessPaper()), name);
      ReactGA.event({ category: "Pace Band", action: "Printed", label: race });
    },
  };
}
