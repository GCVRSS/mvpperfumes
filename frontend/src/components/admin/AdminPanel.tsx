"use client";

import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertTriangle, ArrowDownRight, ArrowUpRight, BarChart3, Boxes, CalendarDays, Droplets, Home, Layers, LogOut,
  Minus, Package, Plus, QrCode, Search, Star, Store, TrendingDown, TrendingUp,
} from "lucide-react";
import { api, brl, isPhoto, type Order } from "@/lib/api";
import { useStore } from "@/lib/store";
import { BarChart, BarList, brlShort } from "./Charts";

type Kpi = { value: number; delta: number | null };
type Insight = { kind: string; title: string; text: string };
type Row = { label: string; value: number; share: number };
type StockRow = {
  slug: string; name: string; brand: string; image: string; stock: number; sold: number;
  cover_days: number | null; price: number; status: "ok" | "atencao" | "critico";
};
type Dashboard = {
  days: number;
  kpis: Record<"revenue" | "orders" | "avg_ticket" | "items" | "items_per_order" | "customers", Kpi>;
  new_customers: number;
  series: { date: string; revenue: number; orders: number }[];
  top_products: { slug: string; name: string; brand: string; image: string; qty: number; revenue: number; orders: number; share: number; stock: number }[];
  families: Row[];
  brands: Row[];
  genders: Row[];
  payments: { label: string; orders: number; share: number }[];
  weekdays: { label: string; value: number }[];
  stock_alerts: StockRow[];
  insights: Insight[];
  recent_orders: Order[];
  pending: number;
};
type AdminProduct = { slug: string; name: string; brand: string; image: string; price: number; old_price: number | null; stock: number; sold_30d: number };

const TABS = [
  { id: "resumo", label: "Resumo", icon: Home },
  { id: "vendas", label: "Vendas", icon: BarChart3 },
  { id: "pedidos", label: "Pedidos", icon: Package },
  { id: "estoque", label: "Estoque", icon: Boxes },
] as const;
type Tab = (typeof TABS)[number]["id"];

const STATUS = [
  { id: "pago", label: "Pago" },
  { id: "separando", label: "Em separação" },
  { id: "enviado", label: "Enviado" },
  { id: "entregue", label: "Entregue" },
  { id: "cancelado", label: "Cancelado" },
];
const NEXT: Record<string, string> = { pago: "separando", separando: "enviado", enviado: "entregue" };
const GENDER: Record<string, string> = { masculino: "Masculino", feminino: "Feminino", unissex: "Unissex" };
const ICONS: Record<string, typeof Star> = {
  star: Star, combo: Layers, up: TrendingUp, down: TrendingDown, calendar: CalendarDays, drop: Droplets, alert: AlertTriangle, pix: QrCode,
};
const pct = (v: number) => `${v.toLocaleString("pt-BR", { maximumFractionDigits: 1 })}%`;
const dayLabel = (iso: string) => new Date(iso + "T12:00").toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" });

function Delta({ v, invert = false }: { v: number | null; invert?: boolean }) {
  if (v === null) return <span className="text-[12px] text-muted">sem comparação</span>;
  const good = invert ? v < 0 : v >= 0;
  const Icon = v >= 0 ? ArrowUpRight : ArrowDownRight;
  return (
    <span className={`inline-flex items-center gap-0.5 text-[12px] font-medium ${good ? "text-[#0a7d1c]" : "text-[#c62f30]"}`}>
      <Icon size={14} /> {v > 0 ? "+" : ""}{pct(v)}
      <span className="ml-1 hidden font-normal text-muted xl:inline">vs. anterior</span>
    </span>
  );
}

function Card({ title, action, children, className = "" }: { title?: string; action?: React.ReactNode; children: React.ReactNode; className?: string }) {
  return (
    <section className={`rounded-[24px] border border-line bg-white p-5 ${className}`}>
      {title && (
        <div className="mb-4 flex items-center justify-between gap-3">
          <h3 className="text-[15px] font-semibold tracking-tight">{title}</h3>
          {action}
        </div>
      )}
      {children}
    </section>
  );
}

