"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { LayoutDashboard, Search, ShoppingBag, User, Sparkles } from "lucide-react";
import Logo from "./Logo";
import { useStore } from "@/lib/store";
import { scrollToId } from "./SmoothScroll";

export default function Header() {
  const { count, setCartOpen, user, setAssistantOpen } = useStore();
  const [scrolled, setScrolled] = useState(false);
  const [hidden, setHidden] = useState(false);

  useEffect(() => {
    let last = 0;
    const handler = () => {
      const y = window.scrollY;
      setScrolled(y > 40);
      setHidden((h) => (y > 600 && y > last + 4 ? true : y < last - 4 ? false : h));
      last = y;
    };
    window.addEventListener("scroll", handler, { passive: true });
    return () => window.removeEventListener("scroll", handler);
  }, []);

  useEffect(() => {
    document.documentElement.style.setProperty("--hdr", hidden ? "0px" : "97px");
  }, [hidden]);

  const goTo = (id: string) => (e: React.MouseEvent) => {
    if (window.location.pathname === "/") {
      e.preventDefault();
      scrollToId(id);
    }
  };

  return (
    <header
      data-site-chrome
      className={`fixed inset-x-0 top-0 z-50 transition-all duration-500 ${hidden ? "-translate-y-full" : "translate-y-0"}`}
    >
      <div className="bg-ink text-white">
        <div className="marquee-wrap overflow-hidden whitespace-nowrap py-2 text-[11px] tracking-[0.18em] uppercase">
          <div className="marquee inline-flex gap-12 pr-12">
            {Array.from({ length: 2 }).map((_, k) => (
              <span key={k} className="inline-flex gap-12">
                <span>Frete grátis acima de R$ 299</span>
                <span>·</span>
                <span>5% off no Pix</span>
                <span>·</span>
                <span>10x sem juros</span>
                <span>·</span>
                <span>100% originais, direto de Dubai</span>
                <span>·</span>
                <span>Cupom ESSENZA10 na primeira compra</span>
                <span>·</span>
              </span>
            ))}
          </div>
        </div>
      </div>
      <div
        className={`transition-all duration-500 ${
          scrolled ? "bg-white/80 backdrop-blur-xl border-b border-line" : "bg-white/70 backdrop-blur-md border-b border-transparent"
        }`}
      >
        <nav className="mx-auto flex h-16 max-w-[1600px] items-center justify-between px-5 md:px-10">
          <div className="hidden items-center gap-8 text-[13px] md:flex">
            <Link href="/#produtos" onClick={goTo("produtos")} className="hover:opacity-60 transition-opacity">Perfumes</Link>
            <Link href="/#familias" onClick={goTo("familias")} className="hover:opacity-60 transition-opacity">Famílias olfativas</Link>
            <Link href="/#produtos" onClick={goTo("produtos")} className="hover:opacity-60 transition-opacity">Promoções</Link>
          </div>
          <Link href="/" aria-label="Essenza Perfumes, início" className="md:absolute md:left-1/2 md:-translate-x-1/2">
            <Logo />
          </Link>
          <div className="flex items-center gap-1">
            <button
              onClick={() => setAssistantOpen(true)}
              className="hidden h-10 items-center gap-2 rounded-full px-4 text-[13px] hover:bg-mist md:inline-flex"
            >
              <Sparkles size={15} /> Assistente
            </button>
            <Link href="/#produtos" onClick={goTo("produtos")} aria-label="Buscar" className="grid h-10 w-10 place-items-center rounded-full hover:bg-mist">
              <Search size={18} />
            </Link>
            {user?.is_staff && (
              <Link href="/painel" className="flex h-10 items-center gap-2 rounded-full bg-ink px-4 text-[13px] text-white">
                <LayoutDashboard size={15} /> <span className="hidden sm:inline">Painel</span>
              </Link>
            )}
            <Link href="/conta" aria-label="Minha conta" className="flex h-10 items-center gap-2 rounded-full px-3 hover:bg-mist">
              <User size={18} />
              <span className="hidden text-[13px] lg:inline">{user ? `Olá, ${user.name.split(" ")[0]}` : "Entrar"}</span>
            </Link>
            <button onClick={() => setCartOpen(true)} aria-label="Abrir sacola" className="relative grid h-10 w-10 place-items-center rounded-full hover:bg-mist">
              <ShoppingBag size={18} />
              {count > 0 && (
                <span className="absolute right-0.5 top-0.5 grid h-[18px] min-w-[18px] place-items-center rounded-full bg-ink px-1 text-[10px] font-semibold text-white">
                  {count}
                </span>
              )}
            </button>
          </div>
        </nav>
      </div>
    </header>
  );
}
