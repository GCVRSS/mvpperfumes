export default function Logo({ className = "" }: { className?: string }) {
  return (
    <span className={`inline-flex items-baseline gap-1.5 ${className}`}>
      <span className="text-[22px] font-semibold tracking-[-0.06em]">essenza</span>
      <span className="serif text-[15px] italic opacity-70">perfumes</span>
    </span>
  );
}