function StockBadge({ s }: { s: StockRow["status"] }) {
  if (s === "ok") return <span className="rounded-full bg-mist px-2 py-0.5 text-[11px] text-muted">Ok</span>;
  return (
    <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium ${s === "critico" ? "bg-[#fde8e8] text-[#b42324]" : "bg-[#fff4d6] text-[#8a5a00]"}`}>
      <AlertTriangle size={11} /> {s === "critico" ? "Crítico" : "Atenção"}
    </span>
  );
}

function Thumb({ src, size = 44 }: { src: string; size?: number }) {
  return (
    <span className="relative shrink-0 overflow-hidden rounded-xl bg-mist" style={{ width: size, height: size }}>
      {src && <Image src={src} alt="" fill sizes={`${size}px`} className={isPhoto(src) ? "object-cover" : "object-contain p-1"} />}
    </span>
  );
}

export default function AdminPanel() {
  const { user, token, ready, signOut } = useStore();
  const [tab, setTab] = useState<Tab>("resumo");
  const [days, setDays] = useState(30);
  const [data, setData] = useState<Dashboard | null>(null);
  const [err, setErr] = useState<string | null>(null);

  // Esconde o cabeçalho, o rodapé e o assistente da loja: aqui é o app interno.
  useEffect(() => {
    document.body.dataset.admin = "1";
    return () => {
      delete document.body.dataset.admin;
    };
  }, []);

  const load = useCallback(() => {
    if (!token) return;
    api<Dashboard>(`/admin/dashboard/?days=${days}`, { token })
      .then((d) => {
        setData(d);
        setErr(null);
      })
      .catch((e: Error) => setErr(e.message));
  }, [token, days]);
  useEffect(load, [load]);

  if (!ready) return <div className="min-h-screen" />;
  if (!user || !user.is_staff)
    return (
      <div className="flex min-h-screen flex-col items-center justify-center px-6 text-center">
        <p className="display text-5xl">Área restrita</p>
        <p className="mt-3 max-w-sm text-muted">O painel é só para a equipe da loja. Entre com a conta do administrador.</p>
        <Link href="/conta" className="btn mt-8">Entrar</Link>
      </div>
    );

  const hour = new Date().getHours();
  const hello = hour < 12 ? "Bom dia" : hour < 18 ? "Boa tarde" : "Boa noite";

  return (
    <div className="min-h-screen bg-[#f7f6f3] pb-28 md:pb-12">
      {/* Barra superior do app */}
      <header className="sticky top-0 z-40 border-b border-line bg-white/85 backdrop-blur-xl">
        <div className="mx-auto flex h-14 max-w-[1200px] items-center justify-between px-4 md:h-16 md:px-8">
          <div className="flex items-center gap-2">
            <span className="text-[19px] font-semibold tracking-[-0.06em]">essenza</span>
            <span className="rounded-full bg-ink px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-white">Painel</span>
          </div>
          <nav className="hidden gap-1 md:flex">
            {TABS.map(({ id, label, icon: Icon }) => (
              <button key={id} onClick={() => setTab(id)} className={`flex h-10 items-center gap-2 rounded-full px-4 text-[13px] transition ${tab === id ? "bg-ink text-white" : "hover:bg-mist"}`}>
                <Icon size={15} /> {label}
              </button>
            ))}
          </nav>
          <div className="flex items-center gap-1">
            <Link href="/" className="flex h-10 items-center gap-2 rounded-full px-3 text-[13px] hover:bg-mist" aria-label="Ver a loja">
              <Store size={17} /> <span className="hidden sm:inline">Ver loja</span>
            </Link>
            <button onClick={signOut} className="grid h-10 w-10 place-items-center rounded-full hover:bg-mist" aria-label="Sair">
              <LogOut size={17} />
            </button>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-[1200px] px-4 pt-6 md:px-8 md:pt-10">
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div>
            <p className="text-[13px] text-muted">
              {new Date().toLocaleDateString("pt-BR", { weekday: "long", day: "numeric", month: "long" })}
            </p>
            <h1 className="mt-1 text-4xl md:text-5xl">
              <span className="display">{hello}, </span>
              <span className="serif italic">{user.name.split(" ")[0]}.</span>
            </h1>
          </div>
          {(tab === "resumo" || tab === "vendas") && (
            <div className="flex w-fit rounded-full bg-white p-1 ring-1 ring-line">
              {[7, 30, 90].map((d) => (
                <button key={d} onClick={() => setDays(d)} className={`h-9 rounded-full px-4 text-[13px] transition ${days === d ? "bg-ink text-white" : "text-muted"}`}>
                  {d} dias
                </button>
              ))}
            </div>
          )}
        </div>

        {err && <p className="mt-6 rounded-2xl bg-red-50 p-4 text-[14px] text-red-700">{err}</p>}

        <div className="mt-6">
          {tab === "resumo" && (data ? <Resumo d={data} go={setTab} /> : <Skeleton />)}
          {tab === "vendas" && (data ? <Vendas d={data} /> : <Skeleton />)}
          {tab === "pedidos" && <Pedidos token={token} onChange={load} />}
          {tab === "estoque" && <Estoque token={token} onChange={load} />}
        </div>
      </div>

      {/* Abas do app no celular */}
      <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl md:hidden">
        <div className="grid grid-cols-4">
          {TABS.map(({ id, label, icon: Icon }) => (
            <button key={id} onClick={() => { setTab(id); window.scrollTo({ top: 0 }); }} className={`relative flex h-16 flex-col items-center justify-center gap-1 text-[11px] ${tab === id ? "text-ink" : "text-muted"}`}>
              <Icon size={20} strokeWidth={tab === id ? 2.2 : 1.6} />
              {label}
              {id === "pedidos" && data && data.pending > 0 && (
                <span className="absolute right-[calc(50%-20px)] top-2 grid h-4 min-w-4 place-items-center rounded-full bg-ink px-1 text-[9px] text-white">{data.pending}</span>
              )}
            </button>
          ))}
        </div>
      </nav>
    </div>
  );
}

function Skeleton() {
  return (
    <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
      {Array.from({ length: 8 }).map((_, i) => <div key={i} className={`animate-pulse rounded-[24px] bg-white ${i > 3 ? "col-span-2 h-48" : "h-28"}`} />)}
    </div>
  );
}

function Kpis({ d }: { d: Dashboard }) {
  const k = d.kpis;
  const tiles = [
    { label: "Faturamento", value: brl(k.revenue.value), delta: k.revenue.delta, dark: true },
    { label: "Pedidos", value: k.orders.value.toLocaleString("pt-BR"), delta: k.orders.delta },
    { label: "Ticket médio", value: brl(k.avg_ticket.value), delta: k.avg_ticket.delta },
    { label: "Itens por pedido", value: k.items_per_order.value.toLocaleString("pt-BR"), delta: k.items_per_order.delta },
    { label: "Clientes", value: k.customers.value.toLocaleString("pt-BR"), delta: k.customers.delta },
  ];
  return (
    <div className="grid grid-cols-2 gap-3 md:grid-cols-6">
      {tiles.map((t) => (
        <div key={t.label} className={`rounded-[24px] p-4 md:p-5 ${t.dark ? "col-span-2 bg-ink text-white" : "bg-white ring-1 ring-line"}`}>
          <p className={`text-[12px] ${t.dark ? "text-white/60" : "text-muted"}`}>{t.label}</p>
          <p className={`mt-3 font-semibold tracking-tight tabular-nums ${t.dark ? "text-3xl" : "text-xl md:text-2xl"}`}>{t.value}</p>
          <div className={`mt-1 ${t.dark ? "[&_span]:!text-white/70" : ""}`}><Delta v={t.delta} /></div>
        </div>
      ))}
    </div>
  );
}

function SalesChart({ d, height = 200 }: { d: Dashboard; height?: number }) {
  const every = d.days <= 7 ? 1 : d.days <= 30 ? 7 : 15;
  return (
    <BarChart
      height={height}
      every={every}
      data={d.series.map((s) => ({
        label: dayLabel(s.date),
        value: s.revenue,
        tip: [new Date(s.date + "T12:00").toLocaleDateString("pt-BR", { weekday: "short", day: "2-digit", month: "short" }), brl(s.revenue), `${s.orders} pedido${s.orders === 1 ? "" : "s"}`],
      }))}
    />
  );
}

function Insights({ list }: { list: Insight[] }) {
  return (
    <div className="space-y-3">
      {list.map((i) => {
        const Icon = ICONS[i.kind] ?? Star;
        const alert = i.kind === "alert";
        return (
          <div key={i.title} className={`flex gap-3 rounded-2xl p-4 ${alert ? "bg-[#fde8e8]" : "bg-mist"}`}>
            <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-full ${alert ? "bg-[#b42324] text-white" : "bg-ink text-white"}`}>
              <Icon size={16} />
            </span>
            <div>
              <p className="text-[14px] font-semibold leading-snug">{i.title}</p>
              <p className="mt-1 text-[13px] leading-relaxed text-muted">{i.text}</p>
            </div>
          </div>
        );
      })}
    </div>
  );
}

