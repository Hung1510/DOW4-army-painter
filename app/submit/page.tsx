import type { Metadata } from "next";
import { COLORS, STYLES } from "@/lib/data";
import { MySubmissions } from "@/components/MySubmissions";
import { SubmitForm } from "./SubmitForm";

export const metadata: Metadata = {
  title: "Submit a Dawn of War 4 Scheme Code",
  description: "Share your Dawn of War IV Army Painter scheme with the community in four quick steps.",
  alternates: { canonical: "/submit" },
};

export default function SubmitPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
      <h1 className="font-display text-5xl uppercase tracking-wide">Submit a scheme</h1>
      <p className="mt-3 max-w-2xl text-ash">
        Paste your in-game screenshots, then the code from Army Painter › <strong className="text-parchment">Create Scheme Code</strong> ›{" "}
        <strong className="text-parchment">Copy Scheme Code</strong>. Then paste it below.
      </p>
      <div className="mt-10">
        <MySubmissions />
        <SubmitForm colors={COLORS} styles={STYLES} />
      </div>
    </div>
  );
}
