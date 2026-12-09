"use client";

import Image from "next/image";
import { useState } from "react";
import { photoUrl } from "@/lib/data";

export function BeforeAfter() {
  const [position, setPosition] = useState(54);

  return (
    <section className="mt-24 grid gap-10 border-t border-black/15 pt-12 md:grid-cols-[.65fr_1.35fr] md:items-center md:gap-16">
      <div>
        <p className="eyebrow mb-4 text-orange">A little darkroom thinking</p>
        <h2 className="serif text-4xl leading-[1.02] tracking-[-.05em] md:text-5xl">The light is found.<br /><em>The feeling is finished.</em></h2>
        <p className="mt-5 max-w-[330px] text-sm leading-6 text-ink/60">Drag the frame to explore a tonal study beside its final color treatment. The slider is a visual sample; each delivered photograph receives its own careful finish.</p>
      </div>
      <div>
        <div className="image-reveal relative aspect-[1.45/1] overflow-hidden bg-ink" style={{ touchAction: "pan-y" }}>
          <Image src={photoUrl("photo-1511285560929-80b456fea0bc", 1500)} alt="A couple dancing together in the evening, shown with a color treatment comparison" fill sizes="(max-width: 768px) 100vw, 65vw" className="object-cover" />
          <div className="absolute inset-0 overflow-hidden" style={{ clipPath: `inset(0 ${100 - position}% 0 0)` }}>
            <Image src={photoUrl("photo-1511285560929-80b456fea0bc", 1500)} alt="" fill sizes="(max-width: 768px) 100vw, 65vw" className="object-cover contrast-[.88] saturate-[.48] brightness-[.78]" />
          </div>
          <span className="eyebrow absolute left-4 top-4 z-[2] bg-ink/75 px-3 py-2 text-white">Tonal study</span>
          <span className="eyebrow absolute right-4 top-4 z-[2] bg-paper/90 px-3 py-2 text-ink">Final color</span>
          <div aria-hidden="true" className="absolute bottom-0 top-0 z-[3] w-px bg-white shadow-[0_0_10px_rgba(0,0,0,.4)]" style={{ left: `${position}%` }}>
            <span className="absolute left-1/2 top-1/2 grid h-10 w-10 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border border-white bg-orange text-white"><span className="text-[11px]">↔</span></span>
          </div>
          <input type="range" min="5" max="95" value={position} onChange={(event) => setPosition(Number(event.target.value))} aria-label="Compare tonal study with final color treatment" className="focus-ring absolute inset-0 z-[4] h-full w-full cursor-ew-resize opacity-0" />
        </div>
        <div className="mt-3 flex justify-between"><span className="eyebrow text-ink/40">Drag to reveal</span><span className="eyebrow text-ink/40">An image, made to feel</span></div>
      </div>
    </section>
  );
}
