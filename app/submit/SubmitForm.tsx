"use client";

import Link from "next/link";
import { useState } from "react";
import { ShotUploader, readyUrls, stillUploading, type Shot } from "@/components/ShotUploader";
import { CODE_RE, COLOR_HEX, FACTIONS } from "@/lib/constants";

type Form = {
  name: string;
  faction: string;
  subfaction: string;
  code: string;
  mode: "basic" | "advanced";
  lore: "canon" | "custom";
  colors: string[];
  styles: string[];
  description: string;
  made: "self" | "found";
  painter: string;
  creator: string;
};

const STEPS = ["Screenshots", "Scheme", "Tags", "Review"] as const;
const empty: Form = {
  name: "", faction: "", subfaction: "", code: "", mode: "basic", lore: "custom",
  colors: [], styles: [], description: "", made: "self", painter: "", creator: "",
};

export function SubmitForm({ colors: COLORS, styles: STYLES }: { colors: string[]; styles: string[] }) {
  const [step, setStep] = useState(0);
  const [f, setF] = useState<Form>(empty);
  const [shots, setShots] = useState<Shot[]>([]);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [status, setStatus] = useState<"idle" | "sending" | "ok" | "error">("idle");
  const [msg, setMsg] = useState("");

  const set = <K extends keyof Form>(k: K, v: Form[K]) => setF((x) => ({ ...x, [k]: v }));
  const toggle = (k: "colors" | "styles", v: string) =>
    set(k, f[k].includes(v) ? f[k].filter((x) => x !== v) : [...f[k], v]);

  const validate = (s: number) => {
    const e: Record<string, string> = {};
    if (s === 0) {
      if (!readyUrls(shots).length) e.shots = "Add at least one in-game screenshot — it's what people browse by.";
      else if (stillUploading(shots)) e.shots = "Wait for uploads to finish.";
    }
    if (s === 1) {
      if (f.name.trim().length < 3) e.name = "Name needs at least 3 characters.";
      if (!f.faction) e.faction = "Pick a faction.";
      if (!CODE_RE.test(f.code.trim())) e.code = "Codes are exactly 6 characters: letters, numbers, - or _.";
      if (f.painter.trim().length < 2) e.painter = "Your painter name (shown as credit).";
      if (f.made === "found" && f.creator.trim().length < 2) e.creator = "Who originally made it? Credit them.";
    }
    if (s === 2 && f.colors.length === 0) e.colors = "Tag at least one main color so people can find it.";
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const next = () => validate(step) && setStep((s) => Math.min(s + 1, STEPS.length - 1));
  const back = () => setStep((s) => Math.max(s - 1, 0));

  const submit = async () => {
    for (let s = 0; s < 3; s++) if (!validate(s)) return setStep(s);
    setStatus("sending");
    try {
      const res = await fetch("/api/schemes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...f, code: f.code.trim(), images: readyUrls(shots) }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Submission failed");
      setStatus("ok");
      setMsg(json.message);
    } catch (err) {
      setStatus("error");
      setMsg(err instanceof Error ? err.message : "Something went wrong");
    }
  };

  if (status === "ok") {
    return (
      <div role="status" className="hud plate-cut p-10 text-center">
        <p className="text-5xl text-toxic" aria-hidden>✔</p>
        <h2 className="mt-4 font-display text-3xl uppercase tracking-wide">Scheme deployed to review</h2>
        <p className="mx-auto mt-2 max-w-md text-ash">{msg}</p>
        <div className="mt-6 flex justify-center gap-3">
          <button
            onClick={() => { setF(empty); setShots([]); setStep(0); setStatus("idle"); }}
            className="border border-rivet px-5 py-2.5 hover:border-ash"
          >
            Submit another
          </button>
          <Link href="/schemes" className="bg-gold px-5 py-2.5 font-semibold text-void hover:bg-gold-bright">Browse schemes</Link>
        </div>
      </div>
    );
  }

  const field = (k: string) =>
    `w-full border bg-plate px-3 py-2.5 focus:outline-none ${errors[k] ? "border-blood" : "border-rivet focus:border-gold"}`;
  const err = (k: string) => (errors[k] ? <p id={`${k}-err`} className="mt-1 text-sm text-blood">{errors[k]}</p> : null);
  const aria = (k: string) => ({ "aria-invalid": !!errors[k], "aria-describedby": errors[k] ? `${k}-err` : undefined });
  const chip = (on: boolean) =>
    `border px-2.5 py-1 text-xs ${on ? "border-gold bg-gold text-void" : "border-rivet text-ash hover:text-parchment"}`;
  const cover = shots.find((s) => s.status !== "error");

  return (
    <div className="grid gap-10 lg:grid-cols-[1fr_300px]">
      <div>
        <ol className="mb-8 grid grid-cols-4 gap-2" aria-label="Progress">
          {STEPS.map((s, i) => (
            <li key={s} aria-current={i === step ? "step" : undefined}>
              <button type="button" disabled={i > step} onClick={() => setStep(i)} className="w-full text-left disabled:cursor-default">
                <div className={`h-1 ${i <= step ? "bg-gold" : "bg-rivet"}`} />
                <p className={`mt-2 font-display text-xs uppercase tracking-widest ${i === step ? "text-gold-bright" : "text-ash"}`}>
                  <span className="hidden sm:inline">{i + 1}. </span>{s}
                </p>
              </button>
            </li>
          ))}
        </ol>

        <div className="hud plate-cut p-6 sm:p-8">
          {step === 0 && (
            <section aria-labelledby="s0">
              <h2 id="s0" className="font-display text-2xl uppercase tracking-wide">In-game screenshots</h2>
              <p className="mb-5 mt-1 text-sm text-ash">
                Take a screenshot in Dawn of War 4 (<span className="kbd">Win</span>+<span className="kbd">Shift</span>+<span className="kbd">S</span> or Steam&apos;s
                <span className="kbd ml-1">F12</span>) and paste it right here. Show the army in battle, close-ups of details, vehicles — up to 10.
              </p>
              <ShotUploader shots={shots} onChange={setShots} />
              {err("shots")}
            </section>
          )}

          {step === 1 && (
            <fieldset className="grid gap-5 sm:grid-cols-2">
              <legend className="mb-4 font-display text-2xl uppercase tracking-wide">The scheme</legend>
              <label className="sm:col-span-2">
                <span className="mb-1 block text-sm">Scheme code * <span className="text-ash">(Army Painter › Create Scheme Code › Copy)</span></span>
                <input value={f.code} onChange={(e) => set("code", e.target.value.replace(/\s/g, ""))} maxLength={6}
                  {...aria("code")} placeholder="Ab3-x9" className={`${field("code")} font-mono text-2xl tracking-[0.3em]`} />
                {err("code")}
              </label>
              <label className="sm:col-span-2">
                <span className="mb-1 block text-sm">Scheme name *</span>
                <input value={f.name} onChange={(e) => set("name", e.target.value)} maxLength={60} {...aria("name")}
                  placeholder="e.g. Onyx Legio" className={field("name")} />
                {err("name")}
              </label>
              <label>
                <span className="mb-1 block text-sm">Faction *</span>
                <select value={f.faction} onChange={(e) => set("faction", e.target.value)} {...aria("faction")} className={field("faction")}>
                  <option value="">Select…</option>
                  {Object.entries(FACTIONS).map(([k, x]) => <option key={k} value={k}>{x.name}</option>)}
                </select>
                {err("faction")}
              </label>
              <label>
                <span className="mb-1 block text-sm">Chapter / clan / dynasty</span>
                <input value={f.subfaction} onChange={(e) => set("subfaction", e.target.value)} maxLength={40}
                  placeholder="e.g. Salamanders" className={field("subfaction")} />
              </label>

              <fieldset className="sm:col-span-2">
                <legend className="mb-1 block text-sm">Who made it?</legend>
                <div className="grid grid-cols-2 gap-2">
                  {([["self", "★ I made it", "Credited as Creator"], ["found", "↗ I found it", "Shared find — credit the creator"]] as const).map(([v, t, d]) => (
                    <label key={v} className={`cursor-pointer border px-3 py-2.5 text-sm ${f.made === v ? "border-gold bg-gold/10 text-gold-bright" : "border-rivet"}`}>
                      <input type="radio" name="made" className="sr-only" checked={f.made === v} onChange={() => set("made", v)} />
                      <strong className="block">{t}</strong>
                      <span className="text-xs text-ash">{d}</span>
                    </label>
                  ))}
                </div>
              </fieldset>
              <label>
                <span className="mb-1 block text-sm">Your painter name *</span>
                <input value={f.painter} onChange={(e) => set("painter", e.target.value)} maxLength={40} {...aria("painter")} className={field("painter")} />
                {err("painter")}
              </label>
              {f.made === "found" ? (
                <label>
                  <span className="mb-1 block text-sm">Original creator *</span>
                  <input value={f.creator} onChange={(e) => set("creator", e.target.value)} maxLength={60} {...aria("creator")}
                    placeholder="e.g. Name (DoW4 Discord)" className={field("creator")} />
                  {err("creator")}
                </label>
              ) : <div className="hidden sm:block" />}

              {([["mode", "Painter mode", [["basic", "Basic", "Whole army"], ["advanced", "Advanced", "Per unit"]]], ["lore", "Lore", [["canon", "Canon", "Official colors"], ["custom", "Custom", "Homebrew"]]]] as const).map(([k, l, opts]) => (
                <fieldset key={k}>
                  <legend className="mb-1 block text-sm">{l}</legend>
                  <div className="flex gap-2">
                    {opts.map(([v, t, d]) => (
                      <label key={v} className={`flex-1 cursor-pointer border px-3 py-2 text-sm ${f[k] === v ? "border-gold bg-gold/10 text-gold-bright" : "border-rivet"}`}>
                        <input type="radio" name={k} className="sr-only" checked={f[k] === v} onChange={() => set(k, v as never)} />
                        <strong className="block">{t}</strong>
                        <span className="text-xs text-ash">{d}</span>
                      </label>
                    ))}
                  </div>
                </fieldset>
              ))}
            </fieldset>
          )}

          {step === 2 && (
            <fieldset className="space-y-6">
              <legend className="mb-4 font-display text-2xl uppercase tracking-wide">Tags</legend>
              <fieldset>
                <legend className="mb-2 text-sm">Main colors *</legend>
                <div className="flex flex-wrap gap-1.5">
                  {COLORS.map((c) => (
                    <button key={c} type="button" aria-pressed={f.colors.includes(c)} onClick={() => toggle("colors", c)} className={`${chip(f.colors.includes(c))} inline-flex items-center gap-1.5`}>
                      <span className="size-2.5 rounded-full border border-white/20" style={{ background: COLOR_HEX[c] }} aria-hidden />
                      {c}
                    </button>
                  ))}
                </div>
                {err("colors")}
              </fieldset>
              <fieldset>
                <legend className="mb-2 text-sm">Style</legend>
                <div className="flex flex-wrap gap-1.5">
                  {STYLES.map((c) => (
                    <button key={c} type="button" aria-pressed={f.styles.includes(c)} onClick={() => toggle("styles", c)} className={chip(f.styles.includes(c))}>{c}</button>
                  ))}
                </div>
              </fieldset>
              <label className="block">
                <span className="mb-1 block text-sm">Notes</span>
                <textarea value={f.description} onChange={(e) => set("description", e.target.value)} rows={3} maxLength={280}
                  placeholder="Lore, inspiration, which units look best…" className={field("description")} />
                <span className="text-xs text-ash">{f.description.length}/280</span>
              </label>
            </fieldset>
          )}

          {step === 3 && (
            <div>
              <h2 className="mb-5 font-display text-2xl uppercase tracking-wide">Review &amp; submit</h2>
              <dl className="grid grid-cols-[130px_1fr] gap-y-3 text-sm">
                <dt className="text-ash">Name</dt><dd>{f.name}</dd>
                <dt className="text-ash">Code</dt><dd className="font-mono text-gold-bright">{f.code}</dd>
                <dt className="text-ash">Faction</dt><dd>{f.faction && FACTIONS[f.faction].name}{f.subfaction && ` › ${f.subfaction}`}</dd>
                <dt className="text-ash">Credit</dt><dd>{f.made === "self" ? `★ Creator — ${f.painter}` : `↗ Shared find — made by ${f.creator}, shared by ${f.painter}`}</dd>
                <dt className="text-ash">Mode / lore</dt><dd className="capitalize">{f.mode} · {f.lore}</dd>
                <dt className="text-ash">Colors</dt><dd>{f.colors.join(", ")}</dd>
                <dt className="text-ash">Screenshots</dt><dd>{readyUrls(shots).length}</dd>
              </dl>
              <p className="mt-5 text-xs text-ash">Submissions are reviewed by a moderator before going live — usually within a day.</p>
              {status === "error" && <p role="alert" className="mt-4 border border-blood/60 bg-blood/10 p-3 text-sm">✖ {msg}</p>}
            </div>
          )}

          <div className="mt-8 flex items-center justify-between border-t border-rivet pt-6">
            <button type="button" onClick={back} disabled={step === 0} className="px-4 py-2.5 text-ash hover:text-parchment disabled:invisible">← Back</button>
            {step < STEPS.length - 1 ? (
              <button type="button" onClick={next} className="bg-gold px-6 py-2.5 font-display uppercase tracking-widest text-void hover:bg-gold-bright">Continue →</button>
            ) : (
              <button type="button" onClick={submit} disabled={status === "sending"}
                className="bg-gold px-6 py-2.5 font-display uppercase tracking-widest text-void hover:bg-gold-bright disabled:opacity-60">
                {status === "sending" ? "Submitting…" : "Submit scheme"}
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Live preview, same layout as the archive cards */}
      <aside aria-label="Card preview" className="lg:sticky lg:top-24 lg:self-start">
        <p className="mb-3 font-display text-xs uppercase tracking-[0.2em] text-gold">Card preview</p>
        <div className="overflow-hidden border border-rivet bg-hull">
          <div className="relative aspect-[4/3] bg-void">
            {cover ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={cover.preview} alt="" className="h-full w-full object-cover" />
            ) : (
              <div className="grid h-full place-items-center text-sm text-ash">Your cover screenshot</div>
            )}
            <span className="absolute left-2 top-2 bg-void/85 px-2 py-0.5 text-xs font-semibold text-gold-bright">
              {f.made === "self" ? "★ Creator" : "↗ Shared find"}
            </span>
            {shots.length > 0 && (
              <span className="absolute right-2 top-2 bg-void/85 px-2 py-0.5 text-xs font-semibold">{shots.length} shot{shots.length > 1 ? "s" : ""}</span>
            )}
          </div>
          <div className="space-y-2 p-4">
            <p className="font-display text-lg uppercase">{f.name || "Scheme name"}</p>
            <p className="text-sm text-ash">{f.faction ? FACTIONS[f.faction].name : "Faction"} · {f.lore === "canon" ? (f.subfaction || "Canon") : "Custom"}</p>
            <p className="text-sm text-ash">by <span className="text-parchment">{f.painter || "you"}</span></p>
            <div className="flex gap-1">{f.colors.map((c) => <span key={c} className="size-3 rounded-full border border-white/20" style={{ background: COLOR_HEX[c] }} />)}</div>
            <p className="inline-block border border-rivet bg-void px-3 py-1.5 font-mono">{f.code || "······"}</p>
          </div>
        </div>
      </aside>
    </div>
  );
}
