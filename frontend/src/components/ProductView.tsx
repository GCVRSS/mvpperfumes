"use client";

import Image from "next/image";
import Link from "next/link";
import { use, useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ArrowLeft, Heart, Minus, Plus, ShieldCheck, Star, Truck } from "lucide-react";
import { api, brl, imgClass, pix, type Product } from "@/lib/api";
import { useStore } from "@/lib/store";
import ProductCard, { Badges } from "./ProductCard";

const OCC: Record<string, string> = { noite: "Noite", dia: "Dia a dia", encontro: "Encontros", trabalho: "Trabalho", inverno: "Inverno" };

export default function ProductView({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = use(params);
  const [data, setData] = useState<Product | null>(null);
  const p = data?.slug === slug ? data : null;
  const [err, setErr] = useState<string | null>(null);
  const [img, setImg] = useState(0);
  const [qty, setQty] = useState(1);
  const { add, favorites, toggleFavorite, notify } = useStore();
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    window.scrollTo(0, 0);
    api<Product>(`/products/${slug}/`)
      .then((r) => {
        setImg(0);
        setData(r);
      })
      .catch((e: Error) => setErr(e.message));
  }, [slug]);

  useEffect(() => {
    if (!p || !root.current) return;
    const ctx = gsap.context(() => {
      gsap.from("[data-in]", { y: 40, opacity: 0, duration: 1.1, ease: "expo.out", stagger: 0.06 });
      gsap.from("[data-img]", { scale: 1.15, opacity: 0, duration: 1.6, ease: "expo.out" });
    }, root);
    return () => ctx.revert();
  }, [p]);

  if (err) return <div className="grid min-h-screen place-items-center p-10 text-center"><p>{err}</p></div>;
  if (!p) return <div className="min-h-screen animate-pulse bg-mist" />;

  const fav = favorites.includes(p.slug);
  const pyramid = [
    { k: "Saída", d: "Os primeiros minutos", v: p.notes_top },
    { k: "Corpo", d: "O coração, por horas", v: p.notes_heart },
    { k: "Fundo", d: "O rastro que fica", v: p.notes_base },
  ];

  return (
    <div ref={root} className="pt-[104px]">
      <div className="mx-auto grid max-w-[1600px] gap-10 px-5 md:grid-cols-12 md:px-10">
        <div className="md:col-span-7">
          <Link href="/#produtos" className="mb-6 inline-flex items-center gap-2 text-[13px] text-muted hover:text-ink">
            <ArrowLeft size={14} /> Voltar para a vitrine
          </Link>
          <div className="relative aspect-square overflow-hidden rounded-[32px] bg-mist md:sticky md:top-28">
            <div data-img className="absolute inset-0">
              <Image key={img} src={p.images[img]} alt={`${p.brand} ${p.name}`} fill priority sizes="(min-width:768px) 58vw, 100vw" className={imgClass(p.images[img], "p-12 md:p-20")} />
            </div>
            <div className="absolute left-5 top-5"><Badges p={p} /></div>
            <div className="absolute bottom-5 left-1/2 flex -translate-x-1/2 gap-2">
              {p.images.map((src, i) => (
                <button key={src} onClick={() => setImg(i)} className={`relative h-16 w-16 overflow-hidden rounded-2xl bg-white ring-2 transition ${img === i ? "ring-ink" : "ring-transparent"}`} aria-label={`Imagem ${i + 1}`}>
                  <Image src={src} alt="" fill sizes="64px" className="object-contain p-1" />
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="md:col-span-5 md:pt-12">
          <p data-in className="eyebrow text-muted">{p.brand} · {p.concentration}</p>
          <h1 data-in className="display mt-4 text-[14vw] md:text-[5vw]">{p.name}</h1>
          <p data-in className="serif mt-3 text-2xl italic text-muted md:text-3xl">{p.tagline}</p>
          <div data-in className="mt-5 flex items-center gap-2 text-[13px]">
            <span className="flex">{Array.from({ length: 5 }).map((_, i) => <Star key={i} size={14} className={i < Math.round(p.rating) ? "fill-ink" : "text-line"} />)}</span>
            <span>{p.rating.toFixed(1)}</span>
            <span className="text-muted">· {p.reviews.toLocaleString("pt-BR")} avaliações</span>
          </div>

          <div data-in className="mt-8 rounded-3xl bg-mist p-6">
            <div className="flex items-baseline gap-3">
              <span className="text-4xl font-semibold tracking-tight">{brl(p.price)}</span>
              {p.old_price && <span className="text-muted line-through">{brl(p.old_price)}</span>}
            </div>
            <p className="mt-1 text-[14px]"><strong>{brl(pix(p.price))}</strong> no Pix <span className="text-muted">· ou 10x de {brl(p.price / 10)} sem juros</span></p>
            <p className="mt-1 text-[13px] text-muted">{p.volume_ml} ml · {p.stock > 10 ? "Em estoque" : `Últimas ${p.stock} unidades`}</p>

            <div className="mt-6 flex gap-3">
              <div className="flex items-center rounded-full border border-line bg-white">
                <button onClick={() => setQty((q) => Math.max(1, q - 1))} className="grid h-[52px] w-11 place-items-center" aria-label="Diminuir"><Minus size={16} /></button>
                <span className="w-6 text-center">{qty}</span>
                <button onClick={() => setQty((q) => Math.min(p.stock, q + 1))} className="grid h-[52px] w-11 place-items-center" aria-label="Aumentar"><Plus size={16} /></button>
              </div>
              <button onClick={() => add(p, qty)} className="btn flex-1">Adicionar à sacola</button>
              <button
                onClick={async () => notify((await toggleFavorite(p.slug)) ? "Adicionado aos favoritos" : "Removido dos favoritos")}
                className="grid h-[52px] w-[52px] shrink-0 place-items-center rounded-full border border-line bg-white"
                aria-label="Favoritar"
              >
                <Heart size={18} className={fav ? "fill-ink" : ""} />
              </button>
            </div>
          </div>

          <div data-in className="mt-6 grid grid-cols-2 gap-3 text-[13px]">
            <div className="flex items-center gap-3 rounded-2xl border border-line p-4"><Truck size={18} strokeWidth={1.5} /> Frete grátis acima de R$ 299</div>
            <div className="flex items-center gap-3 rounded-2xl border border-line p-4"><ShieldCheck size={18} strokeWidth={1.5} /> Original com nota fiscal</div>
          </div>

          <p data-in className="mt-10 text-[16px] leading-relaxed">{p.description}</p>

          <div data-in className="mt-10">
            <p className="eyebrow mb-4 text-muted">Pirâmide olfativa</p>
            <div className="divide-y divide-line border-y border-line">
              {pyramid.map((n) => (
                <div key={n.k} className="grid grid-cols-[110px_1fr] gap-4 py-5">
                  <div>
                    <p className="font-medium">{n.k}</p>
                    <p className="text-[12px] text-muted">{n.d}</p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {n.v.map((x) => <span key={x} className="rounded-full bg-mist px-3 py-1.5 text-[13px]">{x}</span>)}
                  </div>
                </div>
              ))}
            </div>
          </div>
          <div data-in className="mt-8 flex flex-wrap gap-2">
            <span className="eyebrow mr-2 self-center text-muted">Ideal para</span>
            {p.occasions.map((o) => <span key={o} className="chip flex items-center">{OCC[o] ?? o}</span>)}
          </div>
        </div>
      </div>

      {p.related && p.related.length > 0 && (
        <section className="mx-auto max-w-[1600px] px-5 py-28 md:px-10">
          <h2 className="mb-10 text-5xl md:text-6xl"><span className="display">Você também </span><span className="serif italic">vai amar</span></h2>
          <div className="grid grid-cols-2 gap-x-4 gap-y-12 md:grid-cols-4 md:gap-x-6">
            {p.related.map((r) => <ProductCard key={r.slug} p={r} />)}
          </div>
        </section>
      )}
    </div>
  );
}
