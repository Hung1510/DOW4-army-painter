"use client";

import { createContext, useCallback, useContext, useRef, useState } from "react";

type Toast = { id: number; message: string; tone: "ok" | "error" };
const ToastCtx = createContext<(message: string, tone?: Toast["tone"]) => void>(() => {});

export const useToast = () => useContext(ToastCtx);

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const id = useRef(0);

  const push = useCallback((message: string, tone: Toast["tone"] = "ok") => {
    const t = { id: ++id.current, message, tone };
    setToasts((prev) => [...prev.slice(-2), t]);
    setTimeout(() => setToasts((prev) => prev.filter((x) => x.id !== t.id)), 2600);
  }, []);

  return (
    <ToastCtx.Provider value={push}>
      {children}
      <div
        aria-live="polite"
        role="status"
        className="pointer-events-none fixed inset-x-0 bottom-4 z-[60] flex flex-col items-center gap-2 px-4"
      >
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`animate-toast-in pointer-events-auto flex items-center gap-2 border px-4 py-2.5 text-sm font-medium shadow-2xl backdrop-blur ${
              t.tone === "ok"
                ? "border-gold/50 bg-hull/95 text-parchment"
                : "border-blood/60 bg-hull/95 text-parchment"
            }`}
          >
            <span aria-hidden className={t.tone === "ok" ? "text-toxic" : "text-blood"}>
              {t.tone === "ok" ? "✔" : "✖"}
            </span>
            {t.message}
          </div>
        ))}
      </div>
    </ToastCtx.Provider>
  );
}
