import Hero from "@/components/Hero";
import ProductGrid from "@/components/ProductGrid";
import BrandStrip from "@/components/BrandStrip";
import Families from "@/components/Families";
import Editorial from "@/components/Editorial";
import Benefits from "@/components/Benefits";

export default function Home() {
  return (
    <>
      <Hero />
      <ProductGrid />
      <BrandStrip />
      <Families />
      <Editorial />
      <Benefits />
    </>
  );
}
