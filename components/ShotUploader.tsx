"use client";

import { useCallback, useEffect, useRef, useState } from "react";

export type Shot = {
  id: string;
  preview: string;
  url?: string;
  status: "processing" | "uploading" | "done" | "error";
  error?: string;
};

const ACCEPT = ["image/png", "image/jpeg", "image/webp", "image/avif"];
const MAX_INPUT = 25 * 1024 * 1024; // raw screenshot before resize

// Resize to ≤1920px and re-encode as WebP in the browser → fast uploads, consistent files.
async function compress(file: File): Promise<Blob> {
  const bmp = await createImageBitmap(file);
  const scale = Math.min(1, 1920 / Math.max(bmp.width, bmp.height));
  const w = Math.round(bmp.width * scale);
  const h = Math.round(bmp.height * scale);
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  canvas.getContext("2d")!.drawImage(bmp, 0, 0, w, h);
  bmp.close();
  const enc = (type: string, q: number) => new Promise<Blob | null>((r) => canvas.toBlob(r, type, q));
  const webp = await enc("image/webp", 0.86);
  if (webp && webp.type === "image/webp") return webp;
  return (await enc("image/jpeg", 0.88)) ?? file; // Safari can't encode WebP
}

async function upload(blob: Blob): Promise<string> {
  const fd = new FormData();
  fd.set("file", blob, `shot.${blob.type.split("/")[1] || "webp"}`);
  const res = await fetch("/api/upload", { method: "POST", body: fd });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(json.error || "Upload failed");
  return json.url;
}

/**
 * Screenshot drop zone: paste (Ctrl/⌘+V anywhere on the page), drag & drop, or browse.
 * Each image is resized, uploaded straight away, and can be reordered — the first one is the cover.
 */
