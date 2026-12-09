"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowDown, ArrowUpRight, MoveUpRight } from "lucide-react";
import { AnimatePresence, motion, useMotionValue, useReducedMotion, useTransform } from "framer-motion";
import { useEffect, useState } from "react";
import { portfolio, photoUrl } from "@/lib/data";
import { Reveal } from "@/components/reveal";

const heroSlides = [
  { image: "photo-1519741497674-611481863552", alt: "A newly married couple sharing a quiet moment in the late afternoon", note: "The in-between" },
  { image: "photo-1534528741775-53994a69daeb", alt: "A portrait caught in soft window light", note: "A face, fully seen" },
  { image: "photo-1523050854058-8df90110c9f1", alt: "Graduates celebrating the end of a long journey", note: "A new beginning" },
  { image: "photo-1492684223066-81342ee5ff30", alt: "A room full of people celebrating together", note: "All of us, here" },
];

export function HomeExperience() {
  const reduceMotion = useReducedMotion();
  const [heroSlide, setHeroSlide] = useState(0);
  const pointerX = useMotionValue(0);
  const pointerY = useMotionValue(0);
  const imageX = useTransform(pointerX, [-1, 1], reduceMotion ? [0, 0] : [-11, 11]);
  const imageY = useTransform(pointerY, [-1, 1], reduceMotion ? [0, 0] : [-8, 8]);

  useEffect(() => {
    if (reduceMotion) return;
    const timer = window.setInterval(() => {
      setHeroSlide((current) => (current + 1) % heroSlides.length);
    }, 7500);
    return () => window.clearInterval(timer);
  }, [reduceMotion]);

  function moveHero(event: React.MouseEvent<HTMLElement>) {
    const bounds = event.currentTarget.getBoundingClientRect();
    pointerX.set(((event.clientX - bounds.left) / bounds.width - 0.5) * 2);
    pointerY.set(((event.clientY - bounds.top) / bounds.height - 0.5) * 2);
  }

  function resetHero() {
    pointerX.set(0);
    pointerY.set(0);
  }

  return (
    <>
      <section
        className="relative min-h-[calc(100svh-76px)] overflow-hidden bg-[#22221f] text-white"
        onMouseMove={moveHero}
        onMouseLeave={resetHero}
        aria-label="Northlight photography studio introduction"
      >
        <AnimatePresence initial={false}>
          <motion.div key={heroSlide} style={{ x: imageX, y: imageY, scale: 1.035 }} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: reduceMotion ? 0 : 1.2 }} className="absolute inset-0">
            <Image
              src={photoUrl(heroSlides[heroSlide].image, 2400)}
              alt={heroSlides[heroSlide].alt}
              fill
              priority={heroSlide === 0}
              sizes="100vw"
              className="object-cover object-center opacity-[.72]"
            />
          </motion.div>
        </AnimatePresence>
        <div className="absolute inset-0 bg-gradient-to-r from-black/60 via-black/15 to-black/5" />
        <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-transparent to-black/10" />
        <div className="grain absolute inset-0" />

        <div className="relative z-10 mx-auto flex min-h-[calc(100svh-76px)] max-w-[1600px] flex-col justify-between px-5 pb-7 pt-[12vh] md:px-10 md:pb-10 md:pt-[14vh]">
          <div className="flex items-start justify-between">
            <p className="eyebrow max-w-[180px] text-white/75">A photographer for<br />the beautifully ordinary</p>
            <span className="eyebrow hidden text-right text-white/75 sm:block">Portland, Oregon<br />Available everywhere</span>
          </div>
          <div className="max-w-[1000px]">
            <p className="eyebrow mb-5 text-white/70">Photography with a pulse · Est. 2016</p>
            <h1 className="serif max-w-[930px] text-[clamp(4.3rem,12.5vw,11.8rem)] leading-[.76] tracking-[-.075em]">
              <span className="block">Life, in</span>
              <span className="ml-[.17em] block italic text-[#e2d7bf]">its own light.</span>
            </h1>
            <div className="mt-8 flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
              <p className="max-w-[290px] text-sm leading-6 text-white/75">Honest photographs for the people, places, and passing seconds you want to keep.</p>
              <Link href="/work" className="focus-ring group inline-flex w-fit items-center gap-4 border-b border-white/55 pb-3 text-[10px] font-semibold uppercase tracking-[.17em] transition hover:border-orange">
                Explore the work <ArrowUpRight size={15} className="transition group-hover:translate-x-1 group-hover:-translate-y-1" />
              </Link>
            </div>
          </div>
          <div className="flex items-end justify-between border-t border-white/35 pt-4">
            <div className="flex items-center gap-3">
              <span className="eyebrow text-white/65">{String(heroSlide + 1).padStart(2, "0")} / 04 — {heroSlides[heroSlide].note}</span>
              <div className="hidden gap-1.5 sm:flex" aria-label="Choose hero photograph">
                {heroSlides.map((slide, index) => <button key={slide.note} onClick={() => setHeroSlide(index)} aria-label={`Show ${slide.note}`} aria-pressed={heroSlide === index} className={`h-1 transition-all ${heroSlide === index ? "w-8 bg-orange" : "w-3 bg-white/45 hover:bg-white"}`} />)}
              </div>
            </div>
            <span className="eyebrow flex items-center gap-2 text-white/65"><ArrowDown size={12} /> Keep looking</span>
            <span className="eyebrow hidden text-white/65 sm:block">45°31&apos;12.1&quot;N 122°40&apos;55.4&quot;W</span>
          </div>
        </div>
      </section>

      <section id="about" className="mx-auto max-w-[1600px] px-5 py-24 md:px-10 md:py-36">
        <div className="grid gap-14 md:grid-cols-[.8fr_1.2fr] md:gap-20">
          <Reveal>
            <p className="eyebrow flex items-center gap-3"><span className="h-px w-8 bg-orange" /> A little about the way I see</p>
            <div className="image-reveal relative mt-8 aspect-[4/5] max-w-[420px]">
              <Image src={photoUrl("photo-1506794778202-cad84cf45f1d", 900)} alt="Photographer Alex outside between shoots" fill sizes="(max-width: 768px) 90vw, 420px" className="object-cover" />
              <div className="absolute -bottom-4 -right-4 z-[2] bg-orange px-4 py-3 text-[10px] uppercase tracking-[.14em] text-white">Behind the camera since 2016</div>
            </div>
          </Reveal>
          <div className="flex flex-col justify-between md:py-4">
            <Reveal delay={0.1}>
              <p className="serif max-w-[820px] text-[clamp(2.4rem,5vw,5.1rem)] leading-[1.04] tracking-[-.055em]">The best photographs don&apos;t ask you to <em>perform.</em> They let you be.</p>
            </Reveal>
            <Reveal delay={0.2} className="mt-10 grid gap-8 sm:grid-cols-[1fr_auto] sm:items-end">
              <p className="max-w-[420px] text-sm leading-7 text-ink/65">I&apos;m Alex — a Portland-based photographer drawn to the unscripted stuff. Wind in your hair. Your dad trying not to cry. The look you give each other when nobody&apos;s watching. That&apos;s where the story is.</p>
              <Link href="/book" className="focus-ring inline-flex items-center gap-2 border-b border-ink pb-2 text-[10px] font-semibold uppercase tracking-[.15em]">Get to know me <MoveUpRight size={13} /></Link>
            </Reveal>
            <div className="mt-14 grid grid-cols-3 border-y border-black/15 py-5">
              {[["09", "years looking"], ["180+", "stories told"], ["12", "states traveled"]].map(([value, label]) => (
                <div key={label} className="border-r border-black/15 last:border-0"><span className="serif text-3xl">{value}</span><p className="eyebrow mt-2 text-ink/55">{label}</p></div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="bg-[#e6e3da] py-20 md:py-28">
        <div className="mx-auto max-w-[1600px] px-5 md:px-10">
          <Reveal className="mb-12 flex items-end justify-between gap-5">
            <div><p className="eyebrow mb-4 text-ink/55">A few frames I keep coming back to</p><h2 className="serif text-5xl tracking-[-.06em] md:text-7xl">Selected stories<span className="text-orange">.</span></h2></div>
            <Link href="/work" className="focus-ring hidden items-center gap-2 border-b border-ink pb-2 text-[10px] font-semibold uppercase tracking-[.13em] sm:flex">All the work <ArrowUpRight size={13} /></Link>
          </Reveal>
          <div className="grid gap-4 md:grid-cols-12 md:gap-6">
            {portfolio.slice(0, 4).map((photo, index) => (
              <Reveal key={photo.id} delay={index * 0.07} className={index === 0 ? "md:col-span-7 md:row-span-2" : index === 1 ? "md:col-span-5" : "md:col-span-5"}>
                <Link href="/work" className="group block">
                  <div className={`image-reveal relative ${index === 0 ? "aspect-[1.2/1] md:aspect-[.94/1]" : index === 1 ? "aspect-[1.65/1]" : "aspect-[1.6/1]"}`}>
                    <Image src={photoUrl(photo.image, 1400)} alt={photo.title} fill sizes="(max-width: 768px) 100vw, 60vw" className="object-cover" />
                    <span className="absolute left-4 top-4 z-[2] bg-paper px-3 py-2 eyebrow">{photo.category}</span>
                    <span className="absolute bottom-4 right-4 z-[2] grid h-10 w-10 place-items-center rounded-full bg-paper transition group-hover:bg-orange group-hover:text-white"><ArrowUpRight size={15} /></span>
                  </div>
                  <div className="flex items-center justify-between border-b border-black/15 py-3">
                    <span className="serif text-xl">{photo.title}</span><span className="eyebrow text-ink/50">{photo.location}</span>
                  </div>
                </Link>
              </Reveal>
            ))}
          </div>
          <Link href="/work" className="focus-ring mt-8 inline-flex items-center gap-2 border-b border-ink pb-2 text-[10px] font-semibold uppercase tracking-[.13em] sm:hidden">All the work <ArrowUpRight size={13} /></Link>
        </div>
      </section>

      <section className="overflow-hidden bg-ink py-20 text-paper md:py-28">
        <div className="mx-auto max-w-[1600px] px-5 md:px-10">
          <Reveal className="mb-10 flex items-end justify-between">
            <div><p className="eyebrow mb-4 text-white/50">What brings you here?</p><h2 className="serif text-5xl tracking-[-.06em] md:text-7xl">A story, your way.</h2></div>
            <span className="eyebrow hidden text-white/50 sm:block">02 — Find your frame</span>
          </Reveal>
          <div className="grid border-t border-white/20 sm:grid-cols-2 lg:grid-cols-4">
            {[
              ["01", "People, just as they are", "Portraits", "photo-1534528741775-53994a69daeb"],
              ["02", "The day that feels like you", "Weddings", "photo-1519741497674-611481863552"],
              ["03", "A season worth remembering", "Couples & families", "photo-1511285560929-80b456fea0bc"],
              ["04", "The energy in the room", "Events & brands", "photo-1492684223066-81342ee5ff30"],
            ].map(([num, title, type, image]) => (
              <Link href="/work" key={num} className="group border-b border-white/20 py-5 sm:border-r sm:px-5 sm:first:pl-0 lg:py-7">
                <div className="relative mb-5 aspect-[1.3/1] overflow-hidden">
                  <Image src={photoUrl(image, 800)} alt="" fill sizes="(max-width: 640px) 100vw, 25vw" className="object-cover opacity-75 transition duration-700 group-hover:scale-105 group-hover:opacity-100" />
                  <span className="eyebrow absolute left-3 top-3 bg-ink/75 px-2 py-1 text-white">{num}</span>
                </div>
                <p className="eyebrow text-orange">{type}</p><div className="mt-2 flex items-center justify-between gap-2"><h3 className="serif text-2xl">{title}</h3><ArrowUpRight size={16} className="shrink-0 transition group-hover:-translate-y-1 group-hover:translate-x-1" /></div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto grid max-w-[1600px] gap-12 px-5 py-24 md:grid-cols-[1fr_.85fr] md:items-center md:px-10 md:py-36">
        <Reveal>
          <p className="eyebrow mb-5 flex items-center gap-3"><span className="h-px w-8 bg-orange" /> A note from the field</p>
          <h2 className="serif max-w-[720px] text-[clamp(2.8rem,6vw,6rem)] leading-[.98] tracking-[-.06em]">A little dirt on the lens. A lot of heart in the frame.</h2>
          <p className="mt-8 max-w-[390px] text-sm leading-7 text-ink/65">I don&apos;t believe in perfect. I believe in real, and the kind of image that makes you feel the air from that day all over again.</p>
        </Reveal>
        <Reveal delay={0.15}>
          <div className="image-reveal relative aspect-[1.1/1]">
            <Image src={photoUrl("photo-1470252649378-9c29740c9fa8", 1400)} alt="The last light falling across a quiet mountain landscape" fill sizes="(max-width: 768px) 100vw, 50vw" className="object-cover" />
            <div className="absolute bottom-4 left-4 z-[2] bg-paper px-4 py-3">
              <p className="eyebrow">On the road / Columbia Gorge</p><p className="serif mt-1 text-lg">The long way home</p>
            </div>
          </div>
        </Reveal>
      </section>

      <section className="relative overflow-hidden bg-[#d9d4c8] px-5 py-20 md:px-10 md:py-28">
        <div className="mx-auto max-w-[1100px] text-center">
          <span className="serif text-5xl text-orange">“</span>
          <Reveal><blockquote className="serif mx-auto max-w-[950px] text-[clamp(2rem,4.7vw,4.5rem)] leading-[1.12] tracking-[-.05em]">We didn&apos;t realize how much we&apos;d missed until we saw the photographs. It felt like being back there.</blockquote></Reveal>
          <p className="eyebrow mt-8">Maya & Julian <span className="px-2 text-orange">/</span> Orcas Island wedding</p>
          <div className="mt-8 flex justify-center gap-2"><span className="h-1 w-8 bg-orange" /><span className="h-1 w-2 bg-ink/25" /><span className="h-1 w-2 bg-ink/25" /></div>
        </div>
      </section>

      <section className="bg-orange px-5 py-16 text-white md:px-10 md:py-20">
        <div className="mx-auto flex max-w-[1600px] flex-col justify-between gap-8 md:flex-row md:items-end">
          <div><p className="eyebrow text-white/75">The next chapter starts here</p><h2 className="serif mt-4 text-6xl leading-[.9] tracking-[-.06em] md:text-8xl">Your story,<br /><em>in good light.</em></h2></div>
          <Link href="/book" className="focus-ring group inline-flex w-fit items-center gap-4 border-b border-white/65 pb-3 text-[10px] font-semibold uppercase tracking-[.16em]">Tell me what you&apos;re dreaming up <ArrowUpRight size={15} className="transition group-hover:translate-x-1 group-hover:-translate-y-1" /></Link>
        </div>
      </section>
    </>
  );
}
