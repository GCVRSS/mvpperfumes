"use client";

import { useStore } from "@/lib/store";

export default function Toast() {
  const { toast } = useStore();
  return (
    <div
      aria-live="polite"
      className={`fixed left-1/2 top-24 z-[80] -translate-x-1/2 rounded-full bg-ink px-5 py-3 text-sm text-white shadow-2xl transition-all duration-500 ${
        toast ? "translate-y-0 opacity-100" : "-translate-y-4 opacity-0 pointer-events-none"
      }`}
    >
      {toast}
    </div>
  );
}
