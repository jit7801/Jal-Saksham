import type { ScreeningOutcome } from "../types/api";

export interface OutcomeStyle {
  hex: string;
  bgClass: string;
  textClass: string;
  borderClass: string;
  dotClass: string;
}

export const OUTCOME_STYLES: Record<ScreeningOutcome, OutcomeStyle> = {
  "Within Acceptable Limit": {
    hex: "#0F766E",
    bgClass: "bg-teal-50",
    textClass: "text-teal-900",
    borderClass: "border-teal-300",
    dotClass: "bg-teal-700",
  },
  "Above Acceptable but Within Permissible": {
    hex: "#B45309",
    bgClass: "bg-amber-50",
    textClass: "text-amber-900",
    borderClass: "border-amber-300",
    dotClass: "bg-amber-600",
  },
  "Above Permissible Limit": {
    hex: "#B91C1C",
    bgClass: "bg-red-50",
    textClass: "text-red-900",
    borderClass: "border-red-300",
    dotClass: "bg-red-700",
  },
  "Not Assessed": {
    hex: "#475569",
    bgClass: "bg-slate-100",
    textClass: "text-slate-800",
    borderClass: "border-slate-300",
    dotClass: "bg-slate-600",
  },
  "Data Needs Review": {
    hex: "#6D28D9",
    bgClass: "bg-violet-50",
    textClass: "text-violet-900",
    borderClass: "border-violet-300",
    dotClass: "bg-violet-700",
  },
};

export const ALL_OUTCOMES: ScreeningOutcome[] = [
  "Within Acceptable Limit",
  "Above Acceptable but Within Permissible",
  "Above Permissible Limit",
  "Not Assessed",
  "Data Needs Review",
];
