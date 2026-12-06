import type { ReactNode } from "react";
import roomImage from "@/assets/hall-room.jpg";
import { SceneEffects, SceneFlame } from "@/components/game/SceneEffects";

export function HallRoomArtwork({ className, zoom = false, children }: {
  className: string;
  zoom?: boolean;
  children?: ReactNode;
}) {
  return (
    <div className={`relative w-full overflow-hidden bg-stone-900 ${className}`}>
      <div className={`absolute left-0 top-1/2 aspect-[4/3] w-full -translate-y-1/2 origin-[69%_40%] ${zoom ? "scale-110" : ""}`}>
        <img src={roomImage} alt="" width={1448} height={1086} className="h-full w-full object-cover" />
        <SceneEffects>
          <span className="scene-room-glow">
            <span className="scene-lamp-glow" />
            <span className="scene-mirror-glow" />
          </span>
          <SceneFlame location="lamp" />
          <span className="scene-window"><span className="scene-window-shadow" /></span>
        </SceneEffects>
        {children}
      </div>
    </div>
  );
}
