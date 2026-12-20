"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Minus, Pause, Play, Plus, RotateCcw, StepForward } from "lucide-react";
import { Callout, LabFrame, useLab } from "./LabFrame";

type Act = "tanh" | "relu" | "sigmoid";
type Dataset = "linear" | "xor" | "circle" | "spiral";
type Point = { x: number; y: number; label: 0 | 1 };

function rng(seed: number) {
  return () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };
}

function makeData(kind: Dataset, seed = 7): Point[] {
  const r = rng(seed);
  const pts: Point[] = [];
  const n = 200;
  if (kind === "spiral") {
    for (let c = 0; c < 2; c++) {
      for (let i = 0; i < n / 2; i++) {
        const t = (i / (n / 2)) * 1.75 * Math.PI;
        const rad = (i / (n / 2)) * 0.9 + 0.05;
        const angle = t + c * Math.PI;
        pts.push({ x: rad * Math.sin(angle) + (r() - 0.5) * 0.06, y: rad * Math.cos(angle) + (r() - 0.5) * 0.06, label: c as 0 | 1 });
      }
    }
    return pts;
  }
  while (pts.length < n) {
    const x = r() * 2 - 1;
    const y = r() * 2 - 1;
    if (kind === "linear") {
      if (Math.abs(x * 0.6 + y - 0.1) < 0.08) continue;
      pts.push({ x, y, label: x * 0.6 + y > 0.1 ? 1 : 0 });
    } else if (kind === "xor") {
      if (Math.abs(x) < 0.08 || Math.abs(y) < 0.08) continue;
      pts.push({ x, y, label: x * y > 0 ? 1 : 0 });
    } else {
      const d = Math.hypot(x, y);
      if (d > 0.42 && d < 0.58) continue;
      if (d > 1) continue;
      pts.push({ x, y, label: d < 0.5 ? 1 : 0 });
    }
  }
  return pts;
}

const act = {
  tanh: { f: Math.tanh, d: (_z: number, a: number) => 1 - a * a },
  relu: { f: (z: number) => (z > 0 ? z : 0), d: (z: number) => (z > 0 ? 1 : 0) },
  sigmoid: { f: (z: number) => 1 / (1 + Math.exp(-z)), d: (_z: number, a: number) => a * (1 - a) },
};
const sigmoid = (z: number) => 1 / (1 + Math.exp(-z));

class MLP {
  W: number[][][] = [];
  b: number[][] = [];
  constructor(public sizes: number[], public activation: Act, seed: number) {
    const r = rng(seed);
    for (let l = 1; l < sizes.length; l++) {
      const lim = Math.sqrt(6 / (sizes[l - 1] + sizes[l]));
      this.W.push(Array.from({ length: sizes[l] }, () => Array.from({ length: sizes[l - 1] }, () => (r() * 2 - 1) * lim)));
      this.b.push(new Array(sizes[l]).fill(0));
    }
  }
  forward(x: number[]) {
    const as: number[][] = [x];
    const zs: number[][] = [];
    for (let l = 0; l < this.W.length; l++) {
      const last = l === this.W.length - 1;
      const z = this.W[l].map((row, j) => row.reduce((s, w, i) => s + w * as[l][i], this.b[l][j]));
      zs.push(z);
      as.push(z.map((v) => (last ? sigmoid(v) : act[this.activation].f(v))));
    }
    return { as, zs };
  }
  predict(x: number, y: number) {
    const { as } = this.forward([x, y]);
    return as[as.length - 1][0];
  }
  /** One epoch of full-batch gradient descent with binary cross-entropy. Returns loss. */
  train(data: Point[], lr: number) {
    const gW = this.W.map((m) => m.map((row) => row.map(() => 0)));
    const gb = this.b.map((v) => v.map(() => 0));
    let loss = 0;
    for (const p of data) {
      const { as, zs } = this.forward([p.x, p.y]);
      const out = as[as.length - 1][0];
      loss += -(p.label * Math.log(out + 1e-9) + (1 - p.label) * Math.log(1 - out + 1e-9));
      let delta = [out - p.label];
      for (let l = this.W.length - 1; l >= 0; l--) {
        for (let j = 0; j < delta.length; j++) {
          gb[l][j] += delta[j];
          for (let i = 0; i < as[l].length; i++) gW[l][j][i] += delta[j] * as[l][i];
        }
        if (l > 0) {
          const prev: number[] = new Array(as[l].length).fill(0);
          for (let i = 0; i < prev.length; i++) {
            let s = 0;
            for (let j = 0; j < delta.length; j++) s += this.W[l][j][i] * delta[j];
            prev[i] = s * act[this.activation].d(zs[l - 1][i], as[l][i]);
          }
          delta = prev;
        }
      }
    }
    const n = data.length;
    for (let l = 0; l < this.W.length; l++) {
      for (let j = 0; j < this.W[l].length; j++) {
        this.b[l][j] -= (lr * gb[l][j]) / n;
        for (let i = 0; i < this.W[l][j].length; i++) this.W[l][j][i] -= (lr * gW[l][j][i]) / n;
      }
    }
    return loss / n;
  }
  accuracy(data: Point[]) {
    return data.filter((p) => (this.predict(p.x, p.y) > 0.5 ? 1 : 0) === p.label).length / data.length;
  }
}

