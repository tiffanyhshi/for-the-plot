/**
 * POST /api/v1/push/register
 *
 * Register a push notification token for the authenticated user
 */

import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth-helpers";
import { prisma } from "@/lib/db";
import { z } from "zod";
import { createRequestLogger } from "@/lib/services/logger.service";
import { normalizePushDeviceToken } from "@/lib/push-token";

const registerTokenSchema = z.object({
  token: z.string().min(1),
});

function tokenDebugFields(raw: string) {
  const t = raw.trim();
  return {
    length: t.length,
    isHex64Candidate: /^[0-9a-fA-F]{64}$/.test(t.replace(/\s/g, "")),
  };
}

export async function POST(request: NextRequest) {
  const log = createRequestLogger("/api/v1/push/register", "POST", undefined, crypto.randomUUID());

  try {
    log.info("push register: received");

    const { user, error: authError } = await requireAuth(request);
    if (authError) {
      const hasCapacitor = !!request.headers.get("X-Capacitor-Session-Token");
      log.warn("push register: auth failed, request not completed", { hasCapacitorSessionHeader: hasCapacitor });
      return authError;
    }

    // Parse and validate body
    let body: unknown;
    try {
      body = await request.json();
    } catch {
      log.warn("push register: request body is not valid json");
      return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
    }

    const validation = registerTokenSchema.safeParse(body);

    if (!validation.success) {
      const paths = validation.error.issues.map((i) => i.path.join("."));
      log.warn("push register: body schema validation failed", { issueCount: validation.error.issues.length, issuePaths: paths });
      return NextResponse.json({ error: "Invalid token" }, { status: 400 });
    }

    const rawToken = validation.data.token;
    const normalized = normalizePushDeviceToken(rawToken);
    if (!normalized) {
      log.warn("push register: device token did not pass normalization", {
        userId: user.id,
        ...tokenDebugFields(rawToken),
      });
      return NextResponse.json({ error: "Invalid device token" }, { status: 400 });
    }

    await prisma.user.update({
      where: { id: user.id },
      data: { pushToken: normalized },
    });

    log.info("push register: stored for user", {
      userId: user.id,
      ...tokenDebugFields(normalized),
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    log.error("push register: unhandled error", error instanceof Error ? error : { error });
    return NextResponse.json({ error: "Failed to register push token" }, { status: 500 });
  }
}
