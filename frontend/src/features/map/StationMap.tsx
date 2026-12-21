import React, { useEffect, useMemo, useState } from "react";
import L from "leaflet";
import { MapContainer, Marker, TileLayer, Tooltip, useMap } from "react-leaflet";
import { WifiOff } from "lucide-react";
import { useLanguage } from "../../i18n/LanguageContext";
import type { StationSummary } from "../../types/api";
import { OUTCOME_STYLES } from "../../components/OutcomeTheme";

interface StationMapProps {
  stations: StationSummary[];
  selectedStationCode: string | null;
  onSelectStation: (station: StationSummary) => void;
}

const JODHPUR_CENTER: [number, number] = [26.35, 73.12];

function createMarkerIcon(colorHex: string, isSelected: boolean, code: string): L.DivIcon {
  const size = isSelected ? 34 : 26;
  const ring = isSelected ? "box-shadow: 0 0 0 4px rgba(15, 76, 92, 0.35);" : "";
  const html = `
    <div style="
      width:${size}px;
      height:${size}px;
      border-radius:9999px;
      background:${colorHex};
      border:2.5px solid #ffffff;
      display:flex;
      align-items:center;
      justify-content:center;
      color:#ffffff;
      font-weight:700;
      font-size:9px;
      letter-spacing:-0.02em;
      box-shadow:0 2px 6px rgba(15,23,42,0.35);
      ${ring}
    " title="${code}">
      <span style="width:7px;height:7px;border-radius:9999px;background:#ffffff;opacity:0.9;"></span>
    </div>
  `;

  return L.divIcon({
    className: "jalsaksham-marker",
    html,
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
  });
}

const FitBoundsHelper: React.FC<{ stations: StationSummary[] }> = ({ stations }) => {
  const map = useMap();

  useEffect(() => {
    if (stations.length === 0) {
      map.setView(JODHPUR_CENTER, 8);
      return;
    }
    if (stations.length === 1) {
      map.setView([stations[0].latitude, stations[0].longitude], 10);
      return;
    }
    const bounds = L.latLngBounds(
      stations.map((s) => [s.latitude, s.longitude] as [number, number])
    );
    map.fitBounds(bounds, { padding: [36, 36], maxZoom: 11 });
  }, [map, stations]);

  return null;
};

export const StationMap: React.FC<StationMapProps> = ({
  stations,
  selectedStationCode,
  onSelectStation,
}) => {
  const { language, t } = useLanguage();
  const [tileErrorCount, setTileErrorCount] = useState(0);

  const markerIcons = useMemo(() => {
    const map = new Map<string, L.DivIcon>();
    for (const st of stations) {
      const color = OUTCOME_STYLES[st.overall_outcome].hex;
      const isSelected = st.station_code === selectedStationCode;
      map.set(st.station_code, createMarkerIcon(color, isSelected, st.station_code));
    }
    return map;
  }, [stations, selectedStationCode]);

  const showTileFallback = tileErrorCount >= 2 || !navigator.onLine;

  return (
    <div className="relative overflow-hidden rounded-xl border border-slate-200 bg-[#E6EFF0]">
      {showTileFallback && (
        <div
          role="status"
          className="flex items-center gap-2 border-b border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900"
        >
          <WifiOff className="h-3.5 w-3.5 shrink-0 text-amber-700" aria-hidden="true" />
          <span>{t.dashboard.tileFallbackNotice}</span>
        </div>
      )}

      <div
        className="h-[360px] sm:h-[420px] w-full"
        style={{
          backgroundImage:
            "radial-gradient(#94a3b8 1px, transparent 1px), linear-gradient(to bottom, #e6eff0, #d9e8ea)",
          backgroundSize: "24px 24px, 100% 100%",
        }}
      >
        <MapContainer
          center={JODHPUR_CENTER}
          zoom={8}
          scrollWheelZoom={true}
          className="h-full w-full z-10"
        >
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            eventHandlers={{
              tileerror: () => {
                setTileErrorCount((c) => c + 1);
              },
              tileload: () => {
                setTileErrorCount(0);
              },
            }}
          />
          <FitBoundsHelper stations={stations} />

          {stations.map((station) => {
            const icon = markerIcons.get(station.station_code);
            if (!icon) return null;
            const stName = language === "hi" ? station.name_hi : station.name_en;
            const distName = language === "hi" ? station.district_hi : station.district_en;

            return (
              <Marker
                key={station.station_code}
                position={[station.latitude, station.longitude]}
                icon={icon}
                eventHandlers={{
                  click: () => onSelectStation(station),
                }}
              >
                <Tooltip direction="top" offset={[0, -12]}>
                  <div className="text-xs leading-snug">
                    <div className="font-bold text-slate-900">
                      {station.station_code} — {stName}
                    </div>
                    <div className="text-slate-600">{distName}</div>
                    <div className="mt-0.5 font-semibold">
                      {t.outcomes[station.overall_outcome]}
                    </div>
                  </div>
                </Tooltip>
              </Marker>
            );
          })}
        </MapContainer>
      </div>
    </div>
  );
};
