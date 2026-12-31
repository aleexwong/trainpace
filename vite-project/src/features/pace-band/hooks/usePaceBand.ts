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
  goalError,
} from "../band-math";
import { buildBandPdf, guessPaper } from "../band-pdf";
import type { RaceId, SplitId } from "../types";

export interface TimeFields {
  h: string;
  min: string;
  sec: string;
}

const toFields = (seconds: number): TimeFields => ({
  h: String(Math.floor(seconds / 3600)),
  min: String(Math.floor((seconds % 3600) / 60)).padStart(2, "0"),
  sec: String(seconds % 60).padStart(2, "0"),
});

function readTime(race: RaceId, time: TimeFields): { seconds: number; error: string | null } {
  const [h, m, s] = [time.h, time.min, time.sec].map((v) => Number(v || 0));
  const seconds = h * 3600 + m * 60 + s;
  const error = m > 59 || s > 59 ? "Minutes and seconds go up to 59." : goalError(race, seconds);
  return { seconds, error };
}

/** Settings from a shared link. Anything missing or invalid gets the default. */
function readParams(params: URLSearchParams) {
  const raceParam = params.get("race") ?? "";
  const race: RaceId = Object.keys(RACES).includes(raceParam) ? (raceParam as RaceId) : "marathon";
  const splitParam = params.get("every") ?? "";
  const split: SplitId = Object.keys(SPLITS).includes(splitParam) ? (splitParam as SplitId) : getPreferredUnit();
  const goal = Number(params.get("goal"));
  const goalSeconds =
    Number.isInteger(goal) && !goalError(race, goal) ? goal : RACES[race].defaultSeconds;
  const wrist = Math.round(Number(params.get("wrist")) / 5) * 5;
  const wristMm = wrist >= MIN_WRIST_MM && wrist <= MAX_WRIST_MM ? wrist : DEFAULT_WRIST_MM;
  return { race, split, goalSeconds, wristMm };
}

export function usePaceBand() {
  const [params, setParams] = useSearchParams();
  const [initial] = useState(() => readParams(params));
  const [race, setRaceState] = useState(initial.race);
  const [time, setTimeState] = useState(() => toFields(initial.goalSeconds));
  // The last valid goal. The band keeps showing it while a field is half typed.
  const [goalSeconds, setGoalSeconds] = useState(initial.goalSeconds);
  const [split, setSplitState] = useState(initial.split);
  const [wristMm, setWristMm] = useState(initial.wristMm);
  const [turn, setTurn] = useState(0);

  const { error } = readTime(race, time);
  const band = useMemo(
    () => buildBand({ race, goalSeconds, split, wristMm }),
    [race, goalSeconds, split, wristMm]
  );

  // Keep the settings in the URL. Delayed, because Safari blocks a page that
  // rewrites its URL on every step of a slider.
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
    }, 400);
    return () => clearTimeout(id);
  }, [query, setParams]);

  return {
    race,
    /** A time for one distance means nothing for another, so it resets too. */
    setRace: (next: RaceId) => {
      if (next === race) return;
      setRaceState(next);
      setTimeState(toFields(RACES[next].defaultSeconds));
      setGoalSeconds(RACES[next].defaultSeconds);
    },
    time,
    setTime: (part: keyof TimeFields, value: string) => {
      const next = { ...time, [part]: value.replace(/\D/g, "") };
      setTimeState(next);
      const read = readTime(race, next);
      if (!read.error) setGoalSeconds(read.seconds);
    },
    error,
    split,
    setSplit: (next: SplitId) => {
      setSplitState(next);
      savePreferredUnit(next === "mi" ? "mi" : "km");
    },
    wristMm,
    setWristMm,
    turn,
    setTurn,
    band,
    download: () => {
      const blob = new Blob([buildBandPdf(band, guessPaper())], { type: "application/pdf" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `pace-band-${race}-${formatClock(goalSeconds).replace(/:/g, "-")}.pdf`;
      link.click();
      // iOS reads the file after the click returns.
      setTimeout(() => URL.revokeObjectURL(url), 60_000);
      ReactGA.event({ category: "Pace Band", action: "Downloaded PDF", label: race });
    },
  };
}
