import type { Metadata } from "next";
import Link from "next/link";
import { JsonLd } from "@/components/JsonLd";
import { absoluteUrl } from "@/lib/site";

export const metadata: Metadata = {
  title: "Dawn of War 4 Army Painter Guide: Codes, Basic vs Advanced, Materials & Weathering",
  description:
    "Complete Dawn of War 4 Army Painter guide: how to redeem and share scheme codes, Basic vs Advanced painter, materials, metallics, emission, decals and weathering — plus tips for great screenshots.",
  alternates: { canonical: "/guide" },
};

const FAQ = [
  {
    q: "How do I redeem a scheme code in Dawn of War 4?",
    a: "Open the Army Painter, press the + button at the bottom right of your schemes list (not the styles one), choose Redeem Scheme Code, paste the code and confirm.",
  },
  {
    q: "Are Dawn of War 4 scheme codes case-sensitive?",
    a: "Yes. Copy and paste the code rather than typing it, because a single wrong capital letter loads a different scheme or fails.",
  },
  {
    q: "How do I share my own Army Painter scheme?",
    a: "Paint your army and save it as a scheme, choose Create Scheme Code, then Copy Scheme Code. That uploads it to the game's servers. Submit the code and a screenshot on our Submit page.",
  },
  {
    q: "I changed my scheme — do I need a new code?",
    a: "No. Save your changes and use Update Scheme; the same code will deliver the new version to everyone.",
  },
  {
    q: "Which factions can I paint in Dawn of War 4?",
    a: "All four launch factions: Space Marines, Adeptus Mechanicus, Necrons and Orks. Your painted schemes carry over into the full game.",
  },
  {
    q: "Where can I find Dawn of War 4 Army Painter codes?",
    a: "Browse the DoW4 Codex archive: every scheme has in-game screenshots, credit to its creator and a one-click Copy button. You can filter by faction, chapter, color and style.",
  },
  {
    q: "What is the difference between Basic and Advanced painter mode?",
    a: "Basic paints the whole army with a few shared color slots (primary, secondary, tertiary). Advanced lets you color individual units and parts, with material options like gloss, metallic, edge wear and glow.",
  },
];

const STEPS = [
  ["Copy a code", "Find a scheme on this site and hit Copy. The code is now on your clipboard."],
  ["Open Army Painter", "Launch Dawn of War IV and open the Army Painter."],
  ["Press + under your schemes", "Use the + button at the bottom right of the schemes list — not the one for styles."],
  ["Redeem Scheme Code", "Choose Redeem Scheme Code, paste the code and confirm. Done."],
];

