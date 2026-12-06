import portrait from "@/assets/brenn-copperhand.jpg";

export function BrennPortrait({ className }: { className: string }) {
  return (
    <img
      src={portrait}
      alt=""
      width={640}
      height={640}
      className={`shrink-0 rounded-lg border border-amber-900/60 object-cover ${className}`}
    />
  );
}
