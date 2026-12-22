export const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://127.0.0.1:8000/api";

export type Product = {
  id: number;
  slug: string;
  name: string;
  brand: string;
  gender: "masculino" | "feminino" | "unissex";
  family: string;
  concentration: string;
  volume_ml: number;
  price: number;
  old_price: number | null;
  on_sale: boolean;
  discount: number;
  tagline: string;
  description: string;
  notes_top: string[];
  notes_heart: string[];
  notes_base: string[];
  occasions: string[];
  images: string[];
  rating: number;
  reviews: number;
  stock: number;
  is_new: boolean;
  is_bestseller: boolean;
  related?: Product[];
};

export type User = { id: number; name: string; email: string; date_joined: string; is_staff?: boolean; favorites?: string[] };

export type Order = {
  id: number;
  status: string;
  status_label: string;
  total: number;
  subtotal: number;
  discount: number;
  coupon_code: string;
  customer?: string;
  shipping: number;
  payment_method: string;
  address: Record<string, string>;
  created_at: string;
  items: { product: Product; quantity: number; unit_price: number }[];
};

export type Coupon = {
  code: string;
  description: string;
  percent: number;
  min_total: number;
  expires_at: string | null;
  personal: boolean;
  available?: boolean;
};

export type Loyalty = {
  earned: number;
  available: number;
  spent: number;
  tier: string;
  next_tier: string | null;
  to_next: number;
  progress: number;
  tiers: { name: string; min: number; perks: string[] }[];
  redeem_points: number;
  redeem_percent: number;
  history: { label: string; points: number; date: string }[];
};

export class ApiError extends Error {}

export async function api<T>(path: string, opts: { method?: string; body?: unknown; token?: string | null } = {}): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`${API_URL}${path}`, {
      method: opts.method ?? "GET",
      headers: {
        "Content-Type": "application/json",
        ...(opts.token ? { Authorization: `Token ${opts.token}` } : {}),
      },
      body: opts.body ? JSON.stringify(opts.body) : undefined,
    });
  } catch {
    throw new ApiError("Não foi possível falar com o servidor. Confira se o back-end está rodando.");
  }
  if (res.status === 204) return undefined as T;
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const msg =
      data.detail ??
      Object.values(data as Record<string, string[]>)
        .flat()
        .join(" ") ??
      "Algo deu errado.";
    throw new ApiError(String(msg));
  }
  return data as T;
}

/** Fotos de ambiente ocupam o card inteiro; frascos recortados ficam centralizados. */
export const isPhoto = (src: string) => src.includes("-photo");
export const imgClass = (src: string, pad = "p-6 md:p-8") =>
  isPhoto(src) ? "object-cover" : `object-contain ${pad} drop-shadow-[0_24px_30px_rgba(0,0,0,0.14)]`;

export const brl = (v: number) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
export const pix = (v: number) => v * 0.95;
