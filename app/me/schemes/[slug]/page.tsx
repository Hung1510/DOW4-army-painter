import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { currentUser } from "@/lib/auth";
import { getSchemeWithShots } from "@/lib/community";
import { COLORS, COLOR_HEX, STYLES } from "@/lib/data";
import { canEdit } from "@/lib/permissions";
import { saveScheme } from "../../actions";

export const metadata: Metadata = { title: "Edit scheme", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function EditScheme({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ error?: string }>;
}) {
  const { slug } = await params;
  const user = await currentUser();
  if (!user) redirect(`/login?next=/me/schemes/${slug}`);
  const s = await getSchemeWithShots(slug);
  if (!s) notFound();
  if (!canEdit(user, s)) redirect("/me?edit=denied");
  const { error } = await searchParams;

  const chip = "cursor-pointer border px-2.5 py-1 text-xs has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-gold-bright has-[:checked]:border-gold has-[:checked]:bg-gold has-[:checked]:text-void border-rivet text-ash hover:text-parchment";

  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
      <Link href="/me" className="text-sm text-ash hover:text-parchment">← Dashboard</Link>
      <p className="mt-6 font-mono text-[11px] uppercase tracking-[0.3em] text-gold">Edit scheme file · {s.code}</p>
      <h1 className="mt-2 font-display text-4xl uppercase tracking-wide">{s.name}</h1>
      <p className="mt-2 text-sm text-ash">
        Name, code and credit stay fixed. Need to change them, or add screenshots? Post screenshots on the{" "}
        <Link href={`/schemes/${s.slug}#add-shots`} className="text-gold hover:underline">scheme page</Link>.
      </p>
      {error === "colors" && <p role="alert" className="mt-4 border border-blood/50 bg-blood/10 p-3 text-sm">Pick at least one color.</p>}

      <form action={saveScheme} className="hud mt-8 space-y-6 p-6">
        <input type="hidden" name="slug" value={s.slug} />
        <label className="block">
          <span className="mb-1 block font-mono text-[11px] uppercase tracking-widest text-ash">Notes</span>
          <textarea
            name="description"
            defaultValue={s.description}
            maxLength={400}
            rows={4}
            placeholder="Lore, inspiration, which units look best…"
            className="w-full border border-rivet bg-plate px-3 py-2.5 focus:border-gold focus:outline-none"
          />
        </label>
        <fieldset>
          <legend className="mb-2 font-mono text-[11px] uppercase tracking-widest text-ash">Main colors</legend>
          <div className="flex flex-wrap gap-1.5">
            {COLORS.map((c) => (
              <label key={c} className={`${chip} inline-flex items-center gap-1.5`}>
                <input type="checkbox" name="colors" value={c} defaultChecked={s.colors.includes(c)} className="sr-only" />
                <span className="size-2.5 rounded-full ring-1 ring-white/25" style={{ background: COLOR_HEX[c] }} aria-hidden />
                {c}
              </label>
            ))}
          </div>
        </fieldset>
        <fieldset>
          <legend className="mb-2 font-mono text-[11px] uppercase tracking-widest text-ash">Style</legend>
          <div className="flex flex-wrap gap-1.5">
            {STYLES.map((c) => (
              <label key={c} className={chip}>
                <input type="checkbox" name="styles" value={c} defaultChecked={s.styles.includes(c)} className="sr-only" />
                {c}
              </label>
            ))}
          </div>
        </fieldset>
        <div className="flex gap-3 border-t border-rivet pt-5">
          <button className="bg-gold px-5 py-2.5 font-display uppercase tracking-widest text-void hover:bg-gold-bright">Save changes</button>
          <Link href="/me" className="px-4 py-2.5 text-ash hover:text-parchment">Cancel</Link>
        </div>
      </form>
    </div>
  );
}
