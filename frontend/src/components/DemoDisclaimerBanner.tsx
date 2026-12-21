import React from "react";
import { Info } from "lucide-react";
import { useLanguage } from "../i18n/LanguageContext";

interface DemoDisclaimerBannerProps {
  compact?: boolean;
}

export const DemoDisclaimerBanner: React.FC<DemoDisclaimerBannerProps> = ({ compact = false }) => {
  const { t } = useLanguage();

  return (
    <div
      role="note"
      data-testid="demo-disclaimer-banner"
      className={`flex items-center gap-2 rounded-lg border border-amber-300/80 bg-amber-50/90 text-amber-950 ${
        compact ? "px-3 py-1.5 text-xs" : "px-4 py-2.5 text-xs sm:text-sm"
      }`}
    >
      <Info className="h-4 w-4 shrink-0 text-amber-700" aria-hidden="true" />
      <span className="font-medium">{t.disclaimer}</span>
    </div>
  );
};
