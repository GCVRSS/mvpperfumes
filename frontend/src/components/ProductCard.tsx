"use client";

import Link from "next/link";
import Image from "next/image";
import { Heart, Plus, Star } from "lucide-react";
import { brl, imgClass, pix, type Product } from "@/lib/api";
import { useStore } from "@/lib/store";

export function Badges({ p }: { p: Product }) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {p.on_sale && <span className="rounded-full bg-ink px-2.5 py-1 text-[10px] font-semibold text-white">-{p.discount}%</span>}
      {p.is_new && <span className="rounded-full bg-white px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider">Novo</span>}
      {p.is_bestseller && (
        <span className="rounded-full bg-[#efe6d6] px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-[#7a5a2a]">
          Mais vendido
        </span>
      )}
    </div>
  );
}

export default function ProductCard({ p, priority = false }: { p: Product; priority?: boolean }) {
  const { add, favorites, toggleFavorite, notify } = useStore();
  const fav = favorites.includes(p.slug);
  const second = p.images[1] ?? p.images[0];

  return (
    <article data-flip-id={p.slug} className="group relative">
      <div className="relative">
      <Link href={`/produto/${p.slug}`} className="block">
        <div className="relative aspect-[4/5] overflow-hidden rounded-[22px] bg-mist">
          <Image
            src={p.images[0]}
            alt={`${p.brand} ${p.name}`}
            fill
            priority={priority}
            sizes="(min-width: 1280px) 25vw, (min-width: 768px) 33vw, 50vw"
            className={`${imgClass(p.images[0])} transition-all duration-[900ms] ease-[cubic-bezier(.2,.8,.2,1)] group-hover:scale-[1.06] ${second !== p.images[0] ? "group-hover:opacity-0" : ""}`}
          />
          <Image
            src={second}
            alt=""
            fill
            sizes="(min-width: 1280px) 25vw, (min-width: 768px) 33vw, 50vw"
            className={`${imgClass(second)} scale-[1.1] opacity-0 transition-all duration-[900ms] ease-[cubic-bezier(.2,.8,.2,1)] group-hover:scale-100 group-hover:opacity-100`}
          />
          <div className="absolute left-3 top-3">
            <Badges p={p} />
          </div>
        </div>
      </Link>
      <button
        aria-label={fav ? "Remover dos favoritos" : "Adicionar aos favoritos"}
        type="button"
        onClick={async () => notify((await toggleFavorite(p.slug)) ? "Adicionado aos favoritos" : "Removido dos favoritos")}
        className="absolute right-3 top-3 grid h-9 w-9 place-items-center rounded-full bg-white/80 backdrop-blur transition hover:scale-110"
      >
        <Heart size={16} className={fav ? "fill-ink" : ""} />
      </button>
      <button
        onClick={() => add(p)}
        aria-label={`Adicionar ${p.name} à sacola`}
        className="absolute bottom-3 right-3 flex h-11 items-center gap-2 overflow-hidden rounded-full bg-ink px-3.5 sm:px-4 text-[13px] font-medium text-white opacity-100 shadow-xl transition-all duration-500 md:translate-y-3 md:opacity-0 md:group-hover:translate-y-0 md:group-hover:opacity-100"
      >
        <Plus size={16} /> <span className="hidden sm:inline">Adicionar</span>
      </button>
      </div>
      <div className="mt-4 flex items-start justify-between gap-3 px-1">
        <div className="min-w-0">
          <p className="eyebrow text-muted">{p.brand}</p>
          <h3 className="mt-1 truncate text-[16px] font-medium tracking-tight">{p.name}</h3>
          <p className="mt-0.5 text-[12px] text-muted">
            {p.family} · {p.volume_ml} ml
          </p>
        </div>
        <span className="mt-0.5 flex shrink-0 items-center gap-1 text-[12px]">
          <Star size={12} className="fill-ink" /> {p.rating.toFixed(1)}
        </span>
      </div>
      <div className="mt-2 flex items-baseline gap-2 px-1">
        <span className="text-[17px] font-semibold tracking-tight">{brl(p.price)}</span>
        {p.old_price && <span className="text-[13px] text-muted line-through">{brl(p.old_price)}</span>}
      </div>
      <p className="px-1 text-[12px] text-muted">
        {brl(pix(p.price))} no Pix · ou 10x de {brl(p.price / 10)}
      </p>
    </article>
  );
}
