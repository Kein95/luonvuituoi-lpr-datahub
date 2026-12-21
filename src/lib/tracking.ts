import { track } from "@vercel/analytics";

export type OutboundClickType = "source" | "paper" | "code";

/**
 * Record an outbound click in localStorage (always, best-effort) and send a
 * Vercel Analytics custom event in production builds only.
 */
export function recordOutboundClick(
  dataset: string,
  type: OutboundClickType,
  url: string | null | undefined
) {
  try {
    const clicks = JSON.parse(localStorage.getItem("lpr_clicks") || "[]");
    clicks.push({ dataset, type, url, time: Date.now() });
    if (clicks.length > 500) clicks.splice(0, clicks.length - 500);
    localStorage.setItem("lpr_clicks", JSON.stringify(clicks));
  } catch { /* silent */ }

  if (import.meta.env.PROD) {
    try {
      track("outbound_click", { dataset, type });
    } catch { /* silent */ }
  }
}
