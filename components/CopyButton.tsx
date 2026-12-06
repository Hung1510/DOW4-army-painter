"use client";

import { useState } from "react";
import { useToast } from "./Toast";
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
}: {
  code: string;
  name: string;
  size?: "md" | "lg";
}) {
  const toast = useToast();
  const { markCopied } = useSchemeCounters(code);
  const [done, setDone] = useState(false);

  const onClick = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const ok = await copyText(code);
    if (ok) {
      markCopied();
      trackCopy(code);
      setDone(true);
      toast(`Copied ${code} — paste it in Army Painter › Redeem Scheme Code`);
      setTimeout(() => setDone(false), 1600);
    } else {
      toast("Couldn't access clipboard — select the code manually", "error");
    }
  };

  const lg = size === "lg";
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