function Resumo({ d, go }: { d: Dashboard; go: (t: Tab) => void }) {
  return (
    <div className="space-y-4">
      <Kpis d={d} />
      <div className="grid gap-4 lg:grid-cols-5">
        <Card title={`Faturamento por dia · ${d.days} dias`} className="lg:col-span-3">
          <SalesChart d={d} />
          <p className="mt-3 text-[12px] text-muted">
            {d.kpis.customers.value} clientes compraram · {d.new_customers} novos cadastros no período
          </p>
        </Card>
        <Card title="Por que vendeu" className="lg:col-span-2" action={<span className="text-[11px] text-muted">análise automática</span>}>
          <Insights list={d.insights.slice(0, 3)} />
        </Card>
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <Card title="Mais vendidos" action={<button onClick={() => go("vendas")} className="text-[12px] underline underline-offset-4">Ver ranking</button>}>
          <ol className="space-y-3">
            {d.top_products.slice(0, 4).map((p, i) => (
              <li key={p.slug} className="flex items-center gap-3">
                <span className="w-4 text-[13px] text-muted">{i + 1}</span>
                <Thumb src={p.image} />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[14px] font-medium">{p.name}</p>
                  <p className="text-[12px] text-muted">{p.brand} · {p.qty} un. · {pct(p.share)}</p>
                </div>
                <span className="text-[13px] font-semibold tabular-nums">{brlShort(p.revenue)}</span>
              </li>
            ))}
          </ol>
        </Card>
        <Card title="Estoque em alerta" action={<button onClick={() => go("estoque")} className="text-[12px] underline underline-offset-4">Gerenciar</button>}>
          {d.stock_alerts.length === 0 ? (
            <p className="text-[14px] text-muted">Tudo em dia.</p>
          ) : (
            <ul className="space-y-3">
              {d.stock_alerts.slice(0, 4).map((s) => (
                <li key={s.slug} className="flex items-center gap-3">
                  <Thumb src={s.image} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[14px] font-medium">{s.name}</p>
                    <p className="text-[12px] text-muted">
                      {s.stock} un. · {s.cover_days !== null ? `acaba em ~${s.cover_days} dias` : "sem vendas recentes"}
                    </p>
                  </div>
                  <StockBadge s={s.status} />
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
      <Card title="Últimos pedidos" action={<button onClick={() => go("pedidos")} className="text-[12px] underline underline-offset-4">{d.pending} para despachar</button>}>
        <ul className="divide-y divide-line">
          {d.recent_orders.map((o) => (
            <li key={o.id} className="flex items-center justify-between gap-3 py-3 text-[14px]">
              <div className="min-w-0">
                <p className="font-medium">#{String(o.id).padStart(5, "0")} · {o.customer}</p>
                <p className="truncate text-[12px] text-muted">{o.items.map((i) => i.product.name).join(", ")}</p>
              </div>
              <div className="text-right">
                <p className="font-semibold tabular-nums">{brl(o.total)}</p>
                <p className="text-[12px] text-muted">{o.status_label}</p>
              </div>
            </li>
          ))}
        </ul>
      </Card>
    </div>
  );
}

function Vendas({ d }: { d: Dashboard }) {
  const best = d.weekdays.reduce((a, b) => (b.value > a.value ? b : a), d.weekdays[0]);
  return (
    <div className="space-y-4">
      <Kpis d={d} />
      <Card title="Faturamento por dia">
        <SalesChart d={d} height={240} />
      </Card>
      <div className="grid gap-4 lg:grid-cols-2">
        <Card title="Ranking de produtos" action={<span className="text-[11px] text-muted">por unidades</span>}>
          <ol className="space-y-4">
            {d.top_products.map((p, i) => (
              <li key={p.slug} className="flex items-center gap-3">
                <span className="w-4 text-[13px] text-muted">{i + 1}</span>
                <Thumb src={p.image} size={40} />
                <div className="min-w-0 flex-1">
                  <div className="flex items-baseline justify-between gap-2 text-[13px]">
                    <span className="truncate font-medium">{p.name}</span>
                    <span className="shrink-0 tabular-nums">{p.qty} un.</span>
                  </div>
                  <div className="mt-1.5 h-1.5 rounded-full bg-mist">
                    <div className="h-full rounded-full bg-ink" style={{ width: `${(p.qty / d.top_products[0].qty) * 100}%` }} />
                  </div>
                  <p className="mt-1 text-[11px] text-muted">{brl(p.revenue)} · {p.orders} pedidos · {pct(p.share)} das unidades</p>
                </div>
              </li>
            ))}
          </ol>
        </Card>
        <Card title="Por que vendeu" action={<span className="text-[11px] text-muted">análise automática</span>}>
          <Insights list={d.insights} />
        </Card>
      </div>
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        <Card title="Família olfativa">
          <BarList rows={d.families.map((f) => ({ label: f.label, value: f.value, sub: pct(f.share) }))} format={brlShort} />
        </Card>
        <Card title="Marca">
          <BarList rows={d.brands.map((f) => ({ label: f.label, value: f.value, sub: pct(f.share) }))} format={brlShort} />
        </Card>
        <Card title="Público">
          <BarList rows={d.genders.map((f) => ({ label: GENDER[f.label] ?? f.label, value: f.value, sub: pct(f.share) }))} format={brlShort} />
        </Card>
        <Card title="Forma de pagamento">
          <BarList rows={d.payments.map((p) => ({ label: p.label, value: p.orders, sub: pct(p.share) }))} format={(v) => `${v} pedidos`} />
        </Card>
        <Card title="Dia da semana" className="md:col-span-2" action={<span className="text-[11px] text-muted">melhor: {best?.label}</span>}>
          <BarChart height={170} data={d.weekdays.map((w) => ({ label: w.label, value: w.value, tip: [w.label, brl(w.value)] }))} />
        </Card>
      </div>
    </div>
  );
}

function Pedidos({ token, onChange }: { token: string | null; onChange: () => void }) {
  const { notify } = useStore();
  const [status, setStatus] = useState("");
  const [res, setRes] = useState<{ counts: Record<string, number>; results: Order[] } | null>(null);
  const load = useCallback(() => {
    api<{ counts: Record<string, number>; results: Order[] }>(`/admin/orders/${status ? `?status=${status}` : ""}`, { token }).then(setRes).catch(() => {});
  }, [status, token]);
  useEffect(load, [load]);

  const move = async (o: Order, to: string) => {
    await api(`/admin/orders/${o.id}/`, { method: "PATCH", token, body: { status: to } });
    notify(`Pedido #${String(o.id).padStart(5, "0")}: ${STATUS.find((s) => s.id === to)?.label}`);
    load();
    onChange();
  };

  const total = res ? Object.values(res.counts).reduce((a, b) => a + b, 0) : 0;
  return (
    <div className="space-y-4">
      <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4">
        <button className="chip bg-white data-[active=true]:bg-ink" data-active={status === ""} onClick={() => setStatus("")}>Todos {total ? `· ${total}` : ""}</button>
        {STATUS.map((s) => (
          <button key={s.id} className="chip bg-white data-[active=true]:bg-ink" data-active={status === s.id} onClick={() => setStatus(s.id)}>
            {s.label} {res?.counts[s.id] ? `· ${res.counts[s.id]}` : ""}
          </button>
        ))}
      </div>
      {!res ? (
        <Skeleton />
      ) : (
        <div className="grid gap-3 lg:grid-cols-2">
          {res.results.map((o) => (
            <div key={o.id} className="rounded-[24px] border border-line bg-white p-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="font-semibold">#{String(o.id).padStart(5, "0")} · {o.customer}</p>
                  <p className="text-[12px] text-muted">
                    {new Date(o.created_at).toLocaleString("pt-BR", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" })}
                    {o.address?.cidade && ` · ${o.address.cidade}/${o.address.uf}`} · {o.payment_method === "pix" ? "Pix" : "Cartão"}
                    {o.coupon_code && ` · ${o.coupon_code}`}
                  </p>
                </div>
                <p className="text-lg font-semibold tabular-nums">{brl(o.total)}</p>
              </div>
              <div className="no-scrollbar mt-3 flex gap-2 overflow-x-auto">
                {o.items.map((it) => (
                  <span key={it.product.slug} className="flex shrink-0 items-center gap-2 rounded-xl bg-mist p-1.5 pr-3 text-[12px]">
                    <Thumb src={it.product.images[0]} size={32} /> {it.quantity}x {it.product.name}
                  </span>
                ))}
              </div>
              <div className="mt-4 flex items-center justify-between gap-2">
                <select
                  value={o.status}
                  onChange={(e) => move(o, e.target.value)}
                  className="h-10 rounded-full border border-line bg-white px-3 text-[13px]"
                  aria-label="Status do pedido"
                >
                  {STATUS.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
                </select>
                {NEXT[o.status] && (
                  <button onClick={() => move(o, NEXT[o.status])} className="btn h-10 px-4 text-[13px]">
                    Marcar como {STATUS.find((s) => s.id === NEXT[o.status])?.label.toLowerCase()}
                  </button>
                )}
              </div>
            </div>
          ))}
          {res.results.length === 0 && <p className="text-muted">Nenhum pedido com esse status.</p>}
        </div>
      )}
    </div>
  );
}

function Estoque({ token, onChange }: { token: string | null; onChange: () => void }) {
  const { notify } = useStore();
  const [list, setList] = useState<AdminProduct[] | null>(null);
  const [q, setQ] = useState("");
  const [only, setOnly] = useState(false);
  useEffect(() => {
    api<AdminProduct[]>("/admin/products/", { token }).then(setList).catch(() => {});
  }, [token]);

  const rows = useMemo(() => {
    if (!list) return [];
    return list
      .map((p) => {
        const perDay = p.sold_30d / 30;
        const cover = perDay ? Math.round(p.stock / perDay) : null;
        const status: StockRow["status"] =
          p.stock <= 5 || (cover !== null && cover <= 7) ? "critico" : p.stock <= 12 || (cover !== null && cover <= 15) ? "atencao" : "ok";
        return { ...p, cover, status };
      })
      .filter((p) => (!only || p.status !== "ok") && `${p.name} ${p.brand}`.toLowerCase().includes(q.toLowerCase()))
      .sort((a, b) => (a.cover ?? 9999) - (b.cover ?? 9999));
  }, [list, q, only]);

  const save = async (slug: string, body: Partial<AdminProduct>) => {
    const r = await api<{ stock: number; price: number; old_price: number | null }>(`/admin/products/${slug}/`, { method: "PATCH", token, body });
    setList((l) => l?.map((p) => (p.slug === slug ? { ...p, ...r } : p)) ?? null);
    onChange();
    return r;
  };

  const units = list?.reduce((s, p) => s + p.stock, 0) ?? 0;
  const value = list?.reduce((s, p) => s + p.stock * p.price, 0) ?? 0;
  const crit = rows.filter((r) => r.status === "critico").length;

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-3 gap-3">
        <div className="rounded-[24px] bg-white p-4 ring-1 ring-line"><p className="text-[12px] text-muted">Unidades</p><p className="mt-2 text-xl font-semibold tabular-nums">{units}</p></div>
        <div className="rounded-[24px] bg-white p-4 ring-1 ring-line"><p className="text-[12px] text-muted">Valor em estoque</p><p className="mt-2 whitespace-nowrap text-base font-semibold tabular-nums sm:text-xl">{brlShort(value)}</p></div>
        <div className="rounded-[24px] bg-[#fde8e8] p-4"><p className="flex items-center gap-1 text-[12px] text-[#b42324]"><AlertTriangle size={12} /> Críticos</p><p className="mt-2 text-xl font-semibold text-[#b42324] tabular-nums">{crit}</p></div>
      </div>
      <div className="flex gap-2">
        <div className="relative flex-1">
          <Search size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-muted" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar produto" className="field h-11 rounded-full pl-11" aria-label="Buscar produto" />
        </div>
        <button className="chip bg-white data-[active=true]:bg-ink" data-active={only} onClick={() => setOnly((v) => !v)}>Só alertas</button>
      </div>
      {!list ? (
        <Skeleton />
      ) : (
        <ul className="grid gap-3 lg:grid-cols-2">
          {rows.map((p) => (
            <StockItem key={p.slug} p={p} onSave={async (body) => {
              await save(p.slug, body);
              notify(`${p.name} atualizado`);
            }} />
          ))}
        </ul>
      )}
    </div>
  );
}

function StockItem({ p, onSave }: { p: AdminProduct & { cover: number | null; status: StockRow["status"] }; onSave: (b: Partial<AdminProduct>) => Promise<void> }) {
  const [stock, setStock] = useState(p.stock);
  const [price, setPrice] = useState(p.price.toFixed(2).replace(".", ","));
  const dirty = stock !== p.stock || Number(price.replace(",", ".")) !== p.price;
  return (
    <li className="rounded-[24px] border border-line bg-white p-4">
      <div className="flex items-center gap-3">
        <Thumb src={p.image} size={52} />
        <div className="min-w-0 flex-1">
          <p className="truncate text-[14px] font-medium">{p.name}</p>
          <p className="text-[12px] text-muted">
            {p.brand} · {p.sold_30d} vendidos em 30 dias · {p.cover !== null ? `~${p.cover} dias de estoque` : "sem giro"}
          </p>
        </div>
        <StockBadge s={p.status} />
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-2">
        <div className="flex items-center rounded-full border border-line">
          <button onClick={() => setStock((s) => Math.max(0, s - 1))} className="grid h-10 w-10 place-items-center" aria-label="Diminuir estoque"><Minus size={15} /></button>
          <input value={stock} onChange={(e) => setStock(Math.max(0, Number(e.target.value.replace(/\D/g, "")) || 0))} inputMode="numeric" className="w-12 bg-transparent text-center text-[15px] font-semibold outline-none" aria-label="Estoque" />
          <button onClick={() => setStock((s) => s + 1)} className="grid h-10 w-10 place-items-center" aria-label="Aumentar estoque"><Plus size={15} /></button>
        </div>
        <button onClick={() => setStock((s) => s + 12)} className="chip h-10">+12 (caixa)</button>
        <label className="flex h-10 items-center gap-1 rounded-full border border-line px-3 text-[13px]">
          R$ <input value={price} onChange={(e) => setPrice(e.target.value)} inputMode="decimal" className="w-16 bg-transparent outline-none" aria-label="Preço" />
        </label>
        <button
          disabled={!dirty}
          onClick={() => onSave({ stock, price: Number(price.replace(",", ".")) })}
          className="btn ml-auto h-10 px-5 text-[13px]"
        >
          Salvar
        </button>
      </div>
    </li>
  );
}
