"use client";

import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import gsap from "gsap";
import { Flip } from "gsap/Flip";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { Search, SlidersHorizontal, X } from "lucide-react";
import ProductCard from "./ProductCard";
import { useProducts } from "@/lib/useProducts";
import { brl, type Product } from "@/lib/api";

const TABS = [
  { id: "todos", label: "Todos" },
  { id: "promo", label: "Promoções" },
  { id: "novos", label: "Lançamentos" },
  { id: "best", label: "Mais vendidos" },
] as const;
const GENDERS = [
  { id: "", label: "Todos" },
  { id: "masculino", label: "Masculino" },
  { id: "feminino", label: "Feminino" },
  { id: "unissex", label: "Unissex" },
];
const SORTS = [
  { id: "relevancia", label: "Relevância" },
  { id: "menor", label: "Menor preço" },
  { id: "maior", label: "Maior preço" },
  { id: "desconto", label: "Maior desconto" },
  { id: "avaliados", label: "Mais avaliados" },
];

export default function ProductGrid() {
  const { products, error } = useProducts();
  const [tab, setTab] = useState<(typeof TABS)[number]["id"]>("todos");
  const [gender, setGender] = useState("");
  const [family, setFamily] = useState("");
  const [brand, setBrand] = useState("");
  const [sort, setSort] = useState("relevancia");
  const [q, setQ] = useState("");
  const [max, setMax] = useState(500);
  const [panel, setPanel] = useState(false);
  const grid = useRef<HTMLDivElement>(null);
  const flipState = useRef<Flip.FlipState | null>(null);
  const head = useRef<HTMLDivElement>(null);

  // Outras seções (famílias olfativas, assistente) podem pedir um filtro.
  useEffect(() => {
    const on = (e: Event) => {
      const d = (e as CustomEvent<{ family?: string; tab?: "promo" }>).detail;
      capture();
      if (d.family !== undefined) setFamily(d.family);
      if (d.tab) setTab(d.tab);
    };
    window.addEventListener("essenza:filter", on);
    return () => window.removeEventListener("essenza:filter", on);
  }, []);

  const families = useMemo(() => [...new Set((products ?? []).map((p) => p.family))].sort(), [products]);
  const brands = useMemo(() => [...new Set((products ?? []).map((p) => p.brand))].sort(), [products]);

  const list = useMemo(() => {
    if (!products) return [];
    const term = q.trim().toLowerCase();
    let l: Product[] = products.filter((p) => {
      if (tab === "promo" && !p.on_sale) return false;
      if (tab === "novos" && !p.is_new) return false;
      if (tab === "best" && !p.is_bestseller) return false;
      if (gender && p.gender !== gender) return false;
      if (family && p.family !== family) return false;
      if (brand && p.brand !== brand) return false;
      if (p.price > max) return false;
      if (term) {
        const hay = `${p.name} ${p.brand} ${p.family} ${[...p.notes_top, ...p.notes_heart, ...p.notes_base].join(" ")}`.toLowerCase();
        if (!hay.includes(term)) return false;
      }
      return true;
    });
    l = [...l];
    if (sort === "menor") l.sort((a, b) => a.price - b.price);
    if (sort === "maior") l.sort((a, b) => b.price - a.price);
    if (sort === "desconto") l.sort((a, b) => b.discount - a.discount);
    if (sort === "avaliados") l.sort((a, b) => b.rating - a.rating || b.reviews - a.reviews);
    return l;
  }, [products, tab, gender, family, brand, sort, q, max]);

  function capture() {
    if (grid.current) flipState.current = Flip.getState(grid.current.querySelectorAll("[data-flip-id]"));
  }
  const change = <T,>(fn: (v: T) => void) => (v: T) => {
    capture();
    fn(v);
  };

  useLayoutEffect(() => {
    gsap.registerPlugin(Flip, ScrollTrigger);
    if (!flipState.current || !grid.current) return;
    Flip.from(flipState.current, {
      targets: grid.current.querySelectorAll("[data-flip-id]"),
      duration: 0.7,
      ease: "expo.out",
      stagger: 0.02,
      onEnter: (els) => gsap.fromTo(els, { opacity: 0, y: 40, scale: 0.94 }, { opacity: 1, y: 0, scale: 1, duration: 0.7, ease: "expo.out", stagger: 0.03 }),
      // Só recalcula as seções fixas depois que a grade assentou na altura nova.
      onComplete: () => {
        ScrollTrigger.sort();
        ScrollTrigger.refresh();
      },
    });
    flipState.current = null;
  }, [list]);

  // Entrada da seção
  useEffect(() => {
    if (!products || !head.current) return;
    gsap.registerPlugin(ScrollTrigger);
    const ctx = gsap.context(() => {
      gsap.from("[data-h]", { yPercent: 110, duration: 1.2, ease: "expo.out", stagger: 0.08, scrollTrigger: { trigger: head.current, start: "top 80%" } });
      ScrollTrigger.batch("[data-flip-id]", {
        start: "top 92%",
        once: true,
        onEnter: (els) => gsap.from(els, { y: 60, opacity: 0, duration: 1.1, ease: "expo.out", stagger: 0.07 }),
      });
    });
    // A grade mudou de altura: as seções fixas abaixo precisam saber onde começam.
    requestAnimationFrame(() => {
      ScrollTrigger.sort();
      ScrollTrigger.refresh();
    });
    return () => ctx.revert();
  }, [products]);

  const activeCount = [gender, family, brand, max < 500 ? "x" : ""].filter(Boolean).length;
  const reset = () => {
    capture();
    setGender("");
    setFamily("");
    setBrand("");
    setMax(500);
    setQ("");
    setTab("todos");
    setSort("relevancia");
  };

  return (
    <section id="produtos" className="relative z-10 mx-auto max-w-[1600px] px-5 pb-28 pt-24 md:px-10 md:pt-32">
      <div ref={head} className="mb-10 flex flex-col justify-between gap-8 md:mb-14 md:flex-row md:items-end">
        <div>
          <p className="eyebrow mb-5 text-muted">
            <span className="overflow-hidden inline-block"><span data-h className="inline-block">Vitrine · {products?.length ?? 0} perfumes</span></span>
          </p>
          <h2 className="text-[13vw] leading-[0.88] md:text-[6.2vw]">
            <span className="block overflow-hidden"><span data-h className="display block">Os mais</span></span>
            <span className="block overflow-hidden"><span data-h className="serif block italic">desejados.</span></span>
          </h2>
        </div>
        <div className="relative w-full md:w-[340px]">
          <Search size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-muted" />
          <input
            value={q}
            onChange={(e) => change(setQ)(e.target.value)}
            placeholder="Buscar por nome, marca ou nota…"
            className="field rounded-full pl-11"
            aria-label="Buscar perfumes"
          />
        </div>
      </div>

      {/* Barra de filtros */}
      <div className="sticky top-[var(--hdr,97px)] z-30 transition-[top] duration-500 -mx-5 mb-10 border-y border-line bg-white/85 px-5 py-3 backdrop-blur-xl md:-mx-10 md:px-10">
        <div className="flex items-center gap-3">
          <div className="no-scrollbar flex flex-1 gap-2 overflow-x-auto">
            {TABS.map((t) => (
              <button key={t.id} className="chip" data-active={tab === t.id} onClick={() => change(setTab)(t.id)}>
                {t.label}
              </button>
            ))}
            <span className="mx-1 hidden w-px self-stretch bg-line md:block" />
            {GENDERS.slice(1).map((g) => (
              <button key={g.id} className="chip hidden md:block" data-active={gender === g.id} onClick={() => change(setGender)(gender === g.id ? "" : g.id)}>
                {g.label}
              </button>
            ))}
          </div>
          <select
            value={sort}
            onChange={(e) => change(setSort)(e.target.value)}
            className="chip hidden cursor-pointer bg-white pr-8 md:block"
            aria-label="Ordenar"
          >
            {SORTS.map((s) => (
              <option key={s.id} value={s.id}>
                {s.label}
              </option>
            ))}
          </select>
          <button className="chip flex items-center gap-2" data-active={panel} onClick={() => setPanel((v) => !v)}>
            <SlidersHorizontal size={14} /> Filtros {activeCount > 0 && `(${activeCount})`}
          </button>
        </div>

        <div className={`grid transition-all duration-500 ${panel ? "mt-4 grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"}`}>
          <div className="overflow-hidden">
            <div className="grid gap-6 pb-2 md:grid-cols-4">
              <div className="md:hidden">
                <p className="eyebrow mb-3 text-muted">Ordenar</p>
                <select value={sort} onChange={(e) => change(setSort)(e.target.value)} className="field">
                  {SORTS.map((s) => (
                    <option key={s.id} value={s.id}>{s.label}</option>
                  ))}
                </select>
              </div>
              <div className="md:hidden">
                <p className="eyebrow mb-3 text-muted">Para quem</p>
                <div className="flex flex-wrap gap-2">
                  {GENDERS.map((g) => (
                    <button key={g.id} className="chip" data-active={gender === g.id} onClick={() => change(setGender)(g.id)}>{g.label}</button>
                  ))}
                </div>
              </div>
              <div>
                <p className="eyebrow mb-3 text-muted">Família olfativa</p>
                <div className="flex flex-wrap gap-2">
                  {families.map((f) => (
                    <button key={f} className="chip" data-active={family === f} onClick={() => change(setFamily)(family === f ? "" : f)}>{f}</button>
                  ))}
                </div>
              </div>
              <div>
                <p className="eyebrow mb-3 text-muted">Marca</p>
                <div className="flex flex-wrap gap-2">
                  {brands.map((b) => (
                    <button key={b} className="chip" data-active={brand === b} onClick={() => change(setBrand)(brand === b ? "" : b)}>{b}</button>
                  ))}
                </div>
              </div>
              <div>
                <p className="eyebrow mb-3 flex justify-between text-muted">
                  <span>Preço até</span> <span className="text-ink">{brl(max)}</span>
                </p>
                <input
                  type="range"
                  min={150}
                  max={500}
                  step={10}
                  value={max}
                  onChange={(e) => change(setMax)(Number(e.target.value))}
                  className="w-full accent-ink"
                  aria-label="Preço máximo"
                />
                <div className="mt-1 flex justify-between text-[11px] text-muted"><span>R$ 150</span><span>R$ 500</span></div>
              </div>
              <div className="flex items-end">
                <button onClick={reset} className="flex items-center gap-2 text-[13px] underline-offset-4 hover:underline">
                  <X size={14} /> Limpar filtros
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {error && (
        <div className="rounded-3xl border border-line p-10 text-center">
          <p className="text-lg font-medium">Não deu para carregar a vitrine.</p>
          <p className="mt-2 text-muted">{error}</p>
        </div>
      )}
      {!products && !error && (
        <div className="grid grid-cols-2 gap-x-4 gap-y-12 md:grid-cols-3 xl:grid-cols-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="aspect-[4/5] animate-pulse rounded-[22px] bg-mist" />
          ))}
        </div>
      )}

      <p className="mb-6 text-[13px] text-muted">
        {products && `${list.length} ${list.length === 1 ? "perfume encontrado" : "perfumes encontrados"}`}
      </p>
      <div ref={grid} className="relative grid min-h-[60vh] grid-cols-2 gap-x-4 gap-y-12 md:grid-cols-3 md:gap-x-6 xl:grid-cols-4">
        {list.map((p, i) => (
          <ProductCard key={p.slug} p={p} priority={i < 4} />
        ))}
      </div>
      {products && list.length === 0 && (
        <div className="rounded-3xl bg-mist p-12 text-center">
          <p className="serif text-3xl italic">Nada por aqui…</p>
          <p className="mt-2 text-muted">Nenhum perfume com esses filtros. Que tal pedir ajuda ao Assistente Virtual?</p>
          <button onClick={reset} className="btn mt-6">Limpar filtros</button>
        </div>
      )}
    </section>
  );
}
