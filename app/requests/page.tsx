import type { Metadata } from "next";
import { REQUESTS } from "@/lib/data";
import { RequestBoard } from "./RequestBoard";

export const metadata: Metadata = {
  title: "Scheme Requests — Ask the Community to Paint Your Army",
  description: "Request a Dawn of War 4 Army Painter scheme for any chapter, clan or dynasty — or fulfil one for the community.",
  alternates: { canonical: "/requests" },
};

export default function RequestsPage() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6">
      <h1 className="font-display text-5xl uppercase tracking-wide">Request board</h1>
      <p className="mt-3 max-w-2xl text-ash">
        Looking for a scheme nobody has made yet? Post it here. Painters pick up requests and link the finished code.
      </p>
      <div className="mt-10">
        <RequestBoard initial={REQUESTS} />
      </div>
    </div>
  );
}
