"use client";

import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { ArrowDown, ArrowRight } from "lucide-react";
import { scrollToId, smooth } from "./SmoothScroll";

const WORD = "essenza".split("");

// Frascos que orbitam o principal. x/y em fração da largura/altura da tela.
const SATELLITES = [
  { src: "/hero/khamrah.png", x: -0.3, y: 0.1, s: 0.5, r: -12, d: 0.9 },
  { src: "/hero/yara.png", x: 0.29, y: -0.06, s: 0.52, r: 10, d: 1.2 },
  { src: "/hero/9pm.png", x: -0.17, y: -0.23, s: 0.34, r: -7, d: 0.6 },
  { src: "/hero/supremacy-gold.png", x: 0.18, y: 0.25, s: 0.36, r: 9, d: 0.7 },
  { src: "/hero/turathi-blue.png", x: 0.41, y: 0.24, s: 0.3, r: 15, d: 0.5 },
];

export default function Hero() {
  const root = useRef<HTMLElement>(null);
  const [loaded, setLoaded] = useState(false);

  // Preloader: contador de 0 a 100, depois a cortina sobe.
  useEffect(() => {
    const seen = sessionStorage.getItem("essenza:intro");
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const pre = document.getElementById("preloader");
    if (!pre) return;
    if (seen || reduce) {
      pre.style.display = "none";
      requestAnimationFrame(() => setLoaded(true));
      return;
    }
    smooth.stop();
    const counter = { v: 0 };
    const num = pre.querySelector<HTMLElement>("[data-count]");
    const tl = gsap.timeline({
      onComplete: () => {
        pre.style.display = "none";
        sessionStorage.setItem("essenza:intro", "1");
        smooth.start();
      },
    });
    tl.from(pre.querySelectorAll("[data-pl]"), { yPercent: 110, duration: 0.9, ease: "power4.out", stagger: 0.05 })
      .to(counter, {
        v: 100,
        duration: 1.6,
        ease: "power2.inOut",
        onUpdate: () => {
          if (num) num.textContent = String(Math.round(counter.v)).padStart(3, "0");
        },
      }, 0.2)
      .to(pre.querySelector("[data-bar]"), { scaleX: 1, duration: 1.6, ease: "power2.inOut" }, 0.2)
      .to(pre.querySelectorAll("[data-pl]"), { yPercent: -110, duration: 0.6, ease: "power3.in", stagger: 0.03 })
      .to(pre, { clipPath: "inset(0 0 100% 0)", duration: 1, ease: "expo.inOut" }, "-=0.2")
      .add(() => setLoaded(true), "-=0.75");
    return () => {
      tl.kill();
    };
  }, []);

  useEffect(() => {
    if (!loaded || !root.current) return;
    gsap.registerPlugin(ScrollTrigger);
    const el = root.current;
    const W = () => window.innerWidth;
    const H = () => window.innerHeight;
    const mobile = W() < 768;
    const spread = mobile ? 1.05 : 1;
    const size = mobile ? 0.55 : 1; // frascos satélites menores no celular

    const ctx = gsap.context(() => {
      const letters = gsap.utils.toArray<HTMLElement>("[data-letter]");
      const sats = gsap.utils.toArray<HTMLElement>("[data-sat]");
      const main = el.querySelector<HTMLElement>("[data-main]")!;
      gsap.set("[data-par]", { transformPerspective: 900 });

      // Entrada
      const intro = gsap.timeline({ defaults: { ease: "expo.out" } });
      intro
        .from(letters, { yPercent: 115, rotate: 6, duration: 1.5, stagger: 0.06 })
        .from(main, { y: 140, scale: 0.7, opacity: 0, duration: 1.6 }, 0.15)
        .fromTo(
          sats,
          { x: 0, y: 40, scale: 0.1, opacity: 0, rotate: 0 },
          {
            x: (i) => SATELLITES[i].x * W() * spread,
            y: (i) => SATELLITES[i].y * H(),
            scale: (i) => SATELLITES[i].s * size,
            rotate: (i) => SATELLITES[i].r,
            opacity: 1,
            duration: 1.8,
            stagger: 0.07,
          },
          0.35,
        )
        .from("[data-fade]", { y: 24, opacity: 0, duration: 1.2, stagger: 0.08 }, 0.6);

      // Flutuação contínua
      sats.forEach((s, i) => {
        gsap.to(s.querySelector("img"), {
          y: i % 2 ? 14 : -14,
          rotate: i % 2 ? 2 : -2,
          duration: 2.8 + i * 0.4,
          ease: "sine.inOut",
          yoyo: true,
          repeat: -1,
        });
      });
      gsap.to(main.querySelector("img"), { y: -12, duration: 3.2, ease: "sine.inOut", yoyo: true, repeat: -1 });

      // Mouse: parallax em profundidade
      const movers = [main, ...sats].map((node, i) => ({
        x: gsap.quickTo(node.querySelector("[data-par]"), "x", { duration: 1.2, ease: "power3" }),
        y: gsap.quickTo(node.querySelector("[data-par]"), "y", { duration: 1.2, ease: "power3" }),
        r: gsap.quickTo(node.querySelector("[data-par]"), "rotationY", { duration: 1.2, ease: "power3" }),
        depth: i === 0 ? 18 : 40 * SATELLITES[i - 1].d,
      }));
      const wordPar = { x: gsap.quickTo("[data-word]", "x", { duration: 1.6, ease: "power3" }) };
      const onMove = (e: PointerEvent) => {
        const nx = e.clientX / W() - 0.5;
        const ny = e.clientY / H() - 0.5;
        movers.forEach((m) => {
          m.x(nx * m.depth);
          m.y(ny * m.depth);
          m.r(nx * 14);
        });
        wordPar.x(nx * -30);
      };
      window.addEventListener("pointermove", onMove);

      // Rolagem: o palco fica fixo e a cena se transforma.
      const tl = gsap.timeline({
        defaults: { ease: "none" },
        scrollTrigger: { trigger: el, start: "top top", end: "+=260%", scrub: 1, pin: true, anticipatePin: 1 },
      });
      const mid = (WORD.length - 1) / 2;
      // Os tweens do início usam fromTo com o estado final da entrada, para a rolagem não guardar
      // as posições do meio da animação de entrada (senão, ao voltar ao topo, os frascos somem).
      const still = { immediateRender: false };
      tl.fromTo(
        letters,
        { x: 0, y: 0, rotate: 0, opacity: 1 },
        {
          ...still,
          x: (i) => (i - mid) * W() * 0.11,
          y: (i) => -H() * (0.15 + Math.abs(i - mid) * 0.06),
          rotate: (i) => (i - mid) * 9,
          opacity: 0,
          duration: 0.4,
        },
        0,
      )
        .fromTo("[data-fade]", { opacity: 1, y: 0 }, { ...still, opacity: 0, y: -30, duration: 0.15 }, 0)
        .fromTo(
          sats,
          {
            x: (i) => SATELLITES[i].x * W() * spread,
            y: (i) => SATELLITES[i].y * H(),
            scale: (i) => SATELLITES[i].s * size,
            rotate: (i) => SATELLITES[i].r,
            opacity: 1,
          },
          {
            ...still,
            x: (i) => SATELLITES[i].x * W() * spread * 1.9,
            y: (i) => SATELLITES[i].y * H() * 1.6 - H() * 0.12,
            scale: (i) => SATELLITES[i].s * size * 1.25,
            rotate: (i) => SATELLITES[i].r * 2.4,
            duration: 0.45,
          },
          0,
        )
        .fromTo(main, { scale: 1, y: 0, x: 0, rotate: 0, opacity: 1 }, { ...still, scale: mobile ? 1.05 : 1.18, y: -H() * 0.02, duration: 0.35 }, 0)
        .fromTo(
          "[data-reveal]",
          { clipPath: "circle(0% at 50% 52%)" },
          { clipPath: "circle(75% at 50% 52%)", duration: 0.45, ease: "power2.in" },
          0.22,
        )
        .fromTo("[data-reveal-img]", { scale: 1.35 }, { scale: 1, duration: 0.7 }, 0.22)
        .to(sats, { opacity: 0, duration: 0.2 }, 0.42)
        .to(main, { x: mobile ? W() * 0.18 : W() * 0.2, y: mobile ? H() * 0.27 : 0, scale: mobile ? 0.55 : 1, rotate: 6, duration: 0.4 }, 0.5)
        .fromTo("[data-glow]", { opacity: 0, scale: 0.6 }, { opacity: 1, scale: 1, duration: 0.4 }, 0.5)
        .from("[data-line]", { yPercent: 110, duration: 0.3, stagger: 0.05, ease: "power3.out" }, 0.55)
        .from("[data-copy]", { opacity: 0, y: 30, duration: 0.25, stagger: 0.05 }, 0.7)
        .to("[data-progress]", { scaleY: 1, duration: 1 }, 0);

      // O pin do hero nasce depois das outras seções: reordena e recalcula tudo.
      ScrollTrigger.sort();
      ScrollTrigger.refresh();

      return () => window.removeEventListener("pointermove", onMove);
    }, el);

    return () => ctx.revert();
  }, [loaded]);

  return (
    <>
      <div
        id="preloader"
        className="fixed inset-0 z-[100] flex flex-col justify-between bg-ink p-6 text-white md:p-10"
        style={{ clipPath: "inset(0 0 0 0)" }}
      >
        <div className="flex justify-between overflow-hidden text-[11px] uppercase tracking-[0.25em]">
          <span data-pl className="inline-block">Essenza Perfumes LTDA</span>
          <span data-pl className="inline-block">Dubai — São Paulo</span>
        </div>
        <div className="overflow-hidden">
          <div data-pl className="display text-[22vw] md:text-[16vw]">
            <span data-count>000</span>
          </div>
        </div>
        <div>
          <div className="mb-4 flex justify-between overflow-hidden text-[11px] uppercase tracking-[0.25em]">
            <span data-pl className="inline-block">Preparando as fragrâncias</span>
            <span data-pl className="serif inline-block text-base normal-case italic tracking-normal">do Oriente para você</span>
          </div>
          <div data-bar className="h-px origin-left scale-x-0 bg-white" />
        </div>
      </div>

      <section ref={root} className="relative h-[100svh] w-full overflow-hidden bg-white" aria-label="Destaque">
        {/* Palavra gigante */}
        <div className="absolute inset-0 flex items-center justify-center pt-10">
          <h1 data-word className="display flex select-none text-[26vw] text-ink md:text-[23vw]" aria-label="Essenza">
            {WORD.map((l, i) => (
              <span key={i} className="inline-block overflow-hidden pb-[0.06em]">
                <span data-letter className="inline-block will-change-transform">
                  {l}
                </span>
              </span>
            ))}
          </h1>
        </div>

        {/* Cena escura revelada pela máscara circular */}
        <div data-reveal className="absolute inset-0 z-10 overflow-hidden bg-ink" style={{ clipPath: "circle(0% at 50% 52%)" }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            data-reveal-img
            src="/products/badee-al-oud-amethyst-fusion-1.png"
            alt=""
            className="absolute inset-0 h-full w-full object-cover opacity-55"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-black via-black/70 to-black/10" />
          <div className="grain absolute inset-0" />
          <div className="relative z-10 flex h-full flex-col justify-center px-6 text-white md:px-16">
            <p data-copy className="eyebrow mb-6 text-white/60">Coleção Oriente · 2027</p>
            <h2 className="text-[13vw] leading-[0.9] md:text-[7.4vw]">
              <span className="block overflow-hidden">
                <span data-line className="display block">Do Oriente,</span>
              </span>
              <span className="block overflow-hidden">
                <span data-line className="serif block italic text-[#d9bf94]">para a sua pele.</span>
              </span>
            </h2>
            <p data-copy className="mt-8 max-w-md text-[15px] leading-relaxed text-white/70">
              Oud, âmbar, baunilha e especiarias. Perfumes árabes originais, escolhidos a dedo em Dubai e entregues na sua casa.
            </p>
            <div data-copy className="mt-10 flex flex-wrap gap-3">
              <button onClick={() => scrollToId("produtos")} className="btn bg-white text-ink">
                Explorar perfumes <ArrowRight size={16} />
              </button>
            </div>
          </div>
        </div>

        {/* Frascos */}
        <div className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center pt-10">
          <div data-glow className="absolute h-[80vh] w-[80vh] rounded-full bg-[radial-gradient(circle,rgba(217,191,148,0.55),rgba(120,80,160,0.25)_40%,transparent_68%)] opacity-0 md:translate-x-[20vw]" />
          {SATELLITES.map((s) => (
            <div key={s.src} data-sat className="absolute" style={{ zIndex: Math.round(s.d * 10) }}>
              <div data-par>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={s.src} alt="" className="h-[58vh] w-auto max-w-none drop-shadow-[0_30px_40px_rgba(0,0,0,0.18)]" />
              </div>
            </div>
          ))}
          <div data-main className="relative z-30">
            <div data-par>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/hero/cdn-intense.png"
                alt="Frasco do perfume Club de Nuit Intense Man"
                className="h-[36vh] w-auto max-w-none drop-shadow-[0_50px_60px_rgba(0,0,0,0.35)] md:h-[56vh]"
              />
            </div>
          </div>
        </div>

        {/* Interface */}
        <div className="pointer-events-none absolute inset-x-0 top-[120px] z-30 flex justify-between px-5 md:px-10">
          <p data-fade className="eyebrow max-w-[180px] leading-relaxed">Perfumaria árabe &amp; importada</p>
          <p data-fade className="eyebrow hidden text-right leading-relaxed md:block">
            24 fragrâncias
            <br />3 casas de Dubai
          </p>
        </div>
        <div className="absolute inset-x-0 bottom-0 z-30 flex items-end justify-between px-5 pb-8 md:px-10">
          <p data-fade className="max-w-[300px] text-[13px] leading-relaxed text-muted">
            <span className="serif text-lg italic text-ink">Lattafa, Afnan, Armaf.</span>
            <br />
            Os perfumes que viralizaram, originais, com entrega para todo o Brasil.
          </p>
          <button
            data-fade
            onClick={() => scrollToId("produtos")}
            className="group flex items-center gap-3 text-[12px] uppercase tracking-[0.2em]"
          >
            <span className="hidden md:inline">Role para descobrir</span>
            <span className="relative grid h-12 w-12 place-items-center overflow-hidden rounded-full border border-ink/20">
              <span data-progress className="absolute inset-0 origin-top scale-y-0 bg-ink" />
              <ArrowDown size={16} className="relative mix-blend-difference text-white" />
            </span>
          </button>
        </div>
      </section>
    </>
  );
}
