"use client";

import { useState } from "react";
import { useToast } from "./Toast";
import { useLive } from "./LiveCounts";
import { trackCopy } from "./Tracker";
import { useSchemeCounters } from "./useLocalCounters";

async function copyText(text: string) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    // Fallback for older browsers / insecure contexts
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.setAttribute("readonly", "");
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand("copy");
    ta.remove();
    return ok;
  }
}

export function CopyButton({
  code,
  name,
  size = "md",
  variant = "combined",
}: {
  code: string;
  name: string;
  size?: "md" | "lg";
  variant?: "combined" | "split" | "command";
}) {
  const toast = useToast();
  const { markCopied } = useSchemeCounters(code);
  const { live, patch } = useLive(code);
  const [done, setDone] = useState(false);

  const onClick = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const ok = await copyText(code);
    if (ok) {
      markCopied();
      trackCopy(code);
      patch({ copies: (live?.copies ?? 0) + 1 });
      setDone(true);
      toast(`Copied ${code} — paste it in Army Painter › Redeem Scheme Code`);
      setTimeout(() => setDone(false), 1600);
    } else {
      toast("Couldn't access clipboard — select the code manually", "error");
    }
  };

  const lg = size === "lg";

  // Unit-card command button: one full-width action showing the code
  if (variant === "command") {
    return (
      <button
        type="button"
        data-copy
        onClick={onClick}
        aria-label={`Copy scheme code ${code} for ${name}`}
        className={`plate-cut relative z-10 flex w-full items-center justify-between gap-3 transition-colors ${lg ? "px-5 py-4" : "px-3 py-2.5"} ${
          done ? "bg-toxic text-void" : "bg-gold/10 text-gold-bright ring-1 ring-inset ring-gold/50 hover:bg-gold hover:text-void"
        }`}
      >
        <span className={`font-mono font-semibold tracking-[0.2em] ${lg ? "text-3xl" : "text-base"}`}>{code}</span>
        <span className={`flex items-center gap-1.5 font-display uppercase tracking-[0.25em] ${lg ? "text-sm" : "text-xs"}`}>
          {done ? "Copied ✔" : "Copy code"}
          {!done && <span className="kbd hidden xl:inline-grid" aria-hidden>C</span>}
        </span>
      </button>
    );
  }

  // Card layout: code shown in its own box, separate gold Copy button (like the reference design)
  if (variant === "split") {
    return (
      <div className="relative z-10 flex gap-2">
        <code
          className="flex min-w-0 flex-1 select-all items-center rounded-sm border border-rivet bg-void px-3 py-2 font-mono text-sm font-semibold tracking-wider"
          aria-label={`Scheme code ${code}`}
        >
          {code}
        </code>
        <button
          type="button"
          data-copy
          onClick={onClick}
          aria-label={`Copy scheme code ${code} for ${name}`}
          className={`inline-flex shrink-0 items-center gap-1.5 rounded-sm px-4 py-2 text-sm font-bold transition-colors ${
            done ? "bg-toxic text-void" : "bg-gold text-void hover:bg-gold-bright"
          }`}
        >
          {done ? "Copied!" : "Copy"}
          {!done && <span className="kbd hidden !opacity-50 xl:inline-grid" aria-hidden>C</span>}
        </button>
      </div>
    );
  }

  return (
    <button
      type="button"
      data-copy
      onClick={onClick}
      aria-label={`Copy scheme code ${code} for ${name}`}
      className={`group/copy relative z-10 inline-flex items-center justify-between gap-3 border font-mono font-semibold tracking-wider transition-colors ${
        done
          ? "border-toxic bg-toxic/15 text-toxic"
          : "border-gold/60 bg-gold/10 text-gold-bright hover:bg-gold hover:text-void"
      } ${lg ? "w-full px-5 py-4 text-2xl" : "px-3 py-1.5 text-sm"}`}
    >
      <span>{code}</span>
      <span
        className={`font-display uppercase tracking-widest ${lg ? "text-base" : "text-[11px]"}`}
      >
        {done ? "Copied!" : "Copy"}
        {!lg && !done && <span className="kbd ml-1.5 hidden xl:inline-grid">C</span>}
      </span>
    </button>
  );
}