const DATASETS: Dataset[] = ["linear", "xor", "circle", "spiral"];
const DATASET_LABEL: Record<Dataset, string> = { linear: "Linear", xor: "XOR", circle: "Circle", spiral: "Spiral" };
const LRS = [0.01, 0.03, 0.1, 0.3, 1, 3];
const SIZE = 320;
const GRID = 64;

export default function NeuralNetLab() {
  const { complete } = useLab("neural-net");
  const [dataset, setDataset] = useState<Dataset>("xor");
  const [layers, setLayers] = useState<number[]>([]);
  const [activation, setActivation] = useState<Act>("tanh");
  const [lr, setLr] = useState(0.3);
  const [playing, setPlaying] = useState(false);
  const [stats, setStats] = useState({ epoch: 0, loss: 0, acc: 0 });
  const [history, setHistory] = useState<number[]>([]);
  const [seed, setSeed] = useState(1);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const netRef = useRef<MLP | null>(null);
  const dataRef = useRef<Point[]>([]);
  const epochRef = useRef(0);

  const draw = useCallback(() => {
    const cv = canvasRef.current;
    const net = netRef.current;
    if (!cv || !net) return;
    const ctx = cv.getContext("2d")!;
    const cell = SIZE / GRID;
    for (let gx = 0; gx < GRID; gx++) {
      for (let gy = 0; gy < GRID; gy++) {
        const x = (gx + 0.5) / GRID * 2 - 1;
        const y = 1 - (gy + 0.5) / GRID * 2;
        const p = net.predict(x, y);
        const t = Math.abs(p - 0.5) * 2;
        ctx.fillStyle = p > 0.5 ? `rgba(167,139,250,${0.12 + t * 0.5})` : `rgba(52,211,153,${0.12 + t * 0.5})`;
        ctx.fillRect(gx * cell, gy * cell, cell + 0.5, cell + 0.5);
      }
    }
    for (const pt of dataRef.current) {
      const px = ((pt.x + 1) / 2) * SIZE;
      const py = ((1 - pt.y) / 2) * SIZE;
      ctx.beginPath();
      ctx.arc(px, py, 3.6, 0, Math.PI * 2);
      ctx.fillStyle = pt.label ? "#7c3aed" : "#059669";
      ctx.fill();
      ctx.lineWidth = 1.2;
      ctx.strokeStyle = "rgba(255,255,255,0.85)";
      ctx.stroke();
    }
  }, []);

  // Rebuild network + data whenever the architecture or dataset changes.
  useEffect(() => {
    dataRef.current = makeData(dataset);
    netRef.current = new MLP([2, ...layers, 1], activation, seed);
    epochRef.current = 0;
    const net = netRef.current;
    setStats({ epoch: 0, loss: 0, acc: net.accuracy(dataRef.current) });
    setHistory([]);
    draw();
  }, [dataset, layers, activation, seed, draw]);

  const stepEpochs = useCallback(
    (k: number) => {
      const net = netRef.current;
      if (!net) return;
      let loss = 0;
      for (let i = 0; i < k; i++) loss = net.train(dataRef.current, lr);
      epochRef.current += k;
      const acc = net.accuracy(dataRef.current);
      setStats({ epoch: epochRef.current, loss, acc });
      setHistory((h) => [...h.slice(-199), loss]);
      draw();
      if (acc >= 0.95 && epochRef.current > 0) {
        if (dataset === "xor") complete(1);
        if (dataset === "circle") complete(2);
      }
    },
    [lr, draw, dataset, complete],
  );

  useEffect(() => {
    if (!playing) return;
    let raf = 0;
    const loop = () => {
      stepEpochs(4);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [playing, stepEpochs]);

  const maxLoss = Math.max(0.01, ...history);
  const spark = history.map((l, i) => `${(i / Math.max(1, history.length - 1)) * 100},${30 - (l / maxLoss) * 28}`).join(" ");

  return (
    <LabFrame id="neural-net">
      <div className="grid gap-6 lg:grid-cols-[auto_minmax(0,1fr)]">
        <div>
          <canvas ref={canvasRef} width={SIZE} height={SIZE} className="size-[320px] max-w-full rounded-xl border border-ink-700 bg-ink-950" />
          <div className="mt-3 flex items-center gap-2">
            <button onClick={() => setPlaying((p) => !p)} className="inline-flex items-center gap-2 rounded-lg bg-ink-100 px-4 py-2 text-sm font-medium text-ink-900 hover:bg-white">
              {playing ? <Pause className="size-4" /> : <Play className="size-4" />} {playing ? "Pause" : "Train"}
            </button>
            <button onClick={() => stepEpochs(1)} className="grid size-9 place-items-center rounded-lg border border-ink-600 text-ink-300 hover:text-ink-100" title="One epoch" aria-label="Step one epoch">
              <StepForward className="size-4" />
            </button>
            <button onClick={() => { setPlaying(false); setSeed((s) => s + 1); }} className="grid size-9 place-items-center rounded-lg border border-ink-600 text-ink-300 hover:text-ink-100" title="Re-initialize weights" aria-label="Reset weights">
              <RotateCcw className="size-4" />
            </button>
          </div>
        </div>

        <div className="min-w-0 space-y-5">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-ink-400">Dataset</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {DATASETS.map((d) => (
                <button key={d} onClick={() => { setPlaying(false); setDataset(d); }} className={`rounded-lg border px-3 py-1.5 text-sm ${dataset === d ? "border-ai/60 bg-ai/10 text-ink-100" : "border-ink-600 text-ink-300 hover:border-ink-400"}`}>
                  {DATASET_LABEL[d]}
                </button>
              ))}
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold uppercase tracking-wider text-ink-400">Hidden layers</p>
              <div className="flex gap-1.5">
                <button disabled={layers.length === 0} onClick={() => setLayers((l) => l.slice(0, -1))} className="grid size-7 place-items-center rounded-md border border-ink-600 text-ink-300 disabled:opacity-30" aria-label="Remove layer"><Minus className="size-3.5" /></button>
                <button disabled={layers.length >= 3} onClick={() => setLayers((l) => [...l, 4])} className="grid size-7 place-items-center rounded-md border border-ink-600 text-ink-300 disabled:opacity-30" aria-label="Add layer"><Plus className="size-3.5" /></button>
              </div>
            </div>
            <div className="mt-3 flex items-center gap-3 overflow-x-auto rounded-xl border border-ink-700 bg-ink-900/50 p-3">
              <LayerColumn label="input" count={2} />
              {layers.map((n, i) => (
                <div key={i} className="flex flex-col items-center gap-1.5">
                  <LayerColumn label={`hidden ${i + 1}`} count={n} />
                  <div className="flex gap-1">
                    <button disabled={n <= 1} onClick={() => setLayers((l) => l.map((v, j) => (j === i ? v - 1 : v)))} className="grid size-5 place-items-center rounded border border-ink-600 text-ink-300 disabled:opacity-30" aria-label="Fewer neurons"><Minus className="size-3" /></button>
                    <button disabled={n >= 8} onClick={() => setLayers((l) => l.map((v, j) => (j === i ? v + 1 : v)))} className="grid size-5 place-items-center rounded border border-ink-600 text-ink-300 disabled:opacity-30" aria-label="More neurons"><Plus className="size-3" /></button>
                  </div>
                </div>
              ))}
              <LayerColumn label="output" count={1} />
              {layers.length === 0 && <p className="ml-2 text-xs text-ink-400">No hidden layers: the network can only draw a straight line.</p>}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <label className="text-xs font-semibold uppercase tracking-wider text-ink-400">
              Activation
              <select value={activation} onChange={(e) => setActivation(e.target.value as Act)} className="mt-2 block w-full rounded-lg border border-ink-700 bg-ink-850 px-3 py-2 text-sm font-normal normal-case tracking-normal text-ink-100">
                <option value="tanh">tanh</option>
                <option value="relu">ReLU</option>
                <option value="sigmoid">sigmoid</option>
              </select>
            </label>
            <label className="text-xs font-semibold uppercase tracking-wider text-ink-400">
              Learning rate
              <select value={lr} onChange={(e) => setLr(+e.target.value)} className="mt-2 block w-full rounded-lg border border-ink-700 bg-ink-850 px-3 py-2 text-sm font-normal normal-case tracking-normal text-ink-100">
                {LRS.map((v) => <option key={v} value={v}>{v}</option>)}
              </select>
            </label>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <Stat label="Epoch" value={stats.epoch.toLocaleString()} />
            <Stat label="Loss" value={stats.epoch ? stats.loss.toFixed(3) : "-"} />
            <Stat label="Accuracy" value={`${Math.round(stats.acc * 100)}%`} highlight={stats.acc >= 0.95} />
          </div>
          {history.length > 1 && (
            <svg viewBox="0 0 100 32" preserveAspectRatio="none" className="h-12 w-full rounded-lg border border-ink-700 bg-ink-950">
              <polyline points={spark} fill="none" stroke="#a78bfa" strokeWidth="1.2" vectorEffect="non-scaling-stroke" />
            </svg>
          )}
        </div>
      </div>
      <div className="mt-5">
        <Callout title="Challenge">
          Reach <b>95% accuracy</b> on <b>XOR</b> and on <b>Circle</b>. Start with zero hidden layers and watch it fail, then add a hidden
          layer. Bonus: can you crack the spiral?
        </Callout>
      </div>
    </LabFrame>
  );
}

function LayerColumn({ label, count }: { label: string; count: number }) {
  return (
    <div className="flex min-w-14 flex-col items-center gap-1">
      <div className="flex flex-col gap-1">
        {Array.from({ length: count }, (_, i) => (
          <span key={i} className={`size-3.5 rounded-full border ${label === "input" ? "border-cyber/60 bg-cyber/20" : label === "output" ? "border-aisec/60 bg-aisec/20" : "border-ai/60 bg-ai/20"}`} />
        ))}
      </div>
      <span className="text-[10px] text-ink-400">{label}</span>
    </div>
  );
}

function Stat({ label, value, highlight }: { label: string; value: string; highlight?: boolean }) {
  return (
    <div className="rounded-xl border border-ink-700 bg-ink-900/50 px-3 py-2">
      <p className="text-[11px] uppercase tracking-wider text-ink-400">{label}</p>
      <p className={`font-mono text-lg ${highlight ? "text-cyber" : "text-ink-100"}`}>{value}</p>
    </div>
  );
}
