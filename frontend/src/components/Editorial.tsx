"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { ArrowRight } from "lucide-react";

/** Bloco editorial: imagem que se expande e texto que se escreve com a rolagem. */
export default function Editorial() {
  const el = useRef<HTMLElement>(null);
  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);
    const ctx = gsap.context(() => {
      gsap.fromTo(
        "[data-ed-frame]",
        { clipPath: "inset(18% 22% 18% 22% round 32px)" },
        { clipPath: "inset(0% 0% 0% 0% round 0px)", ease: "none", scrollTrigger: { trigger: el.current, start: "top 70%", end: "top top", scrub: 1 } },
      );
      gsap.fromTo("[data-ed-img]", { scale: 1.3 }, { scale: 1, ease: "none", scrollTrigger: { trigger: el.current, start: "top bottom", end: "bottom top", scrub: true } });
      const words = gsap.utils.toArray<HTMLElement>("[data-word-fill]");
      gsap.fromTo(words, { opacity: 0.15 }, { opacity: 1, stagger: 0.1, ease: "none", scrollTrigger: { trigger: "[data-ed-text]", start: "top 80%", end: "bottom 45%", scrub: true } });
    }, el);
    return () => ctx.revert();
  }, []);

  const text =
    "Cada frasco que chega na Essenza passou pelas nossas mãos em Dubai. Originais, lacrados, com nota fiscal e a mesma fixação que fez esses perfumes viralizarem no mundo inteiro.";

  return (
    <section ref={el} className="relative">
      <div data-ed-frame className="relative h-[100svh] overflow-hidden">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img data-ed-img src="/products/armaf-odyssey-mandarin-sky-elixir-limite-1.png" alt="" className="absolute inset-0 h-full w-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/10 to-black/20" />
        <div className="absolute inset-x-0 bottom-0 flex flex-col justify-between gap-6 p-6 text-white md:flex-row md:items-end md:p-12">
          <div>
            <p className="eyebrow mb-4 text-white/70">Edição limitada</p>
            <p className="display text-[12vw] md:text-[6vw]">Mandarin Sky</p>
            <p className="serif text-3xl italic md:text-5xl">Elixir, by Armaf</p>
          </div>
          <Link href="/produto/odyssey-mandarin-sky-elixir" className="btn bg-white text-ink">
            Conhecer <ArrowRight size={16} />
          </Link>
        </div>
      </div>
      <div className="mx-auto max-w-[1200px] px-5 py-28 md:py-40">
        <p className="eyebrow mb-8 text-muted">Nosso compromisso</p>
        <p data-ed-text className="text-[8vw] font-medium leading-[1.05] tracking-[-0.04em] md:text-[3.6vw]">
          {text.split(" ").map((w, i) => (
            <span key={i} data-word-fill className={`inline-block pr-[0.25em] ${w === "Dubai." || w === "originais," || w === "Originais," ? "serif italic font-normal" : ""}`}>
              {w}
            </span>
          ))}
        </p>
      </div>
    </section>
  );
}
