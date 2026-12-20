"use client";

import { useEffect, useState } from "react";
import { Zap } from "lucide-react";

type Toast = { id: number; title: string; xp?: number };

const EVENT = "cyberlearn:toast";

export function toast(title: string, xp?: number) {
  window.dispatchEvent(new CustomEvent<Omit<Toast, "id">>(EVENT, { detail: { title, xp } }));
}

export function Toaster() {
  const [toasts, setToasts] = useState<Toast[]>([]);

  useEffect(() => {
    let n = 0;
    const onToast = (e: Event) => {
      const detail = (e as CustomEvent<Omit<Toast, "id">>).detail;
      const id = ++n;
      setToasts((t) => [...t, { ...detail, id }]);
      setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 3800);
    };
    window.addEventListener(EVENT, onToast);
    return () => window.removeEventListener(EVENT, onToast);
  }, []);

  return (
    <div className="pointer-events-none fixed bottom-5 right-5 z-50 flex flex-col gap-2" aria-live="polite">
      {toasts.map((t) => (
        <div
          key={t.id}
          className="flex items-center gap-3 rounded-xl border border-cyber/40 bg-ink-850/95 px-4 py-3 text-sm shadow-2xl shadow-black/50 backdrop-blur animate-in"
        >
          <span className="text-ink-100">{t.title}</span>
          {t.xp ? (
            <span className="flex items-center gap-1 rounded-full bg-yellow-300/10 px-2 py-0.5 text-xs font-semibold text-yellow-300">
              <Zap className="size-3" />+{t.xp} XP
            </span>
          ) : null}
        </div>
      ))}
    </div>
  );
}
