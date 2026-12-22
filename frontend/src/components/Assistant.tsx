"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { ArrowUp, Plus, Sparkles, X } from "lucide-react";
import { api, brl, type Product } from "@/lib/api";
import { useStore } from "@/lib/store";

type Msg = { from: "bot" | "me"; text: string; products?: Product[] };
type Reply = { reply: string; products: Product[]; suggestions: string[] };

const START: Msg = {
  from: "bot",
  text: "Olá! Eu sou o Assistente Virtual da Essenza ✦ Posso indicar um perfume pelo seu gosto, ocasião ou orçamento, e tirar dúvidas sobre frete e pagamento.",
};
const FIRST_CHIPS = ["Perfume doce feminino", "Masculino para a noite", "Presente até R$ 250", "Algo fresco para o verão"];

export default function Assistant() {
  const { assistantOpen: open, setAssistantOpen: setOpen, add } = useStore();
  const [msgs, setMsgs] = useState<Msg[]>([START]);
  const [chips, setChips] = useState<string[]>(FIRST_CHIPS);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [nudge, setNudge] = useState(false);
  const list = useRef<HTMLDivElement>(null);
  const router = useRouter();
  const lastAsk = useRef("");

  useEffect(() => {
    const show = window.setTimeout(() => setNudge(true), 7000);
    const hide = window.setTimeout(() => setNudge(false), 16000);
    return () => {
      window.clearTimeout(show);
      window.clearTimeout(hide);
    };
  }, []);
  useEffect(() => {
    list.current?.scrollTo({ top: list.current.scrollHeight, behavior: "smooth" });
  }, [msgs, busy]);

  async function send(raw: string) {
    const m = raw.trim();
    if (!m || busy) return;
    if (m === "Ir para minha conta") {
      setOpen(false);
      router.push("/conta");
      return;
    }
    setText("");
    setNudge(false);
    setMsgs((x) => [...x, { from: "me", text: m }]);
    setBusy(true);
    try {
      const [r] = await Promise.all([
        api<Reply>("/assistant/", { method: "POST", body: { message: m, context: lastAsk.current } }),
        new Promise((ok) => setTimeout(ok, 700)),
      ]);
      setMsgs((x) => [...x, { from: "bot", text: r.reply, products: r.products }]);
      if (r.products.length) lastAsk.current = `${lastAsk.current} ${m}`.slice(-200);
      setChips(r.suggestions);
    } catch (e) {
      setMsgs((x) => [...x, { from: "bot", text: (e as Error).message }]);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div data-site-chrome>
      <button
        onClick={() => setOpen(!open)}
        aria-label="Abrir Assistente Virtual"
        className={`fixed bottom-5 right-5 z-[60] flex h-14 items-center gap-3 rounded-full bg-ink pl-2 pr-5 text-white ring-1 ring-white/15 shadow-[0_20px_50px_-10px_rgba(0,0,0,0.5)] transition-all duration-500 hover:scale-[1.03] md:bottom-8 md:right-8 ${
          open ? "pointer-events-none translate-y-4 opacity-0" : ""
        }`}
      >
        <span className="relative grid h-10 w-10 place-items-center rounded-full bg-white/10">
          <Sparkles size={18} />
          <span className="absolute right-0 top-0 h-2.5 w-2.5 rounded-full border-2 border-ink bg-emerald-400" />
        </span>
        <span className="text-[14px] font-medium">Assistente Virtual</span>
      </button>
      {nudge && !open && (
        <div className="fixed bottom-24 right-5 z-[60] max-w-[260px] rounded-2xl rounded-br-sm bg-white p-4 text-[13px] shadow-2xl ring-1 ring-line md:bottom-28 md:right-8">
          <button onClick={() => setNudge(false)} className="absolute right-2 top-2 text-muted" aria-label="Fechar aviso">
            <X size={14} />
          </button>
          Em dúvida sobre qual escolher? Me diga seu estilo que eu indico. ✦
        </div>
      )}

      <div
        role="dialog"
        aria-label="Assistente Virtual"
        className={`fixed bottom-0 right-0 z-[65] flex h-[100svh] w-full flex-col overflow-hidden bg-white shadow-[0_40px_120px_-20px_rgba(0,0,0,0.35)] ring-1 ring-line transition-all duration-700 ease-[cubic-bezier(.7,0,.2,1)] md:bottom-8 md:right-8 md:h-[640px] md:w-[410px] md:rounded-[28px] ${
          open ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-8 opacity-0"
        }`}
      >
        <div className="flex items-center gap-3 bg-ink p-5 text-white">
          <span className="grid h-11 w-11 place-items-center rounded-full bg-gradient-to-br from-[#d9bf94] to-[#7a5a2a]">
            <Sparkles size={18} />
          </span>
          <div className="flex-1">
            <p className="font-medium">Assistente Virtual</p>
            <p className="flex items-center gap-1.5 text-[12px] text-white/60">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" /> Online agora
            </p>
          </div>
          <button onClick={() => setOpen(false)} className="grid h-10 w-10 place-items-center rounded-full hover:bg-white/10" aria-label="Fechar">
            <X size={18} />
          </button>
        </div>

        <div ref={list} data-lenis-prevent className="flex-1 space-y-4 overflow-y-auto bg-[#fafaf8] p-5">
          {msgs.map((m, i) => (
            <div key={i} className={`flex flex-col ${m.from === "me" ? "items-end" : "items-start"}`}>
              <div
                className={`max-w-[85%] rounded-[20px] px-4 py-3 text-[14px] leading-relaxed ${
                  m.from === "me" ? "rounded-br-md bg-ink text-white" : "rounded-bl-md bg-white ring-1 ring-line"
                }`}
              >
                {m.text}
              </div>
              {m.products && m.products.length > 0 && (
                <div className="no-scrollbar mt-3 flex w-full gap-3 overflow-x-auto pb-1">
                  {m.products.map((p) => (
                    <div key={p.slug} className="w-[150px] shrink-0 rounded-2xl bg-white p-2 ring-1 ring-line">
                      <Link href={`/produto/${p.slug}`} onClick={() => setOpen(false)} className="relative block aspect-square overflow-hidden rounded-xl bg-mist">
                        <Image src={p.images[0]} alt={p.name} fill sizes="150px" className="object-contain p-2" />
                      </Link>
                      <p className="mt-2 truncate px-1 text-[10px] uppercase tracking-wider text-muted">{p.brand}</p>
                      <p className="truncate px-1 text-[13px] font-medium">{p.name}</p>
                      <div className="mt-1 flex items-center justify-between px-1">
                        <span className="text-[13px] font-semibold">{brl(p.price)}</span>
                        <button onClick={() => add(p)} className="grid h-7 w-7 place-items-center rounded-full bg-ink text-white" aria-label={`Adicionar ${p.name}`}>
                          <Plus size={14} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}
          {busy && (
            <div className="flex w-fit gap-1 rounded-[20px] rounded-bl-md bg-white px-4 py-4 ring-1 ring-line">
              {[0, 1, 2].map((d) => (
                <span key={d} className="h-1.5 w-1.5 rounded-full bg-ink" style={{ animation: `dot 1.2s ${d * 0.15}s infinite` }} />
              ))}
            </div>
          )}
        </div>

        <div className="border-t border-line bg-white p-4">
          <div className="no-scrollbar mb-3 flex gap-2 overflow-x-auto">
            {chips.map((c) => (
              <button key={c} onClick={() => send(c)} className="shrink-0 rounded-full border border-line px-3 py-1.5 text-[12px] transition hover:border-ink">
                {c}
              </button>
            ))}
          </div>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              send(text);
            }}
            className="flex items-center gap-2 rounded-full bg-mist p-1.5 pl-5"
          >
            <input
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Ex.: perfume doce para presente"
              className="flex-1 bg-transparent text-[14px] outline-none"
              aria-label="Mensagem"
            />
            <button disabled={!text.trim() || busy} className="grid h-10 w-10 place-items-center rounded-full bg-ink text-white disabled:opacity-30" aria-label="Enviar">
              <ArrowUp size={18} />
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
