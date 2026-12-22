import type { Metadata } from "next";
import { Inter_Tight, Instrument_Serif } from "next/font/google";
import "./globals.css";
import { StoreProvider } from "@/lib/store";
import SmoothScroll from "@/components/SmoothScroll";
import Header from "@/components/Header";
import CartDrawer from "@/components/CartDrawer";
import Assistant from "@/components/Assistant";
import Toast from "@/components/Toast";
import Footer from "@/components/Footer";

const inter = Inter_Tight({ variable: "--font-inter", subsets: ["latin"], weight: ["300", "400", "500", "600", "700"] });
const serif = Instrument_Serif({ variable: "--font-instrument", subsets: ["latin"], weight: "400", style: ["normal", "italic"] });

export const metadata: Metadata = {
  title: "Essenza Perfumes · Perfumaria árabe e importada",
  description: "Perfumes árabes e importados originais. Lattafa, Afnan, Armaf e mais, com frete grátis e 10x sem juros.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="pt-BR" className={`${inter.variable} ${serif.variable} antialiased`}>
      <body className="min-h-screen">
        <StoreProvider>
          <SmoothScroll />
          <Header />
          <main>{children}</main>
          <Footer />
          <CartDrawer />
          <Assistant />
          <Toast />
        </StoreProvider>
      </body>
    </html>
  );
}
