import type { Instrumentation } from "next";
import { reportError } from "@/lib/monitoring";

export const onRequestError: Instrumentation.onRequestError = async (
  err,
  request,
  context
) => {
  await reportError(`server:${context.routeType}`, err, {
    digest:
      typeof err === "object" && err !== null && "digest" in err
        ? String((err as { digest?: unknown }).digest || "")
        : undefined,
    path: request.path,
  });
};
