"use client";

import { useEffect, useRef, useState } from "react";

/** Largura do elemento, para o SVG desenhar em pixels reais (texto sem distorção). */
function useWidth<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [w, setW] = useState(0);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setW(e.contentRect.width));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, w] as const;
}

export const brlShort = (v: number) =>
  v >= 1000 ? `R$ ${(v / 1000).toLocaleString("pt-BR", { maximumFractionDigits: 1 })} mil` : `R$ ${Math.round(v)}`;

function niceMax(v: number) {
  if (v <= 0) return 1;
  const p = Math.pow(10, Math.floor(Math.log10(v)));
  const n = v / p;
  return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10) * p;
}

type Bar = { label: string; value: number; tip: string[] };

/** Colunas de uma série só, com linhas de grade discretas e dica ao tocar ou passar o mouse. */
export function BarChart({ data, height = 200, every = 1, format = brlShort }: { data: Bar[]; height?: number; every?: number; format?: (v: number) => string }) {
  const [ref, width] = useWidth<HTMLDivElement>();
  const [hover, setHover] = useState<number | null>(null);
  const left = 66;
  const bottom = 22;
  const top = 8;
  const plotW = Math.max(0, width - left);
  const plotH = height - bottom - top;
  const max = niceMax(Math.max(...data.map((d) => d.value), 0));
  const band = data.length ? plotW / data.length : 0;
  const gap = band > 8 ? 2 : 1;
  const bw = Math.max(1, band - gap);
  const ticks = [0, max / 2, max];

  const pick = (clientX: number, rect: DOMRect) => {
    const i = Math.floor((clientX - rect.left - left) / band);
    setHover(i >= 0 && i < data.length ? i : null);
  };

  return (
    <div ref={ref} className="relative select-none" style={{ height }}>
      {width > 0 && (
        <svg width={width} height={height} className="block touch-pan-y" role="img" aria-label="Gráfico de colunas"
          onPointerMove={(e) => pick(e.clientX, e.currentTarget.getBoundingClientRect())}
          onPointerDown={(e) => pick(e.clientX, e.currentTarget.getBoundingClientRect())}
          onPointerLeave={() => setHover(null)}
        >
          {ticks.map((t) => {
            const y = top + plotH - (t / max) * plotH;
            return (
              <g key={t}>
                <line x1={left} x2={width} y1={y} y2={y} stroke="#ecebe7" strokeWidth={1} />
                <text x={left - 8} y={y + 4} textAnchor="end" fontSize={11} fill="#6f6c66">{format(t)}</text>
              </g>
            );
          })}
          {data.map((d, i) => {
            const h = Math.max(d.value > 0 ? 2 : 0, (d.value / max) * plotH);
            const x = left + i * band + gap / 2;
            const y = top + plotH - h;
            const r = Math.min(4, bw / 2, h);
            return (
              <path
                key={i}
                d={`M${x},${top + plotH} V${y + r} Q${x},${y} ${x + r},${y} H${x + bw - r} Q${x + bw},${y} ${x + bw},${y + r} V${top + plotH} Z`}
                fill="#0b0b0b"
                opacity={hover === null || hover === i ? 1 : 0.3}
              />
            );
          })}
          {data.map((d, i) =>
            i % every === 0 ? (
              <text key={i} x={left + i * band + band / 2} y={height - 6} textAnchor="middle" fontSize={11} fill="#6f6c66">{d.label}</text>
            ) : null,
          )}
        </svg>
      )}
      {hover !== null && data[hover] && (
        <div
          className="pointer-events-none absolute top-0 z-10 min-w-[130px] -translate-x-1/2 rounded-xl bg-ink px-3 py-2 text-[12px] text-white shadow-xl"
          style={{ left: Math.min(Math.max(left + hover * band + band / 2, 70), width - 70) }}
        >
          {data[hover].tip.map((t, i) => (
            <p key={i} className={i === 0 ? "text-white/60" : "font-medium"}>{t}</p>
          ))}
        </div>
      )}
    </div>
  );
}

/** Lista de barras horizontais (ranking ou participação). */
export function BarList({ rows, format }: { rows: { label: string; value: number; sub?: string }[]; format: (v: number) => string }) {
  const max = Math.max(...rows.map((r) => r.value), 1);
  return (
    <ul className="space-y-3">
      {rows.map((r) => (
        <li key={r.label} className="group">
          <div className="mb-1 flex items-baseline justify-between gap-3 text-[13px]">
            <span className="truncate">{r.label}</span>
            <span className="shrink-0 font-medium tabular-nums">{format(r.value)}{r.sub && <span className="ml-1 font-normal text-muted">{r.sub}</span>}</span>
          </div>
          <div className="h-2 rounded-full bg-mist">
            <div className="h-full rounded-full bg-ink transition-all duration-700 group-hover:bg-gold" style={{ width: `${(r.value / max) * 100}%` }} />
          </div>
        </li>
      ))}
    </ul>
  );
}
