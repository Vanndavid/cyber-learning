"use client";

import type { CodeTest } from "./content/types";

export type TestResult = { name: string; pass: boolean; error?: string };
export type RunResult = { results: TestResult[]; logs: string[]; timedOut?: boolean; syntaxError?: string };

/**
 * Runs learner code + tests inside a throwaway Web Worker so infinite loops
 * can be killed and the page's globals stay out of reach.
 */
const WORKER_SOURCE = `
function fmt(v) {
  if (typeof v === "string") return v;
  try { return JSON.stringify(v); } catch { return String(v); }
}
function deepEqual(a, b) {
  if (Object.is(a, b)) return true;
  if (typeof a === "number" && typeof b === "number") return Math.abs(a - b) < 1e-12;
  if (typeof a !== "object" || typeof b !== "object" || a === null || b === null) return false;
  if (Array.isArray(a) !== Array.isArray(b)) return false;
  const ka = Object.keys(a), kb = Object.keys(b);
  if (ka.length !== kb.length) return false;
  return ka.every((k) => Object.prototype.hasOwnProperty.call(b, k) && deepEqual(a[k], b[k]));
}
function assert(cond, msg) { if (!cond) throw new Error(msg || "Assertion failed"); }
function assertEqual(actual, expected) {
  if (!deepEqual(actual, expected)) throw new Error("Expected " + fmt(expected) + " but got " + fmt(actual));
}
function assertClose(actual, expected, eps) {
  eps = eps === undefined ? 1e-6 : eps;
  if (typeof actual !== "number" || Number.isNaN(actual) || Math.abs(actual - expected) > eps)
    throw new Error("Expected ≈" + expected + " but got " + fmt(actual));
}
self.onmessage = function (e) {
  const { code, tests } = e.data;
  const logs = [];
  const console = {
    log: (...a) => logs.push(a.map(fmt).join(" ")),
    error: (...a) => logs.push("error: " + a.map(fmt).join(" ")),
    warn: (...a) => logs.push("warn: " + a.map(fmt).join(" ")),
  };
  try {
    new Function(code);
  } catch (err) {
    self.postMessage({ results: [], logs, syntaxError: String(err && err.message || err) });
    return;
  }
  const results = tests.map((t) => {
    try {
      const fn = new Function("assert", "assertEqual", "assertClose", "console", code + "\\n;\\n" + t.code);
      fn(assert, assertEqual, assertClose, console);
      return { name: t.name, pass: true };
    } catch (err) {
      return { name: t.name, pass: false, error: String(err && err.message || err) };
    }
  });
  self.postMessage({ results, logs });
};
`;

export function runTests(code: string, tests: CodeTest[], timeoutMs = 3000): Promise<RunResult> {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(new Blob([WORKER_SOURCE], { type: "text/javascript" }));
    const worker = new Worker(url);
    const done = (r: RunResult) => {
      clearTimeout(timer);
      worker.terminate();
      URL.revokeObjectURL(url);
      resolve(r);
    };
    const timer = setTimeout(
      () => done({ results: tests.map((t) => ({ name: t.name, pass: false, error: "Timed out" })), logs: [], timedOut: true }),
      timeoutMs,
    );
    worker.onmessage = (e: MessageEvent<RunResult>) => done(e.data);
    worker.onerror = (e) => {
      e.preventDefault();
      done({ results: [], logs: [], syntaxError: e.message });
    };
    worker.postMessage({ code, tests });
  });
}
