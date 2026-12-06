import type { Arc } from "./arcs";

export type HallCompletion = {
  arcId: string;
  templateId: string;
  kind: NonNullable<Arc["ending"]>["kind"];
  epilogue: string;
};

export function hallCompletion(arc: Arc | null): HallCompletion | null {
  if (!arc?.completed) return null;
  return {
    arcId: arc.id,
    templateId: arc.templateId,
    kind: arc.ending?.kind ?? "victory",
    epilogue: arc.ending?.epilogue ?? "",
  };
}

export function readHallCompletion(value: unknown): HallCompletion | null {
  if (!value || typeof value !== "object") return null;
  const { arcId, templateId, kind, epilogue } = value as Partial<HallCompletion>;
  if (typeof arcId !== "string" || typeof templateId !== "string" || typeof epilogue !== "string"
    || (kind !== "victory" && kind !== "surrender")) return null;
  return { arcId, templateId, kind, epilogue };
}

export function hallTitleKeys({ templateId, kind }: HallCompletion): string[] {
  return [`onboarding.lobby.titles.${templateId}.${kind}`, `onboarding.lobby.titles.${kind}`];
}
