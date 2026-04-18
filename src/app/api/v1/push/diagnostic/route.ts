/**
 * POST /api/v1/push/diagnostic
 *
 * **Does not require auth** — always logs. Optional `userId` if session or
 * `X-Capacitor-Session-Token` resolves. Grep: `PUSH_DEBUG`
 * Client: set `NEXT_PUBLIC_DEBUG_PUSH=1` to POST from `usePushPermission`.
 */

import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getAuthenticatedUser } from "@/lib/auth-helpers";
import { createRequestLogger } from "@/lib/services/logger.service";

const diagnosticBodySchema = z.object({
  platform: z.string(),
  native: z.boolean(),
  pushPermissionPromptedRaw: z.string().nullable(),
  checkPermissionsReceive: z.string().nullable(),
  checkPermissionsError: z.string().nullable(),
  preModal: z.enum([
    "skipped_not_native",
    "suppressed_lstorage",
    "suppressed_os_state",
    "open_pre_prompt",
    "error_during_check",
  ]),
  hasCapacitorTokenInStorage: z.boolean().optional(),
  userAgent: z.string().max(512).optional(),
});

type Diagnostic = z.infer<typeof diagnosticBodySchema>;

type AuthKind = "session_ok" | "unauthenticated";

function lineSummary(d: Diagnostic & { auth: AuthKind }) {
  const l = d.pushPermissionPromptedRaw == null ? "lStorage_unset" : d.pushPermissionPromptedRaw === "true" ? "lStorage_true" : "lStorage_other";
  const os = d.checkPermissionsError
    ? `os_err=${d.checkPermissionsError.length > 80 ? `${d.checkPermissionsError.slice(0, 80)}…` : d.checkPermissionsError}`
    : `os=${d.checkPermissionsReceive ?? "n/a"}`;
  const cap =
    d.hasCapacitorTokenInStorage === true
      ? "token_yes"
      : d.hasCapacitorTokenInStorage === false
        ? "token_no"
        : "token_unk";
  return `PUSH_DEBUG | ${d.auth} | ${d.preModal} | native=${d.native} | ${d.platform} | ${l} | ${os} | ${cap}`;
}

export async function POST(request: NextRequest) {
  const log = createRequestLogger("/api/v1/push/diagnostic", "POST", undefined, crypto.randomUUID());

  const authResult = await getAuthenticatedUser(request);
  const userId = authResult.user?.id ?? null;
  const auth: AuthKind = userId ? "session_ok" : "unauthenticated";
  const hasHeaderCap = !!request.headers.get("X-Capacitor-Session-Token");

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const validation = diagnosticBodySchema.safeParse(body);
  if (!validation.success) {
    log.warn("PUSH_DEBUG: invalid request body (schema)", {
      userId: userId ?? "none",
      auth,
      hasCapacitorTokenHeader: hasHeaderCap,
      issueCount: validation.error.issues.length,
    });
    return NextResponse.json({ error: "Invalid body" }, { status: 400 });
  }

  const d = { ...validation.data, auth } as Diagnostic & { auth: AuthKind };
  const oneLine = lineSummary(d);

  log.info(oneLine, {
    PUSH_DEBUG: true,
    debugTag: "push_permission_client",
    oneLine,
    userId: userId ?? "none",
    auth,
    hasCapacitorTokenHeader: hasHeaderCap,
    preModal: d.preModal,
    native: d.native,
    platform: d.platform,
    pushPermissionPromptedRaw: d.pushPermissionPromptedRaw,
    checkPermissionsReceive: d.checkPermissionsReceive,
    checkPermissionsError: d.checkPermissionsError,
    hasCapacitorTokenInStorage: d.hasCapacitorTokenInStorage,
  });

  return NextResponse.json({ ok: true });
}
