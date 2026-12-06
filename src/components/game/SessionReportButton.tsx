import { useTranslation } from "react-i18next";

export function SessionReportButton({ onDownload, className }: {
  onDownload: () => void;
  className?: string;
}) {
  const { t } = useTranslation();
  return (
    <button type="button" onClick={onDownload} title={t("sessionReport.description")}
      className={className ?? "w-full rounded-xl border border-amber-800 bg-stone-900 px-3 py-2.5 text-sm font-semibold text-amber-200 hover:bg-amber-950 focus-visible:outline-amber-500"}>
      {t("sessionReport.save")}
    </button>
  );
}
