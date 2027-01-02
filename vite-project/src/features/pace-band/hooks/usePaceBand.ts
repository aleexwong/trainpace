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
import type { Hand, RaceId, SplitId } from "../types";

const PATH = "/pace-band";
const STORAGE_KEY = "trainpace:pace-band";
const SETTING_KEYS = ["race", "goal", "every", "wrist", "hand"];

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
  // Most runners wear a band or watch on the left.
  const hand: Hand = params.get("hand") === "right" ? "right" : "left";
  return { race, split, goalSeconds, wristMm, hand };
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
    readSettings(SETTING_KEYS.some((k) => params.has(k)) ? params : new URLSearchParams(savedSettings()))
  );
  const [race, setRaceState] = useState(initial.race);
  // One goal per race, so switching races and back keeps what was entered.
  const [goals, setGoals] = useState<Record<RaceId, number>>({
    marathon: RACES.marathon.defaultSeconds,
    half: RACES.half.defaultSeconds,
    "10k": RACES["10k"].defaultSeconds,
    [initial.race]: initial.goalSeconds,
  });
  const goalSeconds = goals[race];
  const [split, setSplitState] = useState(initial.split);
  const [wristMm, setWristMm] = useState(initial.wristMm);
  const [hand, setHand] = useState(initial.hand);

  const hours = Math.floor(goalSeconds / 3600);
  const minutes = Math.floor((goalSeconds % 3600) / 60);
  const seconds = goalSeconds % 60;
  /** Moves to the nearest possible time when the exact one is not. */
  const setGoal = (h: number, m: number, s: number) => {
    const minute = nearest(validMinutes(race, h), m);
    const second = nearest(validSeconds(race, h, minute), s);
    setGoals({ ...goals, [race]: h * 3600 + minute * 60 + second });
  };
  const band = useMemo(
    () => buildBand({ race, goalSeconds, split, wristMm }),
    [race, goalSeconds, split, wristMm]
  );

  // Keep the settings for the next visit and in the URL. Only the URL waits:
  // Safari blocks a page that rewrites it on every step of a slider.
  const query = new URLSearchParams({
    race,
    goal: String(goalSeconds),
    every: split,
    wrist: String(wristMm),
    hand,
  }).toString();
  /** Nothing to save until the runner changes something. */
  const firstQuery = useRef(query);
  useEffect(() => {
    if (query === firstQuery.current) return;
    firstQuery.current = "";
    try {
      localStorage.setItem(STORAGE_KEY, query);
    } catch {
      // Storage blocked: the URL still holds the settings.
    }
    const id = setTimeout(() => {
      // This page stays up while the next one loads. Do not pull the runner back.
      if (window.location.pathname !== PATH) return;
      setParams(query, { replace: true });
    }, 400);
    return () => clearTimeout(id);
  }, [query, setParams]);

  const pdf = (): [content: string, name: string] => [
    buildBandPdf(band, guessPaper()),
    `pace-band-${race}-${formatClock(goalSeconds).replace(/:/g, "-")}.pdf`,
  ];

  return {
    race,
    setRace: (next: RaceId) => {
      setRaceState(next);
      if (!splitsFor(next).includes(split)) setSplitState(SPLITS[split].unit);
    },
    hours,
    hourOptions: SIXTY.filter((h) => validMinutes(race, h).length > 0).map((h) => ({
      value: h,
      label: `${h} h`,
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
    hand,
    setHand,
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
