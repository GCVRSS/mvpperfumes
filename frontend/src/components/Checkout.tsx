"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { Check, CreditCard, Lock, QrCode, Ticket, X } from "lucide-react";
import { api, brl, type Order } from "@/lib/api";
import { useStore } from "@/lib/store";

export default function Checkout() {
  const { cart, subtotal, user, token, ready, clear } = useStore();
  const [method, setMethod] = useState<"pix" | "cartao">("pix");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [done, setDone] = useState<Order | null>(null);
  const [code, setCode] = useState("");
  const [coupon, setCoupon] = useState<{ code: string; percent: number } | null>(null);
  const [couponErr, setCouponErr] = useState<string | null>(null);

  const couponOff = coupon ? Math.round(subtotal * coupon.percent) / 100 : 0;
  const afterCoupon = subtotal - couponOff;
  const items = method === "pix" ? afterCoupon * 0.95 : afterCoupon;

  async function applyCoupon() {
    setCouponErr(null);
    try {
      const c = await api<{ code: string; percent: number }>("/coupons/validate/", { method: "POST", token, body: { code, subtotal } });
      setCoupon(c);
    } catch (e) {
      setCoupon(null);
      setCouponErr((e as Error).message);
    }
  }
  const shipping = items >= 299 || items === 0 ? 0 : 24.9;
  const total = items + shipping;

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const address = Object.fromEntries(new FormData(e.currentTarget).entries());
    setBusy(true);
    setErr(null);
    try {
      const o = await api<Order>("/orders/", {
        method: "POST",
        token,
        body: { items: cart.map((i) => ({ slug: i.product.slug, quantity: i.quantity })), address, payment_method: method, coupon: coupon?.code },
      });
      clear();
      setDone(o);
      window.scrollTo(0, 0);
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  if (!ready) return <div className="min-h-screen" />;

  if (done)
    return (
      <div className="flex min-h-[100svh] flex-col items-center justify-center px-5 pt-24 text-center">
        <span className="grid h-20 w-20 place-items-center rounded-full bg-ink text-white"><Check size={34} /></span>
        <h1 className="display mt-10 text-6xl md:text-8xl">Pedido feito!</h1>
        <p className="serif mt-2 text-3xl italic text-muted">#{String(done.id).padStart(5, "0")} · {brl(done.total)}</p>
        <p className="mt-6 max-w-md text-muted">Pagamento simulado aprovado. Você acompanha a entrega pela sua Área do Cliente.</p>
        <div className="mt-10 flex gap-3">
          <Link href="/conta" className="btn">Ver meus pedidos</Link>
          <Link href="/" className="btn btn-ghost">Continuar comprando</Link>
        </div>
      </div>
    );

  if (cart.length === 0)
    return (
      <div className="flex min-h-[100svh] flex-col items-center justify-center px-5 text-center">
        <p className="serif text-5xl italic">Sua sacola está vazia.</p>
        <Link href="/#produtos" className="btn mt-8">Ver perfumes</Link>
      </div>
    );

  return (
    <div className="mx-auto grid max-w-[1400px] gap-12 px-5 pb-28 pt-36 md:grid-cols-12 md:px-10">
      <div className="md:col-span-7">
        <h1 className="display text-6xl md:text-7xl">Checkout</h1>
        {!user ? (
          <div className="mt-10 rounded-3xl bg-mist p-8">
            <p className="text-xl font-medium">Entre na sua conta para finalizar</p>
            <p className="mt-2 text-muted">Assim você acompanha o pedido e ganha 10% na próxima compra.</p>
            <Link href="/conta" className="btn mt-6">Entrar ou criar conta</Link>
          </div>
        ) : (
          <form onSubmit={submit} className="mt-10 space-y-10">
            <fieldset>
              <legend className="eyebrow mb-5 text-muted">1 · Entrega</legend>
              <div className="grid gap-4 md:grid-cols-6">
                <input name="cep" required placeholder="CEP" className="field md:col-span-2" inputMode="numeric" />
                <input name="rua" required placeholder="Rua" className="field md:col-span-4" />
                <input name="numero" required placeholder="Número" className="field md:col-span-2" />
                <input name="complemento" placeholder="Complemento" className="field md:col-span-4" />
                <input name="cidade" required placeholder="Cidade" className="field md:col-span-4" />
                <input name="uf" required placeholder="UF" maxLength={2} className="field md:col-span-2" />
              </div>
            </fieldset>
            <fieldset>
              <legend className="eyebrow mb-5 text-muted">2 · Pagamento</legend>
              <div className="grid gap-3 md:grid-cols-2">
                {([
                  { id: "pix", t: "Pix", d: "5% de desconto · aprovação na hora", icon: QrCode },
                  { id: "cartao", t: "Cartão de crédito", d: "Até 10x sem juros", icon: CreditCard },
                ] as const).map(({ id, t, d, icon: Icon }) => (
                  <button type="button" key={id} onClick={() => setMethod(id)} className={`flex items-start gap-4 rounded-2xl border p-5 text-left transition ${method === id ? "border-ink ring-1 ring-ink" : "border-line"}`}>
                    <Icon size={22} strokeWidth={1.5} />
                    <span><span className="block font-medium">{t}</span><span className="text-[13px] text-muted">{d}</span></span>
                  </button>
                ))}
              </div>
              <p className="mt-4 rounded-2xl bg-mist p-4 text-[13px] text-muted">
                Ambiente de demonstração: nenhum pagamento real é cobrado e nenhum dado de cartão é pedido.
              </p>
            </fieldset>
            {err && <p className="rounded-xl bg-red-50 px-4 py-3 text-[13px] text-red-700">{err}</p>}
            <button disabled={busy} className="btn w-full md:w-auto md:px-14"><Lock size={15} /> {busy ? "Processando…" : `Pagar ${brl(total)}`}</button>
          </form>
        )}
      </div>
      <aside className="md:col-span-5">
        <div className="rounded-3xl bg-mist p-6 md:sticky md:top-28">
          <p className="text-lg font-medium">Resumo</p>
          <ul className="mt-6 space-y-4">
            {cart.map(({ product: p, quantity }) => (
              <li key={p.slug} className="flex items-center gap-4">
                <span className="relative h-16 w-16 shrink-0 overflow-hidden rounded-xl bg-white"><Image src={p.images[0]} alt="" fill sizes="64px" className="object-contain p-1" /></span>
                <span className="flex-1 text-[14px]"><span className="block font-medium">{p.name}</span><span className="text-muted">{quantity}x · {p.brand}</span></span>
                <span className="text-[14px] font-medium">{brl(p.price * quantity)}</span>
              </li>
            ))}
          </ul>
          {user && (
            <div className="mt-6">
              {coupon ? (
                <div className="flex items-center justify-between rounded-2xl bg-white px-4 py-3 text-[14px]">
                  <span className="flex items-center gap-2"><Ticket size={16} /> <strong>{coupon.code}</strong> aplicado</span>
                  <button onClick={() => setCoupon(null)} aria-label="Remover cupom" className="text-muted"><X size={16} /></button>
                </div>
              ) : (
                <div className="flex gap-2">
                  <input value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} placeholder="Cupom de desconto" className="field h-12 flex-1" aria-label="Cupom" />
                  <button type="button" onClick={applyCoupon} disabled={!code.trim()} className="btn h-12 px-5">Aplicar</button>
                </div>
              )}
              {couponErr && <p className="mt-2 text-[12px] text-red-700">{couponErr}</p>}
            </div>
          )}
          <div className="mt-6 space-y-2 border-t border-line pt-6 text-[14px]">
            <div className="flex justify-between"><span>Subtotal</span><span>{brl(subtotal)}</span></div>
            {coupon && <div className="flex justify-between text-emerald-700"><span>Cupom {coupon.code} ({coupon.percent}%)</span><span>-{brl(couponOff)}</span></div>}
            {method === "pix" && <div className="flex justify-between text-emerald-700"><span>Desconto Pix (5%)</span><span>-{brl(afterCoupon * 0.05)}</span></div>}
            <div className="flex justify-between"><span>Frete</span><span>{shipping === 0 ? "Grátis" : brl(shipping)}</span></div>
            <div className="flex justify-between pt-3 text-xl font-semibold"><span>Total</span><span>{brl(total)}</span></div>
            {method === "cartao" && <p className="text-right text-[12px] text-muted">ou 10x de {brl(total / 10)}</p>}
          </div>
        </div>
      </aside>
    </div>
  );
}
