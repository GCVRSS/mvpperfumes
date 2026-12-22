"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { api, type Product, type User } from "./api";

type CartItem = { product: Product; quantity: number };

type Store = {
  cart: CartItem[];
  cartOpen: boolean;
  setCartOpen: (v: boolean) => void;
  add: (p: Product, qty?: number) => void;
  setQty: (slug: string, qty: number) => void;
  remove: (slug: string) => void;
  clear: () => void;
  subtotal: number;
  count: number;
  user: User | null;
  token: string | null;
  ready: boolean;
  signIn: (token: string, user: User) => void;
  signOut: () => void;
  favorites: string[];
  toggleFavorite: (slug: string) => Promise<boolean>;
  assistantOpen: boolean;
  setAssistantOpen: (v: boolean) => void;
  toast: string | null;
  notify: (msg: string) => void;
};

const Ctx = createContext<Store | null>(null);

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [cart, setCart] = useState<CartItem[]>([]);
  const [cartOpen, setCartOpen] = useState(false);
  const [assistantOpen, setAssistantOpen] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [favorites, setFavorites] = useState<string[]>([]);
  const [ready, setReady] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  // Só grava no navegador depois de ler o que já estava salvo.
  const [hydrated, setHydrated] = useState(false);

  // Lê o que ficou salvo no navegador depois da hidratação, para o HTML do servidor e do cliente baterem.
  /* eslint-disable react-hooks/set-state-in-effect */
  useEffect(() => {
    setHydrated(true);
    try {
      const c = localStorage.getItem("essenza:cart");
      if (c) setCart(JSON.parse(c));
      const favs = localStorage.getItem("essenza:favs");
      if (favs) setFavorites(JSON.parse(favs));
      const t = localStorage.getItem("essenza:token");
      if (t) {
        setToken(t);
        api<User>("/auth/me/", { token: t })
          .then((u) => {
            setUser(u);
            if (u.favorites) setFavorites(u.favorites);
          })
          .catch(() => {
            localStorage.removeItem("essenza:token");
            setToken(null);
          })
          .finally(() => setReady(true));
        return;
      }
    } catch {}
    setReady(true);
  }, []);
  /* eslint-enable react-hooks/set-state-in-effect */

  useEffect(() => {
    if (hydrated) localStorage.setItem("essenza:cart", JSON.stringify(cart));
  }, [cart, hydrated]);
  useEffect(() => {
    if (hydrated) localStorage.setItem("essenza:favs", JSON.stringify(favorites));
  }, [favorites, hydrated]);

  const notify = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast((t) => (t === msg ? null : t)), 2600);
  }, []);

  const add = useCallback(
    (p: Product, qty = 1) => {
      setCart((c) => {
        const found = c.find((i) => i.product.slug === p.slug);
        if (found) return c.map((i) => (i.product.slug === p.slug ? { ...i, quantity: i.quantity + qty } : i));
        return [...c, { product: p, quantity: qty }];
      });
      setCartOpen(true);
    },
    [],
  );
  const setQty = useCallback((slug: string, qty: number) => {
    setCart((c) => (qty <= 0 ? c.filter((i) => i.product.slug !== slug) : c.map((i) => (i.product.slug === slug ? { ...i, quantity: qty } : i))));
  }, []);
  const remove = useCallback((slug: string) => setCart((c) => c.filter((i) => i.product.slug !== slug)), []);
  const clear = useCallback(() => setCart([]), []);

  const signIn = useCallback((t: string, u: User) => {
    localStorage.setItem("essenza:token", t);
    setToken(t);
    setUser(u);
    if (u.favorites) setFavorites(u.favorites);
  }, []);
  const signOut = useCallback(() => {
    if (token) api("/auth/logout/", { method: "POST", token }).catch(() => {});
    localStorage.removeItem("essenza:token");
    setToken(null);
    setUser(null);
  }, [token]);

  const toggleFavorite = useCallback(
    async (slug: string) => {
      const on = !favorites.includes(slug);
      setFavorites((f) => (on ? [...f, slug] : f.filter((s) => s !== slug)));
      if (token) api(`/favorites/${slug}/`, { method: "POST", token }).catch(() => {});
      return on;
    },
    [favorites, token],
  );

  const value = useMemo<Store>(() => {
    const subtotal = cart.reduce((s, i) => s + i.product.price * i.quantity, 0);
    const count = cart.reduce((s, i) => s + i.quantity, 0);
    return {
      cart, cartOpen, setCartOpen, add, setQty, remove, clear, subtotal, count,
      user, token, ready, signIn, signOut, favorites, toggleFavorite,
      assistantOpen, setAssistantOpen, toast, notify,
    };
  }, [cart, cartOpen, add, setQty, remove, clear, user, token, ready, signIn, signOut, favorites, toggleFavorite, assistantOpen, toast, notify]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useStore() {
  const c = useContext(Ctx);
  if (!c) throw new Error("useStore fora do StoreProvider");
  return c;
}
