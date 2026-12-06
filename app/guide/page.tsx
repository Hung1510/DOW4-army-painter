import type { Metadata } from "next";
import Link from "next/link";
import { JsonLd } from "@/components/JsonLd";
import { absoluteUrl } from "@/lib/site";

export const metadata: Metadata = {
  title: "How to Use Army Painter Codes in Dawn of War 4 (Redeem & Share Guide)",
  description:
    "Step-by-step guide to redeeming and sharing Army Painter scheme codes in Dawn of War IV, plus Basic vs Advanced painter mode explained.",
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
        How to use Army Painter codes in Dawn of War 4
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