export function ShotUploader({
  shots,
  onChange,
  max = 10,
  label = "Paste, drop or browse in-game screenshots",
}: {
  shots: Shot[];
  onChange: (fn: (prev: Shot[]) => Shot[]) => void;
  max?: number;
  label?: string;
}) {
  const [drag, setDrag] = useState(false);
  const [note, setNote] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);
  const count = useRef(shots.length);
  count.current = shots.length;

  const patch = useCallback(
    (id: string, p: Partial<Shot>) => onChange((prev) => prev.map((s) => (s.id === id ? { ...s, ...p } : s))),
    [onChange],
  );

  const add = useCallback(
    (files: File[]) => {
      setNote("");
      const room = max - count.current;
      const ok = files.filter((f) => ACCEPT.includes(f.type) && f.size <= MAX_INPUT);
      if (ok.length < files.length) setNote("Some files were skipped — use PNG, JPG, WebP or AVIF under 25 MB.");
      if (ok.length > room) setNote(`Max ${max} screenshots — extra ones were skipped.`);
      const batch = ok.slice(0, Math.max(0, room)).map((file) => ({
        file,
        shot: { id: crypto.randomUUID(), preview: URL.createObjectURL(file), status: "processing" as const },
      }));
      if (!batch.length) return;
      onChange((prev) => [...prev, ...batch.map((b) => b.shot)]);
      batch.forEach(async ({ file, shot }) => {
        try {
          const blob = await compress(file);
          patch(shot.id, { status: "uploading" });
          const url = await upload(blob);
          patch(shot.id, { status: "done", url });
        } catch (e) {
          patch(shot.id, { status: "error", error: e instanceof Error ? e.message : "Upload failed" });
        }
      });
    },
    [max, onChange, patch],
  );

  // Paste from clipboard anywhere on the page (Win+Shift+S / PrtScn → Ctrl+V)
  useEffect(() => {
    const onPaste = (e: ClipboardEvent) => {
      const files = [...(e.clipboardData?.items ?? [])]
        .filter((i) => i.kind === "file" && i.type.startsWith("image/"))
        .map((i) => i.getAsFile())
        .filter((f): f is File => !!f);
      if (files.length) {
        e.preventDefault();
        add(files);
      }
    };
    window.addEventListener("paste", onPaste);
    return () => window.removeEventListener("paste", onPaste);
  }, [add]);

  const move = (i: number, d: number) =>
    onChange((prev) => {
      const a = [...prev];
      const j = i + d;
      if (j < 0 || j >= a.length) return a;
      [a[i], a[j]] = [a[j], a[i]];
      return a;
    });
  const remove = (id: string) =>
    onChange((prev) => {
      const s = prev.find((x) => x.id === id);
      if (s) URL.revokeObjectURL(s.preview);
      return prev.filter((x) => x.id !== id);
    });

  return (
    <div>
      <div
        role="button"
        tabIndex={0}
        aria-label={`${label}. ${shots.length} of ${max} added.`}
        onClick={() => inputRef.current?.click()}
        onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), inputRef.current?.click())}
        onDragOver={(e) => {
          e.preventDefault();
          setDrag(true);
        }}
        onDragLeave={() => setDrag(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDrag(false);
          add([...e.dataTransfer.files]);
        }}
        className={`flex min-h-44 cursor-pointer flex-col items-center justify-center gap-2 border-2 border-dashed p-6 text-center transition ${
          drag ? "border-toxic bg-toxic/5" : "border-rivet hover:border-gold"
        }`}
      >
        <svg viewBox="0 0 24 24" className="size-9 text-gold" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden>
          <rect x="3" y="5" width="18" height="14" rx="1" />
          <circle cx="9" cy="10" r="1.6" />
          <path d="m4 17 5-5 4 4 3-3 4 4" />
        </svg>
        <p className="font-display uppercase tracking-widest">{label}</p>
        <p className="text-sm text-ash">
          <span className="kbd">Ctrl</span> + <span className="kbd">V</span> to paste a screenshot · drag files here · or click
        </p>
        <p className="text-xs text-ash">
          {shots.length}/{max} · first image is the cover · resized to WebP automatically
        </p>
        <input
          ref={inputRef}
          type="file"
          multiple
          accept={ACCEPT.join(",")}
          className="sr-only"
          tabIndex={-1}
          onChange={(e) => {
            add([...(e.target.files ?? [])]);
            e.target.value = "";
          }}
        />
      </div>
      {note && <p className="mt-2 text-sm text-blood">{note}</p>}

      {shots.length > 0 && (
        <ol className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3" aria-label="Added screenshots">
          {shots.map((s, i) => (
            <li key={s.id} className={`relative border ${i === 0 ? "border-gold" : "border-rivet"} bg-void`}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={s.preview} alt={`Screenshot ${i + 1}`} className="aspect-[4/3] w-full object-cover" />
              {i === 0 && (
                <span className="absolute left-1.5 top-1.5 bg-gold px-1.5 py-0.5 font-display text-[10px] uppercase tracking-widest text-void">
                  Cover
                </span>
              )}
              {s.status !== "done" && (
                <span
                  className={`absolute inset-x-0 bottom-0 px-2 py-1 text-xs ${
                    s.status === "error" ? "bg-blood/90 text-parchment" : "bg-void/80 text-ash"
                  }`}
                  role={s.status === "error" ? "alert" : undefined}
                >
                  {s.status === "error" ? `✖ ${s.error}` : s.status === "processing" ? "Resizing…" : "Uploading…"}
                </span>
              )}
              <div className="absolute right-1 top-1 flex gap-1">
                {i > 0 && (
                  <button type="button" onClick={() => move(i, -1)} aria-label={`Move screenshot ${i + 1} earlier`}
                    className="grid size-7 place-items-center bg-void/80 text-sm hover:bg-gold hover:text-void">‹</button>
                )}
                {i < shots.length - 1 && (
                  <button type="button" onClick={() => move(i, 1)} aria-label={`Move screenshot ${i + 1} later`}
                    className="grid size-7 place-items-center bg-void/80 text-sm hover:bg-gold hover:text-void">›</button>
                )}
                <button type="button" onClick={() => remove(s.id)} aria-label={`Remove screenshot ${i + 1}`}
                  className="grid size-7 place-items-center bg-void/80 text-sm hover:bg-blood">✕</button>
              </div>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}

export const readyUrls = (shots: Shot[]) => shots.filter((s) => s.status === "done" && s.url).map((s) => s.url!);
export const stillUploading = (shots: Shot[]) => shots.some((s) => s.status === "processing" || s.status === "uploading");
