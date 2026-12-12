"use client";

import { useEffect } from "react";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    try {
      const payload = JSON.stringify({
        message: error?.message || "Global error",
        digest: error?.digest,
        path: typeof window !== "undefined" ? window.location.pathname : undefined,
      });
      if (typeof navigator !== "undefined" && navigator.sendBeacon) {
        navigator.sendBeacon("/api/client-error", payload);
      } else {
        fetch("/api/client-error", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: payload,
          keepalive: true,
        }).catch(() => {});
      }
    } catch {
      // ignore monitoring failure
    }
  }, [error]);

  return (
    <html lang="ar" dir="rtl">
      <body className="min-h-screen flex items-center justify-center bg-[#F8FAFC] p-6 font-sans text-[#0F172A]">
        <div className="max-w-md w-full bg-white rounded-2xl border border-slate-200 p-8 text-center space-y-4 shadow-sm">
          <h2 className="text-xl font-bold text-[#0D3B4C]">
            حدث خطأ غير متوقع في التطبيق
          </h2>
          <p className="text-sm text-slate-600 leading-relaxed">
            نعتذر عن هذا العطل المؤقت. يمكنك إعادة المحاولة الآن.
          </p>
          <button
            type="button"
            onClick={() => reset()}
            className="px-5 py-2.5 rounded-xl bg-[#0D3B4C] text-white text-sm font-bold cursor-pointer"
          >
            إعادة المحاولة
          </button>
        </div>
      </body>
    </html>
  );
}
