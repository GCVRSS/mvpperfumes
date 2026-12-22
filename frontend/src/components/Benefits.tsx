import { BadgeCheck, CreditCard, Gift, Truck } from "lucide-react";

const ITEMS = [
  { icon: BadgeCheck, t: "100% originais", d: "Importados de distribuidores oficiais, com nota fiscal." },
  { icon: Truck, t: "Frete grátis", d: "Em compras acima de R$ 299 para todo o Brasil." },
  { icon: CreditCard, t: "10x sem juros", d: "Ou 5% de desconto pagando no Pix." },
  { icon: Gift, t: "Embalagem presente", d: "Caixa preta com laço e cartão escrito à mão." },
];

export default function Benefits() {
  return (
    <section className="mx-auto grid max-w-[1600px] gap-px overflow-hidden border-y border-line bg-line md:grid-cols-4">
      {ITEMS.map(({ icon: Icon, t, d }) => (
        <div key={t} className="group bg-white p-8 transition-colors duration-500 hover:bg-ink hover:text-white md:p-10">
          <Icon size={26} strokeWidth={1.4} className="transition-transform duration-500 group-hover:-translate-y-1" />
          <p className="mt-10 text-xl font-medium tracking-tight">{t}</p>
          <p className="mt-2 text-[14px] leading-relaxed opacity-60">{d}</p>
        </div>
      ))}
    </section>
  );
}
