"use client";

import { useEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { ArrowUpRight } from "lucide-react";
import { scrollToId } from "./SmoothScroll";

const FAMILIES = [
  { name: "Gourmand", tag: "Doces & viciantes", notes: "Baunilha · Praliné · Café · Caramelo", img: "/products/eclaire-pistache-1.png", bg: "#efe7d8" },
  { name: "Oriental", tag: "Quentes & marcantes", notes: "Oud · Âmbar · Incenso · Especiarias", img: "/products/badee-al-oud-amethyst-fusion-0.png", bg: "#1b1320", dark: true },
  { name: "Amadeirado", tag: "Elegância sóbria", notes: "Cedro · Bétula · Patchouli · Musgo", img: "/products/club-de-nuit-intense-man-edp-200ml-1.jpg", bg: "#e9e9e6" },
  { name: "Fresco", tag: "Leves & solares", notes: "Bergamota · Toranja · Lavanda · Cedro", img: "/products/turathi-blue-homme-1.png", bg: "#e3eaf0" },
  { name: "Floral", tag: "Românticos", notes: "Rosa · Jasmim · Flor de laranjeira", img: "/products/armaf-club-de-nuit-maleka-eau-de-parfum--1.png", bg: "#efe2ea" },
  { name: "Frutado", tag: "Vibrantes", notes: "Abacaxi · Cassis · Manga · Pera", img: "/products/armaf-odyssey-mandarin-sky-elixir-limite-1.png", bg: "#f3e4d3" },
];

/** Rolagem horizontal fixa: a página desce, as famílias deslizam para o lado. */
export default function Families() {
  const wrap = useRef<HTMLElement>(null);
  const rail = useRef<HTMLDivElement>(null);

  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);
    const mm = gsap.matchMedia();
    mm.add("(min-width: 768px)", () => {
      const r = rail.current!;
      const dist = () => r.scrollWidth - window.innerWidth + 80;
      const tween = gsap.to(r, {
        x: () => -dist(),
        ease: "none",
        scrollTrigger: { trigger: wrap.current, start: "top top", end: () => `+=${dist()}`, scrub: 1, pin: true, invalidateOnRefresh: true },
      });
      gsap.utils.toArray<HTMLElement>("[data-fam-img]").forEach((img) => {
        gsap.fromTo(img, { xPercent: -12 }, { xPercent: 12, ease: "none", scrollTrigger: { trigger: img, containerAnimation: tween, start: "left right", end: "right left", scrub: true } });
      });
    });
    return () => mm.revert();
  }, []);

  const pick = (family: string) => {
    window.dispatchEvent(new CustomEvent("essenza:filter", { detail: { family } }));
    scrollToId("produtos");
  };

  return (
    <section id="familias" ref={wrap} className="relative overflow-hidden bg-white py-20 md:flex md:h-screen md:items-center md:py-0">
      <div ref={rail} className="flex flex-col gap-6 px-5 md:flex-row md:items-center md:gap-8 md:px-10">
        <div className="shrink-0 md:w-[34vw] md:pr-10">
          <p className="eyebrow mb-6 text-muted">Guia olfativo</p>
          <h2 className="text-[12vw] leading-[0.9] md:text-[5.6vw]">
            <span className="display block">Encontre</span>
            <span className="display block">a sua</span>
            <span className="serif block italic">assinatura.</span>
          </h2>
          <p className="mt-8 max-w-sm text-[15px] leading-relaxed text-muted">
            Cada perfume pertence a uma família. Escolha a que combina com você e a vitrine se ajusta na hora.
          </p>
        </div>
        {FAMILIES.map((f, i) => (
          <button
            key={f.name}
            onClick={() => pick(f.name)}
           
            className={`group relative h-[62vh] shrink-0 overflow-hidden rounded-[28px] text-left md:h-[72vh] md:w-[34vw] ${f.dark ? "text-white" : ""}`}
            style={{ background: f.bg }}
          >
            <div className="absolute inset-0 overflow-hidden">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                data-fam-img
                src={f.img}
                alt=""
                className={`h-full w-[125%] max-w-none -translate-x-[10%] object-cover transition-transform duration-[1.2s] group-hover:scale-105 ${f.dark ? "opacity-80" : "mix-blend-multiply"}`}
              />
            </div>
            <div className={`absolute inset-0 ${f.dark ? "bg-gradient-to-t from-black/80 via-black/10" : "bg-gradient-to-t from-white/90 via-white/10"} to-transparent`} />
            <div className="absolute inset-x-0 top-0 flex justify-between p-6">
              <span className="eyebrow">0{i + 1}</span>
              <span className={`grid h-11 w-11 place-items-center rounded-full transition-transform duration-500 group-hover:rotate-45 ${f.dark ? "bg-white text-ink" : "bg-ink text-white"}`}>
                <ArrowUpRight size={18} />
              </span>
            </div>
            <div className="absolute inset-x-0 bottom-0 p-6 md:p-8">
              <p className="eyebrow mb-3 opacity-70">{f.tag}</p>
              <p className="display text-[14vw] md:text-[4.4vw]">{f.name}</p>
              <p className="mt-3 text-[13px] opacity-70">{f.notes}</p>
            </div>
          </button>
        ))}
      </div>
    </section>
  );
}
