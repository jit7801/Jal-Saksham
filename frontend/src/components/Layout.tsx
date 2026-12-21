import React, { useState } from "react";
import { Link, NavLink } from "react-router-dom";
import {
  CloudOff,
  Droplets,
  Languages,
  Map as MapIcon,
  Menu,
  MessageSquareText,
  PhoneCall,
  Wifi,
  WifiOff,
  X,
  HardDriveDownload,
} from "lucide-react";
import { useLanguage } from "../i18n/LanguageContext";
import { useOfflineSync } from "../hooks/useOfflineSync";
import { DemoDisclaimerBanner } from "./DemoDisclaimerBanner";

export function formatSyncTimestamp(iso: string | null, lang: "en" | "hi"): string | null {
  if (!iso) return null;
  try {
    return new Intl.DateTimeFormat(lang === "hi" ? "hi-IN" : "en-IN", {
      dateStyle: "medium",
      timeStyle: "short",
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

export const Layout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { language, toggleLanguage, t } = useLanguage();
  const { isOnline, lastSyncedAt } = useOfflineSync();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navItems = [
    { to: "/", label: t.nav.dashboard, icon: MapIcon, end: true },
    { to: "/sms", label: t.nav.sms, icon: MessageSquareText, end: false },
    { to: "/ivr", label: t.nav.ivr, icon: PhoneCall, end: false },
    { to: "/offline", label: t.nav.offline, icon: HardDriveDownload, end: false },
  ];

  const formattedSync = formatSyncTimestamp(lastSyncedAt, language);

  return (
    <div className="min-h-screen flex flex-col bg-[#F5F8F8] text-[#0F2A30]">
      <header className="no-print sticky top-0 z-40 border-b border-teal-900/15 bg-[#0F4C5C] text-white shadow-sm">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="flex h-16 items-center justify-between gap-3">
            <Link to="/" className="flex items-center gap-2.5 shrink-0">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-teal-400/20 border border-teal-300/30">
                <Droplets className="h-5 w-5 text-teal-200" aria-hidden="true" />
              </div>
              <div className="leading-tight">
                <div className="flex items-center gap-2">
                  <span className="text-base sm:text-lg font-bold tracking-tight">
                    {t.brand.name}
                  </span>
                  <span className="hidden md:inline-block rounded-full bg-teal-950/50 px-2 py-0.5 text-[11px] font-medium text-teal-100 border border-teal-300/20">
                    {t.brand.regionTag}
                  </span>
                </div>
                <p className="text-[11px] text-teal-100/85 hidden sm:block">
                  {t.brand.subtitle}
                </p>
              </div>
            </Link>

            <nav className="hidden lg:flex items-center gap-1" aria-label="Primary">
              {navItems.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.end}
                    className={({ isActive }) =>
                      `inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                        isActive
                          ? "bg-white/15 text-white shadow-inner"
                          : "text-teal-100 hover:bg-white/10 hover:text-white"
                      }`
                    }
                  >
                    <Icon className="h-4 w-4" aria-hidden="true" />
                    <span>{item.label}</span>
                  </NavLink>
                );
              })}
            </nav>

            <div className="flex items-center gap-2">
              {!isOnline ? (
                <span
                  data-testid="offline-badge"
                  className="inline-flex items-center gap-1.5 rounded-full bg-amber-500 px-2.5 py-1 text-xs font-semibold text-slate-950 shadow-sm"
                >
                  <WifiOff className="h-3.5 w-3.5" aria-hidden="true" />
                  <span className="hidden sm:inline">{t.status.offlineBadge}</span>
                  <span className="sm:hidden">{t.status.offline}</span>
                </span>
              ) : (
                <span
                  data-testid="online-badge"
                  className="hidden sm:inline-flex items-center gap-1.5 rounded-full bg-teal-950/40 px-2.5 py-1 text-xs font-medium text-teal-100 border border-teal-300/20"
                >
                  <Wifi className="h-3.5 w-3.5 text-teal-300" aria-hidden="true" />
                  <span>{t.status.online}</span>
                </span>
              )}

              <button
                type="button"
                onClick={toggleLanguage}
                data-testid="language-toggle"
                aria-label={t.nav.languageLabel}
                className="inline-flex items-center gap-1.5 rounded-lg border border-teal-200/30 bg-teal-950/30 px-2.5 py-1.5 text-xs sm:text-sm font-semibold text-white hover:bg-teal-900/60 transition-colors cursor-pointer"
              >
                <Languages className="h-4 w-4 text-teal-200" aria-hidden="true" />
                <span>{language === "en" ? "EN | हिंदी" : "हिंदी | EN"}</span>
              </button>

              <button
                type="button"
                onClick={() => setMobileMenuOpen((v) => !v)}
                className="lg:hidden inline-flex items-center justify-center rounded-lg p-2 text-teal-100 hover:bg-white/10"
                aria-label="Toggle navigation menu"
              >
                {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
              </button>
            </div>
          </div>

          {mobileMenuOpen && (
            <nav className="lg:hidden pb-3 pt-1 flex flex-col gap-1 border-t border-teal-300/15">
              {navItems.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.end}
                    onClick={() => setMobileMenuOpen(false)}
                    className={({ isActive }) =>
                      `inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium ${
                        isActive ? "bg-white/15 text-white" : "text-teal-100 hover:bg-white/10"
                      }`
                    }
                  >
                    <Icon className="h-4 w-4" aria-hidden="true" />
                    <span>{item.label}</span>
                  </NavLink>
                );
              })}
            </nav>
          )}
        </div>
      </header>

      <div className="no-print border-b border-slate-200/80 bg-white/80 backdrop-blur-xs">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 py-2 flex flex-wrap items-center justify-between gap-2">
          <DemoDisclaimerBanner compact />
          <div className="flex items-center gap-2 text-xs text-slate-600">
            <CloudOff className="h-3.5 w-3.5 text-teal-700" aria-hidden="true" />
            <span data-testid="global-last-synced">
              {t.status.lastSynced}: {formattedSync ?? t.status.neverSynced}
            </span>
          </div>
        </div>
      </div>

      <main className="flex-1 mx-auto w-full max-w-7xl px-4 sm:px-6 py-6">{children}</main>
    </div>
  );
};
