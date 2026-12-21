import React from "react";
import {
  AlertTriangle,
  CheckCircle2,
  ClipboardCheck,
  HelpCircle,
  ShieldAlert,
} from "lucide-react";
import { useLanguage } from "../i18n/LanguageContext";
import type { ScreeningOutcome } from "../types/api";
import { OUTCOME_STYLES } from "./OutcomeTheme";

interface OutcomeBadgeProps {
  outcome: ScreeningOutcome;
  size?: "sm" | "md";
}

export const OutcomeIcon: React.FC<{ outcome: ScreeningOutcome; className?: string }> = ({
  outcome,
  className = "h-3.5 w-3.5 shrink-0",
}) => {
  switch (outcome) {
    case "Within Acceptable Limit":
      return <CheckCircle2 className={className} aria-hidden="true" />;
    case "Above Acceptable but Within Permissible":
      return <AlertTriangle className={className} aria-hidden="true" />;
    case "Above Permissible Limit":
      return <ShieldAlert className={className} aria-hidden="true" />;
    case "Data Needs Review":
      return <ClipboardCheck className={className} aria-hidden="true" />;
    case "Not Assessed":
    default:
      return <HelpCircle className={className} aria-hidden="true" />;
  }
};

export const OutcomeBadge: React.FC<OutcomeBadgeProps> = ({ outcome, size = "md" }) => {
  const { t } = useLanguage();
  const style = OUTCOME_STYLES[outcome];
  const padding = size === "sm" ? "px-2 py-0.5 text-xs" : "px-2.5 py-1 text-xs sm:text-sm";

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border font-semibold ${padding} ${style.bgClass} ${style.textClass} ${style.borderClass}`}
    >
      <OutcomeIcon outcome={outcome} className="h-3.5 w-3.5 shrink-0" />
      <span>{t.outcomes[outcome]}</span>
    </span>
  );
};
