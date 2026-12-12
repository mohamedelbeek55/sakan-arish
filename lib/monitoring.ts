interface ErrorReportPayload {
  source: string;
  message: string;
  digest?: string;
  path?: string;
  timestamp: string;
}

/**
 * Lightweight, zero-dependency error reporter for Vercel Runtime Logs + optional free webhook
 * (e.g. Discord/Slack webhook via ERROR_WEBHOOK_URL). Never throws.
 */
export async function reportError(
  source: string,
  error: unknown,
  extra?: { digest?: string; path?: string }
): Promise<void> {
  try {
    const message =
      error instanceof Error
        ? `${error.name}: ${error.message}`
        : typeof error === "string"
        ? error
        : "Unknown error";

    const payload: ErrorReportPayload = {
      source: source.slice(0, 80),
      message: message.slice(0, 500),
      digest: extra?.digest?.slice(0, 64),
      path: extra?.path?.slice(0, 200),
      timestamp: new Date().toISOString(),
    };

    console.error("[sakan-arish:error]", JSON.stringify(payload));

    const webhookUrl = process.env.ERROR_WEBHOOK_URL?.trim();
    if (!webhookUrl) return;

    try {
      const parsed = new URL(webhookUrl);
      if (parsed.protocol !== "https:") return;
    } catch {
      return;
    }

    await fetch(webhookUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        content: `[Sakan Arish] **${payload.source}** (${payload.path || "unknown"})\n\`${payload.message}\`${
          payload.digest ? ` | digest: \`${payload.digest}\`` : ""
        }`,
        allowed_mentions: { parse: [] },
      }),
      signal: AbortSignal.timeout(3000),
    }).catch(() => {
      // Ignore webhook delivery failures
    });
  } catch {
    // Never let monitoring break app flow
  }
}
