import React, { useMemo, useState } from "react";
import {
  CartesianGrid,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { useLanguage } from "../../i18n/LanguageContext";
import type { CampaignScreeningResult } from "../../types/api";

interface StationTrendChartProps {
  campaigns: CampaignScreeningResult[];
}

type ParamKey = "fluoride" | "nitrate" | "ec" | "ph";

const PARAM_KEYS: ParamKey[] = ["fluoride", "nitrate", "ec", "ph"];

const REFERENCE_LINES: Record<
  ParamKey,
  Array<{ value: number; color: string; labelEn: string; labelHi: string }>
> = {
  fluoride: [
    { value: 1.0, color: "#0F766E", labelEn: "Acceptable (1.0)", labelHi: "स्वीकार्य (1.0)" },
    { value: 1.5, color: "#B91C1C", labelEn: "Permissible (1.5)", labelHi: "अनुमेय (1.5)" },
  ],
  nitrate: [
    { value: 45, color: "#B91C1C", labelEn: "Permissible (45)", labelHi: "अनुमेय (45)" },
  ],
  ec: [
    {
      value: 3000,
      color: "#B91C1C",
      labelEn: "CGWB Limit (3,000)",
      labelHi: "CGWB सीमा (3,000)",
    },
  ],
  ph: [
    { value: 6.5, color: "#B45309", labelEn: "Min (6.5)", labelHi: "न्यूनतम (6.5)" },
    { value: 8.5, color: "#B45309", labelEn: "Max (8.5)", labelHi: "अधिकतम (8.5)" },
  ],
};

export const StationTrendChart: React.FC<StationTrendChartProps> = ({ campaigns }) => {
  const { language, t } = useLanguage();
  const [activeParam, setActiveParam] = useState<ParamKey>("fluoride");

  const chartData = useMemo(() => {
    return campaigns
      .map((c) => {
        const param = c.parameters.find((p) => p.parameter_key === activeParam);
        const seasonTag =
          c.season === "pre_monsoon"
            ? t.seasons.pre_monsoon
            : t.seasons.post_monsoon;
        const shortYear = c.sample_date.slice(0, 4);
        const shortSeason = c.season === "pre_monsoon" ? "Pre" : "Post";
        return {
          label: `${shortSeason} '${shortYear.slice(2)}`,
          fullDate: c.sample_date,
          seasonLabel: seasonTag,
          value: param?.measured_value ?? null,
          unit: param?.unit ?? param?.expected_unit ?? "",
          outcome: param ? t.outcomes[param.outcome] : t.outcomes["Not Assessed"],
        };
      })
      .filter((d) => d.value !== null);
  }, [campaigns, activeParam, t]);

  const refLines = REFERENCE_LINES[activeParam];

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-4">
        <div>
          <h3 className="text-base sm:text-lg font-bold text-[#0F2A30]">
            {t.stationProfile.trendTitle}
          </h3>
          <p className="text-xs sm:text-sm text-slate-600">
            {t.stationProfile.trendSubtitle}
          </p>
        </div>

        <div className="flex flex-wrap gap-1.5" role="tablist" aria-label={t.stationProfile.selectParameter}>
          {PARAM_KEYS.map((key) => (
            <button
              key={key}
              type="button"
              role="tab"
              aria-selected={activeParam === key}
              onClick={() => setActiveParam(key)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                activeParam === key
                  ? "bg-[#0F4C5C] text-white"
                  : "bg-slate-100 text-slate-700 hover:bg-slate-200"
              }`}
            >
              {t.parameters[key]}
            </button>
          ))}
        </div>
      </div>

      {chartData.length === 0 ? (
        <div className="flex h-60 items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50 text-sm text-slate-600">
          {t.stationProfile.noChartData}
        </div>
      ) : (
        <div className="h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={chartData} margin={{ top: 14, right: 20, left: 4, bottom: 8 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
              <XAxis
                dataKey="label"
                tick={{ fontSize: 12, fill: "#475569" }}
                stroke="#CBD5E1"
              />
              <YAxis
                tick={{ fontSize: 12, fill: "#475569" }}
                stroke="#CBD5E1"
                width={52}
                domain={["auto", "auto"]}
              />
              <Tooltip
                contentStyle={{
                  borderRadius: "12px",
                  borderColor: "#CBD5E1",
                  fontSize: "12px",
                }}
                formatter={(val: unknown, _name: unknown, item: { payload?: { unit?: string; outcome?: string } }) => {
                  const unit = item?.payload?.unit ?? "";
                  return [`${val} ${unit}`.trim(), item?.payload?.outcome ?? ""];
                }}
                labelFormatter={(_label: unknown, payload: Array<{ payload?: { fullDate?: string; seasonLabel?: string } }>) => {
                  const p = payload?.[0]?.payload;
                  return p ? `${p.fullDate} (${p.seasonLabel})` : "";
                }}
              />
              {refLines.map((rl) => (
                <ReferenceLine
                  key={rl.labelEn}
                  y={rl.value}
                  stroke={rl.color}
                  strokeDasharray="5 4"
                  label={{
                    value: language === "hi" ? rl.labelHi : rl.labelEn,
                    position: "insideTopRight",
                    fill: rl.color,
                    fontSize: 11,
                    fontWeight: 600,
                  }}
                />
              ))}
              <Line
                type="monotone"
                dataKey="value"
                stroke="#0F4C5C"
                strokeWidth={2.75}
                dot={{ r: 5, fill: "#14B8A6", stroke: "#0F4C5C", strokeWidth: 2 }}
                activeDot={{ r: 7 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
};
