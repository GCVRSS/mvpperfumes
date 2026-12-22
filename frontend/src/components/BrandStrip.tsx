"use client";

import { useEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

const ITEMS = ["Lattafa", "✦", "Afnan", "✦", "Armaf", "✦", "Oud", "✦", "Âmbar", "✦", "Baunilha", "✦", "Dubai", "✦"];

/** Faixa gigante que corre na direção da rolagem e inclina com a velocidade. */
export default function BrandStrip({ dark = false }: { dark?: boolean }) {
  const track = useRef<HTMLDivElement>(null);
  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);
    const el = track.current!;
    const loop = gsap.to(el, { xPercent: -50, duration: 40, ease: "none", repeat: -1 });
    const skew = gsap.quickTo(el, "skewX", { duration: 0.5, ease: "power3" });
    const st = ScrollTrigger.create({
      onUpdate: (self) => {
        const v = self.getVelocity();
        loop.timeScale(gsap.utils.clamp(-6, 6, 1 + v / 400) * (self.direction || 1));
        skew(gsap.utils.clamp(-12, 12, v / -300));
      },
    });
    return () => {
      loop.kill();
      st.kill();
    };
  }, []);
  return (
    <div className={`overflow-hidden py-8 md:py-12 ${dark ? "bg-ink text-white" : "border-y border-line"}`}>
      <div ref={track} className="flex w-max whitespace-nowrap will-change-transform">
        {[0, 1].map((k) => (
          <div key={k} className="flex items-center gap-10 pr-10 md:gap-16 md:pr-16" aria-hidden={k === 1}>
            {ITEMS.map((t, i) =>
              t === "✦" ? (
                <span key={i} className="text-3xl text-gold md:text-5xl">✦</span>
              ) : (
                <span key={i} className={`text-[13vw] leading-none md:text-[8vw] ${i % 4 === 2 ? "serif italic" : "display"}`}>
                  {t}
                </span>
              ),
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
