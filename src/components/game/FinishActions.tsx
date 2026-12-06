import { useTranslation } from "react-i18next";
import { hallChoiceButtonClass, hallPrimaryButtonClass } from "@/components/onboarding/HallScene";

export function FinishActions({ onSave, onHall, busy, error, sample }: {
  onSave?: () => void;
  onHall: () => void;
  busy?: boolean;
  error?: string | null;
  sample?: boolean;
}) {
  const { t } = useTranslation();
  return (
    <div className="space-y-2">
      {onSave && (
        <>
          <p className="text-sm text-stone-300">{t(sample ? "heroSave.sample" : "heroSave.explanation")}</p>
          <button type="button" onClick={onSave} disabled={busy} className={hallPrimaryButtonClass}>
            {t(busy ? "heroSave.saving" : "heroSave.save")}
          </button>
        </>
      )}
      {error && <p role="alert" className="text-sm text-red-300">{error}</p>}
      <button type="button" onClick={onHall} disabled={busy} className={onSave ? `${hallChoiceButtonClass} !text-center disabled:opacity-50` : hallPrimaryButtonClass}>
        {t("onboarding.lobby.back")}
      </button>
    </div>
  );
}