export default function GuidePage() {
  return (
    <article className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
      <JsonLd
        data={[
          {
            "@context": "https://schema.org",
            "@type": "HowTo",
            name: "How to redeem an Army Painter scheme code in Dawn of War IV",
            url: absoluteUrl("/guide"),
            step: STEPS.map(([name, text], i) => ({ "@type": "HowToStep", position: i + 1, name, text })),
          },
          {
            "@context": "https://schema.org",
            "@type": "FAQPage",
            mainEntity: FAQ.map((f) => ({
              "@type": "Question",
              name: f.q,
              acceptedAnswer: { "@type": "Answer", text: f.a },
            })),
          },
        ]}
      />
      <p className="font-display text-sm uppercase tracking-[0.3em] text-gold">Guide</p>
      <h1 className="mt-3 font-display text-4xl uppercase leading-tight tracking-wide sm:text-5xl">
        Dawn of War 4 Army Painter guide
      </h1>
      <p className="mt-4 text-lg text-ash">
        Dawn of War IV turns any saved color scheme into a short code. Here&apos;s how to load someone else&apos;s — and
        share your own.
      </p>

      <h2 className="mt-12 font-display text-2xl uppercase tracking-wide">Redeem a code in 4 steps</h2>
      <ol className="mt-5 space-y-4">
        {STEPS.map(([t, d], i) => (
          <li key={t} className="flex gap-4 border border-rivet bg-hull p-5">
            <span className="font-display text-3xl text-gold-bright">{i + 1}</span>
            <div>
              <h3 className="font-display text-lg uppercase tracking-wide">{t}</h3>
              <p className="text-ash">{d}</p>
            </div>
          </li>
        ))}
      </ol>

      <section className="mt-14 space-y-4 text-ash" aria-labelledby="modes-h">
        <h2 id="modes-h" className="font-display text-2xl uppercase tracking-wide text-parchment">Basic vs Advanced Army Painter</h2>
        <p>
          <strong className="text-parchment">Basic</strong> is the quick route: a handful of shared color slots repaint your
          whole army at once, which is perfect for canon chapter colors or a fast homebrew.
        </p>
        <p>
          <strong className="text-parchment">Advanced</strong> lets you paint individual units, armor plates and body parts.
          Use it for sergeants with different helmets, vehicles with their own camo, or a squad marked out by company
          colors. On DoW4 Codex, Advanced schemes carry an <span className="font-mono text-gold-bright">[A]</span> tag, and
          you can filter for them.
        </p>
      </section>

      <section className="mt-12 space-y-4 text-ash" aria-labelledby="materials-h">
        <h2 id="materials-h" className="font-display text-2xl uppercase tracking-wide text-parchment">Materials, metallics &amp; weathering</h2>
        <p>Every slot is more than a color. The painter also lets you change:</p>
        <ul className="list-disc space-y-1.5 pl-5">
          <li><strong className="text-parchment">Material &amp; finish</strong>: matte cloth, glossy ceramite, metallic trim and gradients.</li>
          <li><strong className="text-parchment">Smoothness</strong>: how sharp or soft reflections look, which matters most on gold and silver.</li>
          <li><strong className="text-parchment">Emission</strong>: glowing lenses, gauss weapons and power fields (Necron greens, Mechanicus blues).</li>
          <li><strong className="text-parchment">Decals</strong>: chapter and clan markings.</li>
          <li><strong className="text-parchment">Wear</strong>: from parade-ground pristine to battle-worn chipping and grime.</li>
        </ul>
        <p>
          Tip: grimdark schemes read best with heavy wear on desaturated base colors. Parade schemes look sharpest with low
          wear, high smoothness and bright metallics.
        </p>
      </section>

      <section className="mt-12 space-y-4 text-ash" aria-labelledby="share-h">
        <h2 id="share-h" className="font-display text-2xl uppercase tracking-wide text-parchment">Share your scheme (and get it copied)</h2>
        <ol className="list-decimal space-y-1.5 pl-5">
          <li>Save your army as a scheme, then choose <strong className="text-parchment">Create Scheme Code</strong> → <strong className="text-parchment">Copy Scheme Code</strong>.</li>
          <li>Take 3–6 in-game screenshots: a full army shot, a close-up of an infantry model and one vehicle. Daylight maps show colors most accurately.</li>
          <li>
            Open <Link href="/submit" className="text-gold underline-offset-4 hover:underline">Submit a scheme</Link>, paste the
            screenshots with <span className="kbd">Ctrl</span>+<span className="kbd">V</span>, then add the code and tags.
          </li>
          <li>Changed your colors later? Save and use <strong className="text-parchment">Update Scheme</strong>; your code stays the same.</li>
        </ol>
      </section>

      <h2 className="mt-14 font-display text-2xl uppercase tracking-wide">Frequently asked questions</h2>
      <div className="mt-5 divide-y divide-rivet border-y border-rivet">
        {FAQ.map((f) => (
          <details key={f.q} className="group py-4">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-semibold">
              {f.q}
              <span aria-hidden className="text-gold transition group-open:rotate-45">+</span>
            </summary>
            <p className="mt-2 text-ash">{f.a}</p>
          </details>
        ))}
      </div>

      <div className="mt-12 flex flex-wrap gap-3">
        <Link href="/schemes" className="bg-gold px-5 py-3 font-display uppercase tracking-widest text-void hover:bg-gold-bright">
          Find a scheme
        </Link>
        <Link href="/submit" className="border border-rivet px-5 py-3 font-display uppercase tracking-widest hover:border-ash">
          Share yours
        </Link>
      </div>
    </article>
  );
}
