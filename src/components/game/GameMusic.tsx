import { createContext, useCallback, useContext, useEffect, useRef, useState, type MouseEvent, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Volume2, VolumeX } from "lucide-react";
import hallUrl from "@/assets/hall-theme.m4a?url";
import exploreUrl from "@/assets/exploration-theme.m4a?url";
import battleUrl from "@/assets/combat-theme.m4a?url";
import choiceUrl from "@/assets/choice-click.wav?url";

const tracks = {
  hall: { url: hallUrl, volume: 0.18 },
  explore: { url: exploreUrl, volume: 0.17 },
  battle: { url: battleUrl, volume: 0.14 },
};
type Track = keyof typeof tracks;
type TrackStatus = "idle" | "loading" | "ready" | "error";

// All exported tracks include cyclic guard samples for the AAC decoder.
const decoderPadding = 0.12;
const crossfade = 0.65;
const muteFade = 0.12;

type Clip = {
  node: AudioBufferSourceNode;
  gain: GainNode;
  offset: number;
  startedAt: number;
  stopTimer?: number;
};
type Player = {
  context: AudioContext;
  buffers: Map<Track, Promise<AudioBuffer>>;
  clips: Map<Track, Clip>;
  offsets: Map<Track, number>;
  click?: Promise<AudioBuffer>;
  lastClick?: number;
};

const GameMusic = createContext<{
  enabled: boolean;
  status: TrackStatus;
  toggle: () => void;
  enter: (track: Track) => () => void;
} | null>(null);

function loadBuffer(player: Player, track: Track) {
  const existing = player.buffers.get(track);
  if (existing) return existing;

  const loading = fetch(tracks[track].url).then(response => {
    if (!response.ok) throw new Error("Music download failed");
    return response.arrayBuffer();
  }).then(bytes => player.context.decodeAudioData(bytes)).catch(error => {
    player.buffers.delete(track);
    throw error;
  });
  player.buffers.set(track, loading);
  return loading;
}

function fade(clip: Clip, context: AudioContext, value: number, duration: number) {
  const current = clip.gain.gain.value;
  const now = context.currentTime;
  clip.gain.gain.cancelScheduledValues(now);
  clip.gain.gain.setValueAtTime(current, now);
  clip.gain.gain.linearRampToValueAtTime(value, now + duration);
}

function stopClip(player: Player, track: Track, clip: Clip, duration: number) {
  window.clearTimeout(clip.stopTimer);
  fade(clip, player.context, 0, duration);
  clip.stopTimer = window.setTimeout(() => {
    const length = clip.node.loopEnd - clip.node.loopStart;
    player.offsets.set(track, (clip.offset + player.context.currentTime - clip.startedAt) % length);
    clip.node.stop();
    clip.node.disconnect();
    clip.gain.disconnect();
    player.clips.delete(track);
  }, duration * 1000);
}

function playLoop(player: Player, track: Track, buffer: AudioBuffer) {
  const { context } = player;
  const existing = player.clips.get(track);
  if (existing) {
    window.clearTimeout(existing.stopTimer);
    existing.stopTimer = undefined;
    fade(existing, context, tracks[track].volume, crossfade);
    return;
  }

  const node = context.createBufferSource();
  const gain = context.createGain();
  gain.gain.value = 0;
  node.buffer = buffer;
  node.loop = true;
  node.loopStart = decoderPadding;
  node.loopEnd = buffer.duration - decoderPadding;
  node.connect(gain);
  gain.connect(context.destination);
  const offset = player.offsets.get(track) ?? 0;
  const clip = { node, gain, offset, startedAt: context.currentTime };
  player.clips.set(track, clip);
  node.start(0, node.loopStart + offset);
  fade(clip, context, tracks[track].volume, crossfade);
}

function loadChoice(player: Player) {
  return player.click ??= fetch(choiceUrl).then(response => {
    if (!response.ok) throw new Error("Choice sound download failed");
    return response.arrayBuffer();
  }).then(bytes => player.context.decodeAudioData(bytes)).catch(error => {
    player.click = undefined;
    throw error;
  });
}

