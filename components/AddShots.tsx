"use client";

import { useState } from "react";
import { rememberSubmission } from "./MySubmissions";
import { ShotUploader, readyUrls, stillUploading, type Shot } from "./ShotUploader";

// "Got this scheme in your army? Post your screenshots" — on every scheme page.
export function AddShots({ slug, name, empty }: { slug: string; name: string; empty: boolean }) {
  const [open, setOpen] = useState(empty);
  const [shots, setShots] = useState<Shot[]>([]);
  const [by, setBy] = useState("");
  const [state, setState] = useState<"idle" | "sending" | "ok" | "error">("idle");
  const [msg, setMsg] = useState("");

  const send = async () => {
    const images = readyUrls(shots);
    if (!images.length || stillUploading(shots)) return;
    setState("sending");
    try {
      const res = await fetch("/api/shots", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ slug, images, by }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Couldn't send");
      rememberSubmission({ id: json.id, kind: "shots", name, at: new Date().toISOString() });
      setState("ok");
      setMsg(json.message);
      setShots([]);
    } catch (e) {
      setState("error");
      setMsg(e instanceof Error ? e.message : "Couldn't send");
    }
  };

  if (state === "ok")
    return (
      <div role="status" className="hud p-5 text-sm">
        <span className="text-toxic">✔</span> {msg}
      </div>
    );

  return (
    <section id="add-shots" aria-labelledby="add-shots-h" className="hud scroll-mt-24 p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 id="add-shots-h" className="font-display text-lg uppercase tracking-wide">
            {empty ? "Be the first to post a screenshot" : "Post your screenshots"}
          </h2>
          <p className="text-sm text-ash">Running {name} in your army? Paste in-game shots — they appear here after review.</p>
        </div>
        {!open && (
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="border border-gold/60 px-4 py-2 font-display text-sm uppercase tracking-widest text-gold-bright hover:bg-gold hover:text-void"
          >
            + Add screenshots
          </button>
        )}
      </div>

      {open && (
        <div className="mt-5 space-y-4">
          <ShotUploader shots={shots} onChange={setShots} max={6} />
          <div className="flex flex-wrap items-end gap-3">
            <label className="flex-1 text-sm">
              <span className="mb-1 block">Your name (credit)</span>
              <input
                value={by}
                onChange={(e) => setBy(e.target.value)}
                maxLength={40}
                placeholder="Anonymous"
                className="w-full border border-rivet bg-plate px-3 py-2.5 focus:border-gold focus:outline-none"
              />
            </label>
            <button
              type="button"
              onClick={send}
              disabled={!readyUrls(shots).length || stillUploading(shots) || state === "sending"}
              className="bg-gold px-5 py-2.5 font-display uppercase tracking-widest text-void hover:bg-gold-bright disabled:opacity-40"
            >
              {state === "sending" ? "Sending…" : stillUploading(shots) ? "Uploading…" : "Send for review"}
            </button>
          </div>
          {state === "error" && <p role="alert" className="text-sm text-blood">✖ {msg}</p>}
        </div>
      )}
    </section>
  );
}
