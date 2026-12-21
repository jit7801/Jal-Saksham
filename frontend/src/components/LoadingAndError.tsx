import React from "react";
import { AlertCircle, Loader2, RefreshCw } from "lucide-react";
import { useLanguage } from "../i18n/LanguageContext";

export const LoadingState: React.FC<{ message?: string }> = ({ message }) => {
  const { t } = useLanguage();
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-slate-200 bg-white p-10 text-center shadow-xs">
      <Loader2 className="h-8 w-8 animate-spin text-[#0F4C5C]" aria-hidden="true" />
      <p className="mt-3 text-sm font-medium text-slate-600">
        {message ?? t.status.loading}
      </p>
    </div>
  );
};

export const ErrorState: React.FC<{
  message: string;
  onRetry?: () => void;
}> = ({ message, onRetry }) => {
  const { t } = useLanguage();
  return (
    <div
      role="alert"
      className="flex flex-col items-center justify-center rounded-2xl border border-red-200 bg-red-50/60 p-8 text-center"
    >
      <AlertCircle className="h-8 w-8 text-red-700" aria-hidden="true" />
      <h3 className="mt-2 text-base font-semibold text-red-900">{t.status.errorTitle}</h3>
      <p className="mt-1 max-w-md text-sm text-red-800">{message}</p>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="mt-4 inline-flex items-center gap-2 rounded-lg bg-[#0F4C5C] px-4 py-2 text-sm font-semibold text-white hover:bg-[#0A3642] cursor-pointer"
        >
          <RefreshCw className="h-4 w-4" aria-hidden="true" />
          <span>{t.status.retry}</span>
        </button>
      )}
    </div>
  );
};
