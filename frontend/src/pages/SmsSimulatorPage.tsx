import React, { useState } from "react";
import {
  AlertTriangle,
  MessageSquareText,
  Send,
  Smartphone,
  Sparkles,
} from "lucide-react";
import { useLanguage } from "../i18n/LanguageContext";
import { useOfflineSync } from "../hooks/useOfflineSync";
import { sendSmsQuery } from "../services/apiClient";
import type { SMSResponse } from "../types/api";

interface ChatMessage {
  id: string;
  sender: "user" | "system";
  text: string;
  meta?: SMSResponse;
}

export const SmsSimulatorPage: React.FC = () => {
  const { language, t } = useLanguage();
  const { isOnline } = useOfflineSync();
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSend = async (rawQuery: string) => {
    const trimmed = rawQuery.trim();
    if (!trimmed || sending) return;

    setError(null);
    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      sender: "user",
      text: trimmed,
    };
    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    setSending(true);

    try {
      const res = await sendSmsQuery(trimmed, language);
      const sysMsg: ChatMessage = {
        id: `s-${Date.now() + 1}`,
        sender: "system",
        text: res.reply,
        meta: res,
      };
      setMessages((prev) => [...prev, sysMsg]);
    } catch (err) {
      setError(err instanceof Error ? err.message : t.sms.offlineWarning);
    } finally {
      setSending(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    handleSend(input);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold text-[#0F2A30]">{t.sms.title}</h1>
        <p className="mt-1 text-sm text-slate-600 max-w-3xl">{t.sms.subtitle}</p>
      </div>

      <div
        role="note"
        className="flex items-center gap-2.5 rounded-xl border border-teal-200 bg-teal-50/80 px-4 py-3 text-xs sm:text-sm text-teal-950"
      >
        <MessageSquareText className="h-4 w-4 shrink-0 text-[#0F4C5C]" aria-hidden="true" />
        <span className="font-medium">{t.sms.simulatedBanner}</span>
      </div>

      {!isOnline && (
        <div
          role="alert"
          className="flex items-center gap-2 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-xs sm:text-sm text-amber-950"
        >
          <AlertTriangle className="h-4 w-4 shrink-0 text-amber-700" aria-hidden="true" />
          <span>{t.sms.offlineWarning}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Phone Frame */}
        <div className="lg:col-span-7 flex justify-center">
          <div className="w-full max-w-md rounded-[2rem] border-4 border-slate-800 bg-white shadow-xl overflow-hidden flex flex-col">
            {/* Phone Status Header */}
            <div className="bg-[#0F4C5C] px-5 py-4 text-white flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-full bg-white/15">
                  <Smartphone className="h-5 w-5 text-teal-200" aria-hidden="true" />
                </div>
                <div>
                  <h2 className="text-sm font-bold leading-tight">{t.sms.phoneHeader}</h2>
                  <p className="text-[11px] text-teal-100/85">{t.sms.phoneSubheader}</p>
                </div>
              </div>
              <span className="rounded-full bg-teal-950/60 px-2.5 py-0.5 text-[11px] font-semibold uppercase">
                {language}
              </span>
            </div>

            {/* Thread Area */}
            <div
              data-testid="sms-thread"
              className="flex-1 min-h-[340px] max-h-[420px] overflow-y-auto bg-[#F1F5F6] p-4 space-y-3"
            >
              {messages.length === 0 ? (
                <div className="flex h-full min-h-[280px] flex-col items-center justify-center text-center px-4">
                  <MessageSquareText className="h-8 w-8 text-teal-700/50 mb-2" aria-hidden="true" />
                  <p className="text-xs sm:text-sm text-slate-600">{t.sms.emptyState}</p>
                </div>
              ) : (
                messages.map((m) => (
                  <div
                    key={m.id}
                    className={`flex ${m.sender === "user" ? "justify-end" : "justify-start"}`}
                  >
                    <div
                      data-testid={m.sender === "system" ? "sms-system-reply" : "sms-user-msg"}
                      className={`max-w-[88%] rounded-2xl px-3.5 py-2.5 text-sm shadow-xs ${
                        m.sender === "user"
                          ? "bg-[#0F4C5C] text-white rounded-br-xs"
                          : "bg-white text-slate-900 border border-slate-200 rounded-bl-xs"
                      }`}
                    >
                      <p className="leading-snug break-words">{m.text}</p>
                      {m.meta && (
                        <div className="mt-2 pt-1.5 border-t border-slate-100 flex items-center justify-between gap-2 text-[11px] text-slate-500">
                          <span className="font-medium">
                            {m.meta.matched_type === "station"
                              ? t.sms.matchedStation
                              : m.meta.matched_type === "district"
                              ? t.sms.matchedDistrict
                              : t.sms.matchedUnknown}
                          </span>
                          <span
                            data-testid="sms-char-count"
                            className={`font-bold tabular-nums ${
                              m.meta.char_count <= m.meta.max_chars
                                ? "text-teal-700"
                                : "text-red-700"
                            }`}
                          >
                            {t.sms.charCountLabel}: {m.meta.char_count}/{m.meta.max_chars}
                          </span>
                        </div>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>

            {error && (
              <div className="bg-red-50 px-4 py-2 text-xs text-red-800 border-t border-red-200">
                {error}
              </div>
            )}

            {/* Composer */}
            <form
              onSubmit={handleSubmit}
              className="border-t border-slate-200 bg-white p-3 flex items-center gap-2"
            >
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder={t.sms.inputPlaceholder}
                data-testid="sms-input"
                maxLength={80}
                className="flex-1 rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-sm text-slate-900 focus:border-[#0F4C5C] focus:bg-white focus:outline-none"
              />
              <button
                type="submit"
                disabled={sending || !input.trim()}
                data-testid="sms-send-btn"
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#0F4C5C] px-3.5 py-2 text-sm font-semibold text-white hover:bg-[#0A3642] disabled:opacity-50 cursor-pointer"
              >
                <Send className="h-4 w-4" aria-hidden="true" />
                <span className="hidden sm:inline">{t.sms.sendButton}</span>
              </button>
            </form>
          </div>
        </div>

        {/* Clickable Examples Sidebar */}
        <aside className="lg:col-span-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-4">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-amber-600" aria-hidden="true" />
            <h2 className="text-base font-bold text-[#0F2A30]">{t.sms.examplesTitle}</h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-2.5">
            {t.sms.examplePrompts.map((ex) => (
              <button
                key={ex.query}
                type="button"
                onClick={() => handleSend(ex.query)}
                disabled={sending}
                data-testid={`sms-example-${ex.query}`}
                className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-left text-sm hover:border-teal-400 hover:bg-teal-50/40 transition-colors cursor-pointer"
              >
                <span className="font-medium text-slate-800">{ex.label}</span>
                <span className="rounded-md bg-white px-2 py-0.5 text-xs font-bold text-[#0F4C5C] border border-slate-200">
                  {ex.query}
                </span>
              </button>
            ))}
          </div>
        </aside>
      </div>
    </div>
  );
};