export function GameMusicProvider({ children }: { children: ReactNode }) {
  const [scenes, setScenes] = useState<{ id: symbol; track: Track }[]>([]);
  const [enabled, setEnabled] = useState(false);
  const [status, setStatus] = useState<TrackStatus>("idle");
  const [visible, setVisible] = useState(true);
  const player = useRef<Player | null>(null);
  const choiceSoundActive = useRef(false);
  const scene = scenes.at(-1);
  const track = scene?.track;
  const activeTrack = useRef<Track | undefined>(track);
  useEffect(() => { activeTrack.current = track; }, [track]);
  const enter = useCallback((track: Track) => {
    const id = Symbol();
    setScenes(current => [...current, { id, track }]);
    return () => setScenes(current => current.filter(scene => scene.id !== id));
  }, []);

  useEffect(() => {
    function onVisibility() {
      if (document.hidden) choiceSoundActive.current = false;
      setVisible(!document.hidden);
    }
    onVisibility();
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      const current = player.current;
      player.current = null;
      if (!current) return;
      for (const clip of current.clips.values()) window.clearTimeout(clip.stopTimer);
      void current.context.close().catch(() => {});
    };
  }, []);

  useEffect(() => {
    choiceSoundActive.current = enabled && visible;
    const current = player.current;
    if (!current) return;
    if (!enabled || !visible || !track) {
      for (const [playing, clip] of current.clips) stopClip(current, playing, clip, muteFade);
      const timer = window.setTimeout(() => void current.context.suspend().catch(() => {}), muteFade * 1000 + 20);
      return () => window.clearTimeout(timer);
    }

    let cancelled = false;
    setStatus("loading");
    void Promise.all([current.context.resume(), loadBuffer(current, track)]).then(([, buffer]) => {
      if (cancelled) return;
      for (const [playing, clip] of current.clips) {
        if (playing !== track) stopClip(current, playing, clip, crossfade);
      }
      playLoop(current, track, buffer);
      setStatus("ready");
      if (track === "explore") void loadBuffer(current, "battle").catch(() => {});
    }).catch(() => {
      if (cancelled) return;
      setEnabled(false);
      setStatus("error");
    });
    return () => { cancelled = true; };
  }, [enabled, track, visible]);

  function toggle() {
    if (enabled) {
      choiceSoundActive.current = false;
      setEnabled(false);
      setStatus("idle");
      return;
    }

    try {
      if (!player.current) {
        player.current = { context: new AudioContext(), buffers: new Map(), clips: new Map(), offsets: new Map() };
      }
      // Unlock the audio context inside the click gesture.
      void player.current.context.resume().catch(() => {});
      void loadChoice(player.current).catch(() => {});
      setStatus("loading");
      setEnabled(true);
    } catch {
      setStatus("error");
    }
  }

  function handleChoiceClick(event: MouseEvent<HTMLDivElement>) {
    const current = player.current;
    if (!current || !enabled || !visible || !(event.target instanceof Element)
      || !event.target.closest("button[data-choice-sound]:enabled")) return;
    const pressedAt = performance.now();
    if (current.lastClick !== undefined && pressedAt - current.lastClick < 55) return;
    current.lastClick = pressedAt;

    const { context } = current;
    const ready = context.state === "running" ? Promise.resolve() : context.resume();
    void Promise.all([ready, loadChoice(current)]).then(([, buffer]) => {
      if (player.current !== current || !choiceSoundActive.current || current.lastClick !== pressedAt) return;

      const node = context.createBufferSource();
      const gain = context.createGain();
      gain.gain.value = 0.26;
      node.buffer = buffer;
      node.connect(gain);
      gain.connect(context.destination);
      node.onended = () => {
        node.disconnect();
        gain.disconnect();
        if (player.current === current && !activeTrack.current && current.lastClick === pressedAt) {
          void context.suspend().catch(() => {});
        }
      };
      node.start();
    }).catch(() => {});
  }

  return (
    <GameMusic.Provider value={{ enabled, status, toggle, enter }}>
      <div className="contents" onClickCapture={handleChoiceClick}>{children}</div>
    </GameMusic.Provider>
  );
}

export function useMusicScene(track?: Track) {
  const enter = useContext(GameMusic)?.enter;
  useEffect(() => track ? enter?.(track) : undefined, [enter, track]);
}

export function GameMusicToggle() {
  const music = useContext(GameMusic);
  const { t } = useTranslation();
  if (!music) return null;
  const Icon = music.enabled ? Volume2 : VolumeX;

  return (
    <div className="relative">
      <button type="button" onClick={music.toggle} aria-pressed={music.enabled} aria-busy={music.status === "loading"}
        aria-label={t("hallMusic.label")}
        className="grid size-9 place-items-center rounded-full border border-stone-700 bg-stone-900/80 text-stone-300 hover:border-amber-700 focus-visible:outline-amber-500 aria-pressed:border-amber-700 aria-pressed:text-amber-200 pointer-coarse:size-11">
        <Icon aria-hidden="true" className="size-4" />
      </button>
      {music.status === "error" && <p role="status" className="absolute right-0 top-full z-10 mt-1 w-max max-w-40 rounded bg-stone-950 px-2 py-1 text-xs text-amber-100">{t("hallMusic.error")}</p>}
    </div>
  );
}
