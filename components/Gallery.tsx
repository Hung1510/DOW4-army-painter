"use client";

import Image from "next/image";
import { useState } from "react";

// Screenshot gallery for a scheme: main image + thumbnails, arrow keys to cycle.
export function Gallery({ images, name }: { images: string[]; name: string }) {
  const [i, setI] = useState(0);
  const go = (d: number) => setI((x) => (x + d + images.length) % images.length);

  return (
    <div
      onKeyDown={(e) => {
        if (e.key === "ArrowRight") go(1);
        if (e.key === "ArrowLeft") go(-1);
      }}
    >
      <div className="relative aspect-[4/3] overflow-hidden bg-void">
        <Image
          key={images[i]}
          src={images[i]}
          alt={`${name}, screenshot ${i + 1} of ${images.length}`}
          fill
          sizes="(min-width:1024px) 60vw, 100vw"
          className="object-contain"
          priority={i === 0}
        />
        {images.length > 1 && (
          <>
            <button
              type="button"
              onClick={() => go(-1)}
              aria-label="Previous screenshot"
              className="absolute left-2 top-1/2 grid size-10 -translate-y-1/2 place-items-center bg-void/70 text-xl hover:bg-gold hover:text-void"
            >
              ‹
            </button>
            <button
              type="button"
              onClick={() => go(1)}
              aria-label="Next screenshot"
              className="absolute right-2 top-1/2 grid size-10 -translate-y-1/2 place-items-center bg-void/70 text-xl hover:bg-gold hover:text-void"
            >
              ›
            </button>
            <span className="absolute bottom-2 right-2 bg-void/80 px-2 py-0.5 font-mono text-xs">
              {i + 1}/{images.length}
            </span>
          </>
        )}
      </div>
      {images.length > 1 && (
        <ul className="flex gap-2 overflow-x-auto border-t border-rivet p-2" aria-label="Screenshots">
          {images.map((src, n) => (
            <li key={src} className="shrink-0">
              <button
                type="button"
                onClick={() => setI(n)}
                aria-label={`Show screenshot ${n + 1}`}
                aria-current={n === i}
                className={`relative block h-14 w-20 overflow-hidden border-2 ${n === i ? "border-gold" : "border-transparent opacity-60 hover:opacity-100"}`}
              >
                <Image src={src} alt="" fill sizes="80px" className="object-cover" loading="lazy" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
