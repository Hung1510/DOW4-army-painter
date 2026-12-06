import Link from "next/link";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-xl px-4 py-24 text-center">
      <p className="font-display text-8xl text-gold-bright">404</p>
      <h1 className="mt-4 font-display text-3xl uppercase tracking-wide">Lost in the warp</h1>
      <p className="mt-2 text-ash">This page doesn&apos;t exist — or the scheme was purged.</p>
      <Link href="/schemes" className="mt-8 inline-block bg-gold px-5 py-3 font-display uppercase tracking-widest text-void">
        Back to the library
      </Link>
    </div>
  );
}
