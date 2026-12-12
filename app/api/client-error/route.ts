import { NextResponse } from "next/server";
import { reportError } from "@/lib/monitoring";

const MAX_BODY_BYTES = 4096;
const RATE_WINDOW_MS = 60 * 1000;
const MAX_REQUESTS_PER_WINDOW = 10;

// Best-effort per-instance IP rate limiter (serverless note documented in AGENTS.md)
const ipBuckets = new Map<string, { count: number; resetAt: number }>();

function checkRateLimit(ip: string): boolean {
  const now = Date.now();

  if (ipBuckets.size > 500) {
    for (const [key, bucket] of ipBuckets.entries()) {
      if (now > bucket.resetAt) ipBuckets.delete(key);
    }
  }

  const existing = ipBuckets.get(ip);
  if (!existing || now > existing.resetAt) {
    ipBuckets.set(ip, { count: 1, resetAt: now + RATE_WINDOW_MS });
    return true;
  }

  if (existing.count >= MAX_REQUESTS_PER_WINDOW) {
    return false;
  }

  existing.count += 1;
  return true;
}

async function readBodyWithLimit(
  request: Request,
  maxBytes: number
): Promise<{ text: string } | { tooLarge: true }> {
  if (!request.body) {
    return { text: "" };
  }

  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let totalBytes = 0;

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    if (value) {
      totalBytes += value.byteLength;
      if (totalBytes > maxBytes) {
        await reader.cancel().catch(() => {});
        return { tooLarge: true };
      }
      chunks.push(value);
    }
  }

  const combined = new Uint8Array(totalBytes);
  let offset = 0;
  for (const chunk of chunks) {
    combined.set(chunk, offset);
    offset += chunk.byteLength;
  }

  return { text: new TextDecoder("utf-8").decode(combined) };
}

export async function POST(request: Request) {
  try {
    const forwardedFor = request.headers.get("x-forwarded-for");
    const ip = forwardedFor ? forwardedFor.split(",")[0].trim() : "unknown";

    if (!checkRateLimit(ip)) {
      return NextResponse.json({ ok: false, error: "rate_limited" }, { status: 429 });
    }

    const contentLength = Number(request.headers.get("content-length") || "0");
    if (Number.isFinite(contentLength) && contentLength > MAX_BODY_BYTES) {
      return NextResponse.json({ ok: false }, { status: 413 });
    }

    const bodyResult = await readBodyWithLimit(request, MAX_BODY_BYTES);
    if ("tooLarge" in bodyResult) {
      return NextResponse.json({ ok: false }, { status: 413 });
    }

    if (!bodyResult.text) {
      return NextResponse.json({ ok: false }, { status: 400 });
    }

    let body: { message?: unknown; digest?: unknown; path?: unknown } | null = null;
    try {
      body = JSON.parse(bodyResult.text);
    } catch {
      return NextResponse.json({ ok: false }, { status: 400 });
    }

    if (!body || typeof body.message !== "string" || !body.message.trim()) {
      return NextResponse.json({ ok: false }, { status: 400 });
    }

    await reportError("client:error-boundary", body.message, {
      digest: typeof body.digest === "string" ? body.digest : undefined,
      path: typeof body.path === "string" ? body.path : undefined,
    });

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ ok: false }, { status: 500 });
  }
}
