"use client";

import { useSyncExternalStore } from "react";
import { XP } from "./xp";

/**
 * Learner progress, persisted in localStorage.
 * Swap this module for an API-backed store once accounts exist. The hook's
 * shape (state + actions) is all the UI depends on.
 */
export type ProgressState = {
  /** "series/episode" -> completed timestamp */
  episodes: Record<string, number>;
  /** "quiz:id" | "code:id" | "lab:id:n" -> { xp, at } */
  solved: Record<string, { xp: number; at: number }>;
  /** ISO dates (YYYY-MM-DD) with activity, for streaks */
  days: string[];
};

const KEY = "cyberlearn.progress.v1";
const EMPTY: ProgressState = { episodes: {}, solved: {}, days: [] };

let cache: ProgressState | null = null;
const listeners = new Set<() => void>();

function read(): ProgressState {
  if (cache) return cache;
  try {
    const raw = window.localStorage.getItem(KEY);
    cache = raw ? { ...EMPTY, ...(JSON.parse(raw) as ProgressState) } : EMPTY;
  } catch {
    cache = EMPTY;
  }
  return cache;
}

function write(next: ProgressState) {
  cache = next;
  try {
    window.localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    // storage full or disabled: progress still works for this session
  }
  listeners.forEach((l) => l());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  const onStorage = (e: StorageEvent) => {
    if (e.key === KEY) {
      cache = null;
      listener();
    }
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

function today() {
  return new Date().toISOString().slice(0, 10);
}

function withActivity(state: ProgressState): ProgressState {
  const d = today();
  return state.days.includes(d) ? state : { ...state, days: [...state.days, d].slice(-400) };
}

export const progressActions = {
  completeEpisode(key: string) {
    const s = read();
    if (s.episodes[key]) return;
    write(withActivity({ ...s, episodes: { ...s.episodes, [key]: Date.now() } }));
  },
  uncompleteEpisode(key: string) {
    const s = read();
    if (!s.episodes[key]) return;
    const episodes = { ...s.episodes };
    delete episodes[key];
    write({ ...s, episodes });
  },
  /** Returns true the first time an id is solved. */
  solve(id: string, xp: number) {
    const s = read();
    if (s.solved[id]) return false;
    write(withActivity({ ...s, solved: { ...s.solved, [id]: { xp, at: Date.now() } } }));
    return true;
  },
  reset() {
    write(EMPTY);
  },
};

export function computeXp(state: ProgressState) {
  return (
    Object.keys(state.episodes).length * XP.episode +
    Object.values(state.solved).reduce((n, s) => n + s.xp, 0)
  );
}

export function computeStreak(state: ProgressState) {
  // Early return keeps server renders (always EMPTY state) free of clock reads.
  if (state.days.length === 0) return 0;
  const days = new Set(state.days);
  let streak = 0;
  const d = new Date();
  // A streak survives until the end of today even if you haven't studied yet.
  if (!days.has(d.toISOString().slice(0, 10))) d.setUTCDate(d.getUTCDate() - 1);
  while (days.has(d.toISOString().slice(0, 10))) {
    streak++;
    d.setUTCDate(d.getUTCDate() - 1);
  }
  return streak;
}

export const LEVELS = [
  { name: "Script Kiddie", xp: 0 },
  { name: "Packet Sniffer", xp: 150 },
  { name: "Prompt Whisperer", xp: 400 },
  { name: "Exploit Dev", xp: 800 },
  { name: "Red Teamer", xp: 1400 },
  { name: "Zero-Day Hunter", xp: 2200 },
];

export function levelFor(xp: number) {
  let i = 0;
  while (i + 1 < LEVELS.length && xp >= LEVELS[i + 1].xp) i++;
  const current = LEVELS[i];
  const next = LEVELS[i + 1];
  const pct = next ? (xp - current.xp) / (next.xp - current.xp) : 1;
  return { index: i + 1, name: current.name, next, pct };
}

const noop = () => () => {};
/** true only after hydration on the client */
export function useIsClient() {
  return useSyncExternalStore(noop, () => true, () => false);
}

export function useProgress() {
  const state = useSyncExternalStore(subscribe, read, () => EMPTY);
  return { state, ...progressActions };
}
