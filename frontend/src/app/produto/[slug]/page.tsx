import { Suspense } from "react";
import ProductView from "@/components/ProductView";

export default function ProductPage({ params }: { params: Promise<{ slug: string }> }) {
  return (
    <Suspense fallback={<div className="min-h-screen" />}>
      <ProductView params={params} />
    </Suspense>
  );
}
