"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Check, Copy, Crown, Heart, LayoutDashboard, LogOut, Package, Ticket, UserRound } from "lucide-react";
import { api, brl, type Coupon, type Loyalty, type Order, type User } from "@/lib/api";
import { useStore } from "@/lib/store";
import { useProducts } from "@/lib/useProducts";
import ProductCard from "./ProductCard";

const STEPS = ["pago", "separando", "enviado", "entregue"];

// Contas de teste criadas pelo comando seed (só para a demonstração).
const DEMO = { dono: "dono@essenza.test", cliente: "demo@essenza.test", senha: "essenza123" };

function AuthForm() {
  const { signIn, notify } = useStore();
  const router = useRouter();
  const [mode, setMode] = useState<"login" | "cadastro">("login");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  async function enter(body: Record<string, FormDataEntryValue>, login = mode === "login") {
    setBusy(true);
    setErr(null);
    try {
      const r = await api<{ token: string; user: User }>(login ? "/auth/login/" : "/auth/register/", { method: "POST", body });
      signIn(r.token, r.user);
      if (r.user.is_staff) router.push("/painel");
      notify(login ? `Bem-vinda(o) de volta, ${r.user.name.split(" ")[0]}!` : "Conta criada com sucesso ✦");
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    enter(Object.fromEntries(new FormData(e.currentTarget).entries()));
  }

  return (
    <div className="grid min-h-[100svh] md:grid-cols-2">
      <div className="relative hidden overflow-hidden bg-ink md:block">
        <Image src="/products/badee-al-oud-amethyst-fusion-0.png" alt="" fill sizes="50vw" className="object-cover opacity-80" priority />
        <div className="absolute inset-0 bg-gradient-to-t from-black/80 to-transparent" />
        <div className="absolute bottom-0 p-12 text-white">
          <p className="display text-[5vw]">Seu ritual</p>
          <p className="serif text-[4vw] italic leading-none text-[#d9bf94]">começa aqui.</p>
          <p className="mt-6 max-w-sm text-white/70">Acompanhe pedidos, salve favoritos e receba lançamentos antes de todo mundo.</p>
        </div>
      </div>
      <div className="flex items-center justify-center px-5 pb-16 pt-32 md:px-16">
        <div className="w-full max-w-md">
          <p className="eyebrow text-muted">Área do cliente</p>
          <h1 className="display mt-4 text-6xl">{mode === "login" ? "Entrar" : "Criar conta"}</h1>
          <div className="mt-8 grid grid-cols-2 rounded-full bg-mist p-1 text-[14px]">
            {(["login", "cadastro"] as const).map((m) => (
              <button key={m} onClick={() => setMode(m)} className={`h-11 rounded-full transition ${mode === m ? "bg-white shadow-sm" : "text-muted"}`}>
                {m === "login" ? "Já sou cliente" : "Sou novo aqui"}
              </button>
            ))}
          </div>
          <form onSubmit={submit} className="mt-8 space-y-4">
            {mode === "cadastro" && (
              <label className="block">
                <span className="mb-2 block text-[13px]">Nome completo</span>
                <input name="name" required className="field" autoComplete="name" />
              </label>
            )}
            <label className="block">
              <span className="mb-2 block text-[13px]">E-mail</span>
              <input name="email" type="email" required className="field" autoComplete="email" />
            </label>
            <label className="block">
              <span className="mb-2 block text-[13px]">Senha</span>
              <input name="password" type="password" required minLength={6} className="field" autoComplete={mode === "login" ? "current-password" : "new-password"} />
            </label>
            {err && <p className="rounded-xl bg-red-50 px-4 py-3 text-[13px] text-red-700">{err}</p>}
            <button disabled={busy} className="btn w-full">{busy ? "Aguarde…" : mode === "login" ? "Entrar" : "Criar minha conta"}</button>
          </form>
          <p className="mt-6 text-center text-[13px] text-muted">
            {mode === "login" ? "Ainda não tem conta? " : "Já tem conta? "}
            <button onClick={() => setMode(mode === "login" ? "cadastro" : "login")} className="text-ink underline underline-offset-4">
              {mode === "login" ? "Cadastre-se" : "Entrar"}
            </button>
          </p>
          {/* Atalhos da demonstração: entram com as contas criadas pelo seed, sem digitar senha */}
          <div className="mt-10 border-t border-line pt-6">
            <p className="text-center text-[12px] uppercase tracking-[0.2em] text-muted">Acesso rápido · demonstração</p>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <button
                disabled={busy}
                onClick={() => enter({ email: DEMO.dono, password: DEMO.senha }, true)}
                className="flex h-14 items-center justify-center gap-2 rounded-full bg-ink text-[14px] text-white transition hover:opacity-90 disabled:opacity-50"
              >
                <LayoutDashboard size={17} /> Entrar como administrador
              </button>
              <button
                disabled={busy}
                onClick={() => enter({ email: DEMO.cliente, password: DEMO.senha }, true)}
                className="flex h-14 items-center justify-center gap-2 rounded-full border border-ink text-[14px] transition hover:bg-mist disabled:opacity-50"
              >
                <UserRound size={17} /> Entrar como cliente
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function Dashboard() {
  const { user, token, signOut, favorites } = useStore();
  const { products } = useProducts();
  const [tab, setTab] = useState<"pedidos" | "cupons" | "fidelidade" | "favoritos" | "dados">("pedidos");
  const [loyalty, setLoyalty] = useState<Loyalty | null>(null);
  const [coupons, setCoupons] = useState<Coupon[] | null>(null);
  const loadExtras = () => {
    if (!token) return;
    api<Loyalty>("/loyalty/", { token }).then(setLoyalty).catch(() => {});
    api<Coupon[]>("/coupons/", { token }).then(setCoupons).catch(() => setCoupons([]));
  };
  const [orders, setOrders] = useState<Order[] | null>(null);

  useEffect(() => {
    if (token) api<Order[]>("/orders/", { token }).then(setOrders).catch(() => setOrders([]));
    loadExtras();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  const favProducts = (products ?? []).filter((p) => favorites.includes(p.slug));
  const TABS = [
    { id: "pedidos" as const, label: "Meus pedidos", icon: Package },
    { id: "cupons" as const, label: "Cupons", icon: Ticket },
    { id: "fidelidade" as const, label: "Fidelidade", icon: Crown },
    { id: "favoritos" as const, label: "Favoritos", icon: Heart },
    { id: "dados" as const, label: "Meus dados", icon: UserRound },
  ];

  return (
    <div className="mx-auto max-w-[1400px] px-5 pb-28 pt-36 md:px-10">
      <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
        <div>
          <p className="eyebrow text-muted">Área do cliente</p>
          <h1 className="mt-4 text-6xl md:text-7xl"><span className="display">Olá, </span><span className="serif italic">{user!.name.split(" ")[0]}.</span></h1>
        </div>
        <button onClick={signOut} className="btn btn-ghost"><LogOut size={16} /> Sair</button>
      </div>

      <div className="mt-10 grid grid-cols-3 gap-2 md:gap-4">
        <div className="rounded-3xl bg-ink p-4 text-white md:p-6"><p className="text-white/60 text-[12px] md:text-[13px]">Pedidos</p><p className="display mt-4 text-4xl md:mt-6 md:text-6xl">{orders?.length ?? "–"}</p></div>
        <button onClick={() => setTab("fidelidade")} className="rounded-3xl bg-mist p-4 text-left md:p-6"><p className="text-muted text-[12px] md:text-[13px]">Pontos<span className="hidden md:inline"> · nível {loyalty?.tier ?? "–"}</span></p><p className="display mt-4 text-4xl md:mt-6 md:text-6xl">{loyalty ? loyalty.available.toLocaleString("pt-BR") : "–"}</p></button>
        <button onClick={() => setTab("cupons")} className="rounded-3xl bg-[#efe6d6] p-4 text-left md:p-6"><p className="text-[12px] text-[#7a5a2a] md:text-[13px]">Cupons</p><p className="display mt-4 text-4xl md:mt-6 md:text-6xl">{coupons ? coupons.filter((c) => c.available !== false).length : "–"}</p><p className="mt-1 hidden text-[13px] text-[#7a5a2a] md:block">Toque para ver e copiar</p></button>
      </div>

      <div className="no-scrollbar mt-12 flex gap-2 overflow-x-auto border-b border-line">
        {TABS.map(({ id, label, icon: Icon }) => (
          <button key={id} onClick={() => setTab(id)} className={`-mb-px flex shrink-0 items-center gap-2 whitespace-nowrap border-b-2 px-4 py-4 text-[14px] transition ${tab === id ? "border-ink" : "border-transparent text-muted"}`}>
            <Icon size={16} /> {label}
          </button>
        ))}
      </div>

      <div className="mt-10">
        {tab === "pedidos" && (
          orders === null ? <div className="h-40 animate-pulse rounded-3xl bg-mist" /> :
          orders.length === 0 ? (
            <div className="rounded-3xl bg-mist p-12 text-center">
              <p className="serif text-4xl italic">Nenhum pedido ainda</p>
              <p className="mt-2 text-muted">Seu primeiro perfume árabe está te esperando.</p>
              <Link href="/#produtos" className="btn mt-8">Ir às compras</Link>
            </div>
          ) : (
            <div className="space-y-5">
              {orders.map((o) => (
                <div key={o.id} className="rounded-3xl border border-line p-6">
                  <div className="flex flex-wrap items-center justify-between gap-4">
                    <div>
                      <p className="font-medium">Pedido #{String(o.id).padStart(5, "0")}</p>
                      <p className="text-[13px] text-muted">{new Date(o.created_at).toLocaleDateString("pt-BR", { day: "2-digit", month: "long", year: "numeric" })} · {o.payment_method === "pix" ? "Pix" : "Cartão"}</p>
                    </div>
                    <p className="text-xl font-semibold">{brl(o.total)}</p>
                  </div>
                  <div className="mt-6 grid grid-cols-4 gap-2">
                    {STEPS.map((s, i) => (
                      <div key={s}>
                        <div className={`h-1 rounded-full ${i <= STEPS.indexOf(o.status) ? "bg-ink" : "bg-line"}`} />
                        <p className={`mt-2 text-[11px] capitalize ${i <= STEPS.indexOf(o.status) ? "" : "text-muted"}`}>{["Pago", "Em separação", "Enviado", "Entregue"][i]}</p>
                      </div>
                    ))}
                  </div>
                  <div className="mt-6 flex flex-wrap gap-3">
                    {o.items.map((it) => (
                      <Link key={it.product.slug} href={`/produto/${it.product.slug}`} className="flex items-center gap-3 rounded-2xl bg-mist p-2 pr-4">
                        <span className="relative h-14 w-14 overflow-hidden rounded-xl bg-white"><Image src={it.product.images[0]} alt="" fill sizes="56px" className="object-contain p-1" /></span>
                        <span className="text-[13px]"><span className="block font-medium">{it.product.name}</span><span className="text-muted">{it.quantity}x {brl(it.unit_price)}</span></span>
                      </Link>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )
        )}
        {tab === "cupons" && <CouponsTab coupons={coupons} />}
        {tab === "fidelidade" && <LoyaltyTab data={loyalty} onRedeem={loadExtras} />}
        {tab === "favoritos" && (
          favProducts.length === 0 ? (
            <div className="rounded-3xl bg-mist p-12 text-center">
              <p className="serif text-4xl italic">Sem favoritos por enquanto</p>
              <p className="mt-2 text-muted">Toque no coração de um perfume para guardar aqui.</p>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-x-4 gap-y-12 md:grid-cols-4">{favProducts.map((p) => <ProductCard key={p.slug} p={p} />)}</div>
          )
        )}
        {tab === "dados" && (
          <div className="max-w-lg space-y-4">
            <div className="rounded-2xl border border-line p-5"><p className="text-[12px] text-muted">Nome</p><p className="mt-1">{user!.name}</p></div>
            <div className="rounded-2xl border border-line p-5"><p className="text-[12px] text-muted">E-mail</p><p className="mt-1">{user!.email}</p></div>
            <div className="rounded-2xl border border-line p-5"><p className="text-[12px] text-muted">Cliente desde</p><p className="mt-1">{new Date(user!.date_joined).toLocaleDateString("pt-BR", { month: "long", year: "numeric" })}</p></div>
          </div>
        )}
      </div>
    </div>
  );
}

function CouponsTab({ coupons }: { coupons: Coupon[] | null }) {
  const [copied, setCopied] = useState<string | null>(null);
  if (!coupons) return <div className="h-40 animate-pulse rounded-3xl bg-mist" />;
  const copy = (code: string) => {
    navigator.clipboard?.writeText(code).catch(() => {});
    setCopied(code);
    setTimeout(() => setCopied(null), 1800);
  };
  return (
    <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
      {coupons.map((c) => (
        <div key={c.code} className={`relative flex overflow-hidden rounded-3xl ${c.personal ? "bg-ink text-white" : "bg-mist"} ${c.available === false ? "opacity-50" : ""}`}>
          <div className="flex w-28 shrink-0 flex-col items-center justify-center border-r-2 border-dashed border-current/20 p-4">
            <span className="display text-5xl">{c.percent}%</span>
            <span className="eyebrow mt-1 opacity-60">off</span>
          </div>
          <div className="flex flex-1 flex-col p-5">
            <p className="eyebrow opacity-60">{c.personal ? "Seu cupom exclusivo" : "Cupom da loja"}</p>
            <p className="mt-2 text-xl font-semibold tracking-tight">{c.code}</p>
            <p className="mt-1 text-[13px] opacity-70">{c.description}</p>
            <p className="mt-1 text-[12px] opacity-50">
              {c.available === false ? "Já utilizado na primeira compra" : c.expires_at ? `Válido até ${new Date(c.expires_at + "T12:00").toLocaleDateString("pt-BR")}` : "Sem data de validade"}
            </p>
            <button
              disabled={c.available === false}
              onClick={() => copy(c.code)}
              className={`mt-4 flex h-10 w-fit items-center gap-2 rounded-full px-4 text-[13px] ${c.personal ? "bg-white text-ink" : "bg-ink text-white"} disabled:opacity-40`}
            >
              {copied === c.code ? <><Check size={14} /> Copiado</> : <><Copy size={14} /> Copiar código</>}
            </button>
          </div>
        </div>
      ))}
      <p className="text-[13px] text-muted md:col-span-2 xl:col-span-3">Use o código no checkout. Pontos de fidelidade também viram cupons exclusivos.</p>
    </div>
  );
}

function LoyaltyTab({ data, onRedeem }: { data: Loyalty | null; onRedeem: () => void }) {
  const { token, notify } = useStore();
  const [busy, setBusy] = useState(false);
  if (!data) return <div className="h-40 animate-pulse rounded-3xl bg-mist" />;
  const redeem = async () => {
    setBusy(true);
    try {
      const c = await api<Coupon>("/loyalty/redeem/", { method: "POST", token });
      notify(`Cupom ${c.code} criado: ${c.percent}% off ✦`);
      onRedeem();
    } catch (e) {
      notify((e as Error).message);
    } finally {
      setBusy(false);
    }
  };
  const can = data.available >= data.redeem_points;
  return (
    <div className="grid gap-6 lg:grid-cols-5">
      <div className="lg:col-span-3">
        <div className="relative overflow-hidden rounded-[28px] bg-ink p-7 text-white">
          <div className="absolute -right-16 -top-16 h-64 w-64 rounded-full bg-[radial-gradient(circle,rgba(217,191,148,0.45),transparent_65%)]" />
          <p className="eyebrow text-white/50">Essenza Club</p>
          <p className="serif mt-2 text-5xl italic text-[#d9bf94]">{data.tier}</p>
          <p className="display mt-8 text-7xl">{data.available.toLocaleString("pt-BR")}</p>
          <p className="text-[13px] text-white/60">pontos disponíveis · {data.earned.toLocaleString("pt-BR")} acumulados</p>
          {data.next_tier ? (
            <div className="mt-8">
              <div className="h-1.5 overflow-hidden rounded-full bg-white/15">
                <div className="h-full rounded-full bg-[#d9bf94]" style={{ width: `${Math.round(data.progress * 100)}%` }} />
              </div>
              <p className="mt-2 text-[13px] text-white/70">
                Faltam <strong className="text-white">{data.to_next.toLocaleString("pt-BR")} pontos</strong> para o nível {data.next_tier}
              </p>
            </div>
          ) : (
            <p className="mt-8 text-[13px] text-white/70">Você está no nível máximo ✦</p>
          )}
        </div>
        <div className="mt-4 flex flex-col items-start justify-between gap-4 rounded-3xl border border-line p-6 sm:flex-row sm:items-center">
          <div>
            <p className="font-medium">Troque {data.redeem_points} pontos por {data.redeem_percent}% off</p>
            <p className="text-[13px] text-muted">O cupom aparece na aba Cupons, exclusivo para você.</p>
          </div>
          <button onClick={redeem} disabled={!can || busy} className="btn shrink-0">{busy ? "Gerando…" : "Resgatar"}</button>
        </div>
        <div className="mt-6">
          <p className="eyebrow mb-3 text-muted">Extrato de pontos</p>
          <ul className="divide-y divide-line rounded-3xl border border-line">
            {data.history.map((h, i) => (
              <li key={i} className="flex items-center justify-between px-5 py-4 text-[14px]">
                <span>
                  {h.label}
                  <span className="block text-[12px] text-muted">{new Date(h.date).toLocaleDateString("pt-BR")}</span>
                </span>
                <span className={`font-semibold ${h.points < 0 ? "text-muted" : ""}`}>{h.points > 0 ? "+" : ""}{h.points.toLocaleString("pt-BR")}</span>
              </li>
            ))}
            {data.history.length === 0 && <li className="px-5 py-4 text-[14px] text-muted">Faça seu primeiro pedido para começar a pontuar.</li>}
          </ul>
        </div>
      </div>
      <div className="space-y-3 lg:col-span-2">
        <p className="eyebrow text-muted">Níveis · 1 ponto a cada R$ 1</p>
        {data.tiers.map((t) => {
          const on = t.name === data.tier;
          return (
            <div key={t.name} className={`rounded-3xl p-5 ${on ? "bg-[#efe6d6] ring-1 ring-[#a8844f]" : "bg-mist"}`}>
              <div className="flex items-baseline justify-between">
                <p className="text-lg font-semibold tracking-tight">{t.name}</p>
                <p className="text-[12px] text-muted">{t.min === 0 ? "Entrada" : `a partir de ${t.min.toLocaleString("pt-BR")} pts`}</p>
              </div>
              <ul className="mt-2 space-y-1 text-[13px] text-muted">
                {t.perks.map((p) => <li key={p}>✦ {p}</li>)}
              </ul>
              {on && <p className="mt-3 text-[12px] font-medium text-[#7a5a2a]">Seu nível atual</p>}
            </div>
          );
        })}
      </div>
    </div>
  );
}

function GoToPanel() {
  const router = useRouter();
  useEffect(() => {
    router.replace("/painel");
  }, [router]);
  return (
    <div className="grid min-h-screen place-items-center">
      <p className="flex items-center gap-2 text-muted"><LayoutDashboard size={16} /> Abrindo o painel…</p>
    </div>
  );
}

export default function Account() {
  const { user, ready } = useStore();
  if (!ready) return <div className="min-h-screen" />;
  if (user?.is_staff) return <GoToPanel />;
  return user ? <Dashboard /> : <AuthForm />;
}
