"use client";

import { useEffect, useState } from "react";
import { api, type Product } from "./api";

let cache: Product[] | null = null;

export function useProducts() {
  const [products, setProducts] = useState<Product[] | null>(cache);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    if (cache) return;
    api<Product[]>("/products/")
      .then((p) => {
        cache = p;
        setProducts(p);
      })
      .catch((e: Error) => setError(e.message));
  }, []);
  return { products, error };
}
