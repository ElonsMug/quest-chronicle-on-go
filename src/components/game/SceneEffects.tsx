import { useEffect, useRef, type CSSProperties, type ReactNode } from "react";

export function SceneEffects({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const layer = ref.current;
    if (!layer) return;

    let inView = !("IntersectionObserver" in window);
    function syncPlayback() {
      layer?.toggleAttribute("data-scene-visible", inView && !document.hidden);
    }

    syncPlayback();
    document.addEventListener("visibilitychange", syncPlayback);
    const observer = "IntersectionObserver" in window ? new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
      syncPlayback();
    }) : null;
    observer?.observe(layer);

    return () => {
      observer?.disconnect();
      document.removeEventListener("visibilitychange", syncPlayback);
    };
  }, []);

  return <div ref={ref} aria-hidden="true" className="scene-effects">{children}</div>;
}

export function SceneFlame({ location, style }: {
  location: "lamp" | "fireplace" | "hall-hearth" | "hall-lantern" | "hall-candle";
  style?: CSSProperties;
}) {
  return (
    <span className={`scene-flame scene-flame--${location}`} style={style}>
      <span className="scene-flame-tongue scene-flame-tongue--left" />
      <span className="scene-flame-tongue scene-flame-tongue--right" />
      <span className="scene-flame-tongue scene-flame-tongue--core" />
    </span>
  );
}
