import portrait from "@/assets/brenn-copperhand.jpg";
import { SceneEffects, SceneFlame } from "./SceneEffects";

export function BrennPortrait({ className, animateFire = false }: { className: string; animateFire?: boolean }) {
  if (animateFire) return (
    <div className={`relative aspect-square shrink-0 overflow-hidden rounded-lg border border-amber-900/60 ${className}`}>
      <img src={portrait} alt="" width={640} height={640} className="block h-full w-full object-cover" />
      <SceneEffects>
        <span className="scene-fireplace-glow" />
        <SceneFlame location="fireplace" />
      </SceneEffects>
    </div>
  );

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
