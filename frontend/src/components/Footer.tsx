"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { useStore } from "@/lib/store";

export default function Footer() {
  const { notify } = useStore();
  return (
    <footer data-site-chrome className="relative overflow-hidden bg-ink text-white">
      <div className="mx-auto grid max-w-[1600px] gap-14 px-5 pb-10 pt-24 md:grid-cols-12 md:px-10">
        <div className="md:col-span-5">
          <p className="serif text-4xl italic md:text-5xl">Receba lançamentos antes de todo mundo.</p>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              (e.currentTarget as HTMLFormElement).reset();
              notify("Pronto! Você vai receber nossas novidades.");
            }}
            className="mt-8 flex max-w-md items-center gap-2 rounded-full border border-white/20 p-1.5 pl-5"
          >
            <input required type="email" placeholder="Seu melhor e-mail" className="flex-1 bg-transparent text-[15px] outline-none placeholder:text-white/40" aria-label="E-mail" />
            <button className="grid h-11 w-11 place-items-center rounded-full bg-white text-ink transition hover:scale-105" aria-label="Assinar">
              <ArrowRight size={18} />
            </button>
          </form>
        </div>
        <div className="grid grid-cols-2 gap-8 text-[14px] md:col-span-6 md:col-start-7 md:grid-cols-3">
          <div>
            <p className="eyebrow mb-5 text-white/40">Loja</p>
            <ul className="space-y-3 text-white/80">
              <li><Link href="/#produtos">Perfumes</Link></li>
              <li><Link href="/#familias">Famílias olfativas</Link></li>
              <li><Link href="/#produtos">Promoções</Link></li>
            </ul>
          </div>
          <div>
            <p className="eyebrow mb-5 text-white/40">Ajuda</p>
            <ul className="space-y-3 text-white/80">
              <li><Link href="/conta">Minha conta</Link></li>
              <li>Trocas e devoluções</li>
              <li>Frete e entrega</li>
            </ul>
          </div>
          <div>
            <p className="eyebrow mb-5 text-white/40">Contato</p>
            <ul className="space-y-3 text-white/80">
              <li>contato@essenza.demo</li>
              <li>(11) 0000-0000</li>
              <li>Seg a sáb, 9h às 18h</li>
            </ul>
          </div>
        </div>
      </div>
      <div className="select-none px-3 leading-none">
        <p className="display text-center text-[27vw] text-white/[0.06]">essenza</p>
      </div>
      <div className="mx-auto flex max-w-[1600px] flex-col justify-between gap-2 border-t border-white/10 px-5 py-6 text-[12px] text-white/40 md:flex-row md:px-10">
        <span>© 2026 Essenza Perfumes LTDA · CNPJ 00.000.000/0001-00 · Loja de demonstração</span>
        <span>Imagens de produto: Lattafa, Afnan e Armaf (uso ilustrativo)</span>
      </div>
    </footer>
  );
}
