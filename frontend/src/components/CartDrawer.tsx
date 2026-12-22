"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect } from "react";
import { Minus, Plus, ShoppingBag, Trash2, X } from "lucide-react";
import { brl, pix } from "@/lib/api";
import { useStore } from "@/lib/store";
import { smooth } from "./SmoothScroll";

const FREE = 299;

export default function CartDrawer() {
  const { cart, cartOpen, setCartOpen, setQty, remove, subtotal } = useStore();

  useEffect(() => {
    if (cartOpen) smooth.stop();
    else smooth.start();
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setCartOpen(false);
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, [cartOpen, setCartOpen]);

  const missing = Math.max(0, FREE - subtotal);

  return (
    <div className={`fixed inset-0 z-[70] ${cartOpen ? "" : "pointer-events-none"}`} aria-hidden={!cartOpen}>
      <div
        onClick={() => setCartOpen(false)}
        className={`absolute inset-0 bg-black/40 backdrop-blur-sm transition-opacity duration-500 ${cartOpen ? "opacity-100" : "opacity-0"}`}
      />
      <aside
        role="dialog"
        aria-label="Sacola"
        className={`absolute right-0 top-0 flex h-full w-full max-w-[460px] flex-col bg-white transition-transform duration-700 ease-[cubic-bezier(.7,0,.2,1)] ${
          cartOpen ? "translate-x-0" : "translate-x-full"
        }`}
      >
        <div className="flex items-center justify-between border-b border-line p-6">
          <p className="text-xl font-medium tracking-tight">
            Sacola <span className="text-muted">({cart.length})</span>
          </p>
          <button onClick={() => setCartOpen(false)} className="grid h-10 w-10 place-items-center rounded-full hover:bg-mist" aria-label="Fechar">
            <X size={18} />
          </button>
        </div>

        {cart.length > 0 && (
          <div className="border-b border-line px-6 py-4">
            <p className="text-[13px]">
              {missing > 0 ? (
                <>Faltam <strong>{brl(missing)}</strong> para o frete grátis</>
              ) : (
                <>Você ganhou <strong>frete grátis</strong> ✦</>
              )}
            </p>
            <div className="mt-2 h-1 overflow-hidden rounded-full bg-mist">
              <div className="h-full rounded-full bg-ink transition-all duration-700" style={{ width: `${Math.min(100, (subtotal / FREE) * 100)}%` }} />
            </div>
          </div>
        )}

        <div className="flex-1 overflow-y-auto p-6" data-lenis-prevent>
          {cart.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center text-center">
              <ShoppingBag size={40} strokeWidth={1.2} />
              <p className="serif mt-6 text-3xl italic">Sua sacola está vazia</p>
              <p className="mt-2 text-muted">Que tal começar pelos mais vendidos?</p>
              <button onClick={() => setCartOpen(false)} className="btn mt-8">Ver perfumes</button>
            </div>
          ) : (
            <ul className="space-y-6">
              {cart.map(({ product: p, quantity }) => (
                <li key={p.slug} className="flex gap-4">
                  <Link href={`/produto/${p.slug}`} onClick={() => setCartOpen(false)} className="relative h-28 w-24 shrink-0 overflow-hidden rounded-2xl bg-mist">
                    <Image src={p.images[0]} alt={p.name} fill sizes="96px" className="object-contain p-2" />
                  </Link>
                  <div className="flex flex-1 flex-col">
                    <div className="flex justify-between gap-2">
                      <div>
                        <p className="eyebrow text-muted">{p.brand}</p>
                        <p className="font-medium">{p.name}</p>
                        <p className="text-[12px] text-muted">{p.volume_ml} ml</p>
                      </div>
                      <button onClick={() => remove(p.slug)} aria-label="Remover" className="h-8 w-8 shrink-0 text-muted hover:text-ink">
                        <Trash2 size={16} />
                      </button>
                    </div>
                    <div className="mt-auto flex items-center justify-between">
                      <div className="flex items-center rounded-full border border-line">
                        <button onClick={() => setQty(p.slug, quantity - 1)} className="grid h-9 w-9 place-items-center" aria-label="Diminuir">
                          <Minus size={14} />
                        </button>
                        <span className="w-6 text-center text-sm">{quantity}</span>
                        <button onClick={() => setQty(p.slug, quantity + 1)} className="grid h-9 w-9 place-items-center" aria-label="Aumentar">
                          <Plus size={14} />
                        </button>
                      </div>
                      <p className="font-semibold">{brl(p.price * quantity)}</p>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        {cart.length > 0 && (
          <div className="border-t border-line p-6">
            <div className="flex justify-between text-[15px]">
              <span>Subtotal</span>
              <span className="font-semibold">{brl(subtotal)}</span>
            </div>
            <p className="mt-1 text-right text-[12px] text-muted">
              {brl(pix(subtotal))} no Pix ou 10x de {brl(subtotal / 10)}
            </p>
            <Link href="/checkout" onClick={() => setCartOpen(false)} className="btn mt-5 w-full">
              Finalizar compra
            </Link>
          </div>
        )}
      </aside>
    </div>
  );
}
