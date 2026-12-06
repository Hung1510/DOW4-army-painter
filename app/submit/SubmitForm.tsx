"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { SchemePreview } from "@/components/SchemePreview";
import { CODE_RE, FACTIONS } from "@/lib/constants";

type FactionSlug = string;

type Form = {
  name: string;
  faction: FactionSlug | "";
  subfaction: string;
  painter: string;
  code: string;
  mode: "basic" | "advanced";
  lore: "canon" | "custom";
  palette: [string, string, string, string];
  colors: string[];
  styles: string[];
  description: string;
};

const STEPS = ["Details", "Code & colors", "Screenshot", "Review"] as const;
const MAX_MB = 5;

const empty: Form = {
  name: "", faction: "", subfaction: "", painter: "", code: "",
  mode: "basic", lore: "custom", palette: ["#2f62b8", "#d9a93a", "#ece6d6", "#c4231c"],
  colors: [], styles: [], description: "",
};

export function SubmitForm({ colors: COLORS, styles: STYLES }: { colors: string[]; styles: string[] }) {
  const [step, setStep] = useState(0);
  const [f, setF] = useState<Form>(empty);
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [status, setStatus] = useState<"idle" | "sending" | "ok" | "error">("idle");
  const [serverMsg, setServerMsg] = useState("");

  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview); }, [preview]);

  const set = <K extends keyof Form>(k: K, v: Form[K]) => setF((x) => ({ ...x, [k]: v }));
  const toggle = (k: "colors" | "styles", v: string) =>
    set(k, f[k].includes(v) ? f[k].filter((x) => x !== v) : [...f[k], v]);

  const validate = (s: number) => {
    const e: Record<string, string> = {};
    if (s === 0) {
      if (f.name.trim().length < 3) e.name = "Name needs at least 3 characters.";
      if (!f.faction) e.faction = "Pick a faction.";
      if (f.painter.trim().length < 2) e.painter = "Tell us who painted it.";
    }
    if (s === 1) {
      if (!CODE_RE.test(f.code.trim())) e.code = "Codes are exactly 6 characters: letters, numbers, - or _.";
      if (f.colors.length === 0) e.colors = "Tag at least one main color so people can find it.";
    }
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const next = () => validate(step) && setStep((s) => Math.min(s + 1, STEPS.length - 1));
  const back = () => setStep((s) => Math.max(s - 1, 0));

  const onFile = (fl: File | undefined) => {
    setErrors((e) => ({ ...e, file: "" }));
    if (!fl) return;
    if (!/^image\/(png|jpe?g|webp|avif)$/.test(fl.type)) return setErrors((e) => ({ ...e, file: "Use PNG, JPG, WebP or AVIF." }));
    if (fl.size > MAX_MB * 1024 * 1024) return setErrors((e) => ({ ...e, file: `Max ${MAX_MB} MB.` }));
    setFile(fl);
    setPreview(URL.createObjectURL(fl));
  };

  const submit = async () => {
    if (!validate(0) || !validate(1)) return;
    setStatus("sending");
    try {
      const body = new FormData();
      body.set("payload", JSON.stringify({ ...f, code: f.code.trim() }));
      if (file) body.set("image", file);
      const res = await fetch("/api/schemes", { method: "POST", body });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Submission failed");
      setStatus("ok");
      setServerMsg(json.message);
    } catch (err) {
      setStatus("error");
      setServerMsg(err instanceof Error ? err.message : "Something went wrong");
    }
  };

  if (status === "ok") {
    return (
      <div role="status" className="plate-cut border border-toxic/50 bg-hull p-10 text-center">
        <p className="text-5xl text-toxic" aria-hidden>✔</p>
        <h2 className="mt-4 font-display text-3xl uppercase tracking-wide">Scheme submitted</h2>
        <p className="mx-auto mt-2 max-w-md text-ash">{serverMsg}</p>
        <div className="mt-6 flex justify-center gap-3">
          <button onClick={() => { setF(empty); setFile(null); setPreview(null); setStep(0); setStatus("idle"); }}
            className="border border-rivet px-5 py-2.5 hover:border-ash">Submit another</button>
          <Link href="/schemes" className="bg-gold px-5 py-2.5 font-semibold text-void hover:bg-gold-bright">Browse schemes</Link>
        </div>
      </div>
    );
  }

  const fieldCls = (k: string) =>
    `w-full border bg-plate px-3 py-2.5 focus:outline-none ${errors[k] ? "border-blood" : "border-rivet focus:border-gold"}`;
  const Err = ({ k }: { k: string }) =>
    errors[k] ? <p id={`${k}-err`} className="mt-1 text-sm text-blood">{errors[k]}</p> : null;

  return (
    <div className="grid gap-10 lg:grid-cols-[1fr_340px]">
      <div>
        {/* Stepper */}
        <ol className="mb-8 grid grid-cols-4 gap-2" aria-label="Progress">
          {STEPS.map((s, i) => (
            <li key={s} aria-current={i === step ? "step" : undefined}>
              <div className={`h-1 ${i <= step ? "bg-gold" : "bg-rivet"}`} />
              <p className={`mt-2 font-display text-xs uppercase tracking-widest ${i === step ? "text-gold-bright" : "text-ash"}`}>
                <span className="hidden sm:inline">{i + 1}. </span>{s}
              </p>
            </li>
          ))}
        </ol>

        <div className="plate-cut border border-rivet bg-hull p-6 sm:p-8">
          {step === 0 && (
            <fieldset className="grid gap-5 sm:grid-cols-2">
              <legend className="mb-4 font-display text-2xl uppercase tracking-wide">Scheme details</legend>
              <label className="sm:col-span-2">
                <span className="mb-1 block text-sm">Scheme name *</span>
                <input value={f.name} onChange={(e) => set("name", e.target.value)} maxLength={60}
                  aria-invalid={!!errors.name} aria-describedby={errors.name ? "name-err" : undefined}
                  placeholder="e.g. Crimson Fists — 4th Company" className={fieldCls("name")} />
                <Err k="name" />
              </label>
              <label>
                <span className="mb-1 block text-sm">Faction *</span>
                <select value={f.faction} onChange={(e) => set("faction", e.target.value as FactionSlug)}
                  aria-invalid={!!errors.faction} aria-describedby={errors.faction ? "faction-err" : undefined}
                  className={fieldCls("faction")}>
                  <option value="">Select…</option>
                  {Object.entries(FACTIONS).map(([k, x]) => <option key={k} value={k}>{x.name}</option>)}
                </select>
                <Err k="faction" />
              </label>
              <label>
                <span className="mb-1 block text-sm">Chapter / clan / dynasty</span>
                <input value={f.subfaction} onChange={(e) => set("subfaction", e.target.value)} maxLength={40}
                  placeholder="e.g. Crimson Fists" className={fieldCls("subfaction")} />
              </label>
              <label>
                <span className="mb-1 block text-sm">Painter name *</span>
                <input value={f.painter} onChange={(e) => set("painter", e.target.value)} maxLength={40}
                  aria-invalid={!!errors.painter} aria-describedby={errors.painter ? "painter-err" : undefined}
                  className={fieldCls("painter")} />
                <Err k="painter" />
              </label>
              <fieldset>
                <legend className="mb-1 block text-sm">Lore</legend>
                <div className="flex gap-2">
                  {(["canon", "custom"] as const).map((l) => (
                    <label key={l} className={`flex-1 cursor-pointer border px-3 py-2.5 text-center text-sm ${f.lore === l ? "border-gold bg-gold/10 text-gold-bright" : "border-rivet"}`}>
                      <input type="radio" name="lore" className="sr-only" checked={f.lore === l} onChange={() => set("lore", l)} />
                      {l === "canon" ? "Canon" : "Homebrew"}
                    </label>
                  ))}
                </div>
              </fieldset>
              <label className="sm:col-span-2">
                <span className="mb-1 block text-sm">Short description</span>
                <textarea value={f.description} onChange={(e) => set("description", e.target.value)} rows={3} maxLength={280}
                  className={fieldCls("description")} />
                <span className="text-xs text-ash">{f.description.length}/280</span>
              </label>
            </fieldset>
          )}

          {step === 1 && (
            <fieldset className="space-y-6">
              <legend className="mb-4 font-display text-2xl uppercase tracking-wide">Code &amp; colors</legend>
              <label className="block">
                <span className="mb-1 block text-sm">Scheme code * <span className="text-ash">(Army Painter › Create Scheme Code › Copy)</span></span>
                <input value={f.code} onChange={(e) => set("code", e.target.value.replace(/\s/g, ""))} maxLength={6}
                  aria-invalid={!!errors.code} aria-describedby={errors.code ? "code-err" : undefined}
                  placeholder="Ab3-x9" className={`${fieldCls("code")} font-mono text-2xl tracking-[0.3em]`} />
                <Err k="code" />
              </label>

              <fieldset>
                <legend className="mb-2 text-sm">Painter mode</legend>
                <div className="flex gap-2">
                  {(["basic", "advanced"] as const).map((m) => (
                    <label key={m} className={`flex-1 cursor-pointer border px-3 py-2.5 text-sm ${f.mode === m ? "border-gold bg-gold/10 text-gold-bright" : "border-rivet"}`}>
                      <input type="radio" name="mode" className="sr-only" checked={f.mode === m} onChange={() => set("mode", m)} />
                      <strong className="block">{m === "basic" ? "Basic" : "Advanced"}</strong>
                      <span className="text-xs text-ash">{m === "basic" ? "Whole army, shared slots" : "Per unit / per part"}</span>
                    </label>
                  ))}
                </div>
              </fieldset>

              <fieldset>
                <legend className="mb-2 text-sm">Preview palette <span className="text-ash">(used for the card thumbnail)</span></legend>
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  {["Primary", "Secondary", "Trim", "Glow"].map((l, i) => (
                    <label key={l} className="flex items-center gap-2 border border-rivet bg-plate p-2 text-sm">
                      <input type="color" value={f.palette[i]} aria-label={`${l} color`}
                        onChange={(e) => { const p = [...f.palette] as Form["palette"]; p[i] = e.target.value; set("palette", p); }}
                        className="size-8 cursor-pointer border-0 bg-transparent" />
                      {l}
                    </label>
                  ))}
                </div>
              </fieldset>

              <fieldset>
                <legend className="mb-2 text-sm">Main colors *</legend>
                <div className="flex flex-wrap gap-1.5">
                  {COLORS.map((c) => (
                    <button key={c} type="button" aria-pressed={f.colors.includes(c)} onClick={() => toggle("colors", c)}
                      className={`border px-2.5 py-1 text-xs ${f.colors.includes(c) ? "border-gold bg-gold text-void" : "border-rivet text-ash hover:text-parchment"}`}>
                      {c}
                    </button>
                  ))}
                </div>
                <Err k="colors" />
              </fieldset>
              <fieldset>
                <legend className="mb-2 text-sm">Style tags</legend>
                <div className="flex flex-wrap gap-1.5">
                  {STYLES.map((c) => (
                    <button key={c} type="button" aria-pressed={f.styles.includes(c)} onClick={() => toggle("styles", c)}
                      className={`border px-2.5 py-1 text-xs ${f.styles.includes(c) ? "border-gold bg-gold text-void" : "border-rivet text-ash hover:text-parchment"}`}>
                      {c}
                    </button>
                  ))}
                </div>
              </fieldset>
            </fieldset>
          )}

          {step === 2 && (
            <fieldset>
              <legend className="mb-2 font-display text-2xl uppercase tracking-wide">Screenshot <span className="text-base text-ash">(optional)</span></legend>
              <p className="mb-5 text-sm text-ash">Schemes with an in-game screenshot get copied far more. PNG/JPG/WebP, max {MAX_MB} MB.</p>
              <label
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => { e.preventDefault(); onFile(e.dataTransfer.files[0]); }}
                className={`flex min-h-56 cursor-pointer flex-col items-center justify-center gap-2 border-2 border-dashed p-6 text-center ${errors.file ? "border-blood" : "border-rivet hover:border-gold"}`}
              >
                {preview ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={preview} alt="Screenshot preview" className="max-h-64 object-contain" />
                ) : (
                  <>
                    <span className="text-4xl text-ash" aria-hidden>⬆</span>
                    <span className="font-display uppercase tracking-widest">Drop image or click to upload</span>
                  </>
                )}
                <input type="file" accept="image/png,image/jpeg,image/webp,image/avif" className="sr-only"
                  onChange={(e) => onFile(e.target.files?.[0])} />
              </label>
              <Err k="file" />
              {file && (
                <button type="button" onClick={() => { setFile(null); setPreview(null); }} className="mt-3 text-sm text-blood hover:underline">
                  Remove image
                </button>
              )}
            </fieldset>
          )}

          {step === 3 && (
            <div>
              <h2 className="mb-5 font-display text-2xl uppercase tracking-wide">Review &amp; submit</h2>
              <dl className="grid grid-cols-[140px_1fr] gap-y-3 text-sm">
                <dt className="text-ash">Name</dt><dd>{f.name}</dd>
                <dt className="text-ash">Faction</dt><dd>{f.faction && FACTIONS[f.faction].name}{f.subfaction && ` › ${f.subfaction}`}</dd>
                <dt className="text-ash">Painter</dt><dd>{f.painter}</dd>
                <dt className="text-ash">Code</dt><dd className="font-mono text-gold-bright">{f.code}</dd>
                <dt className="text-ash">Mode / lore</dt><dd className="capitalize">{f.mode} · {f.lore}</dd>
                <dt className="text-ash">Colors</dt><dd>{f.colors.join(", ")}</dd>
                <dt className="text-ash">Styles</dt><dd>{f.styles.join(", ") || "—"}</dd>
                <dt className="text-ash">Screenshot</dt><dd>{file ? file.name : "None"}</dd>
              </dl>
              {status === "error" && (
                <p role="alert" className="mt-5 border border-blood/60 bg-blood/10 p-3 text-sm">✖ {serverMsg}. Please check and try again.</p>
              )}
            </div>
          )}

          <div className="mt-8 flex items-center justify-between border-t border-rivet pt-6">
            <button type="button" onClick={back} disabled={step === 0}
              className="px-4 py-2.5 text-ash hover:text-parchment disabled:invisible">← Back</button>
            {step < STEPS.length - 1 ? (
              <button type="button" onClick={next}
                className="bg-gold px-6 py-2.5 font-display uppercase tracking-widest text-void hover:bg-gold-bright">
                Continue →
              </button>
            ) : (
              <button type="button" onClick={submit} disabled={status === "sending"}
                className="bg-gold px-6 py-2.5 font-display uppercase tracking-widest text-void hover:bg-gold-bright disabled:opacity-60">
                {status === "sending" ? "Submitting…" : "Submit scheme"}
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Live card preview */}
      <aside aria-label="Live preview" className="lg:sticky lg:top-24 lg:self-start">
        <p className="mb-3 font-display text-xs uppercase tracking-[0.2em] text-gold">Live preview</p>
        <div className="plate-cut overflow-hidden border border-rivet bg-hull">
          {preview ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={preview} alt="" className="aspect-[4/3] w-full object-cover" />
          ) : (
            <SchemePreview palette={f.palette} code={f.code || "preview"} className="aspect-[4/3] w-full" />
          )}
          <div className="p-4">
            <p className="font-display text-lg uppercase">{f.name || "Your scheme name"}</p>
            <p className="text-sm text-ash">{f.faction ? FACTIONS[f.faction].name : "Faction"} · by {f.painter || "you"}</p>
            <p className="mt-3 inline-block border border-gold/60 px-3 py-1 font-mono text-gold-bright">{f.code || "······"}</p>
          </div>
        </div>
      </aside>
    </div>
  );
}
