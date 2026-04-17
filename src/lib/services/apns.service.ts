import http2, { type ClientHttp2Session } from "node:http2";
import { sign } from "jsonwebtoken";
import { createRequestLogger } from "./logger.service";
import { PushNotificationRepository } from "@/lib/repositories/push-notification.repository";
import { PushNotificationType, Prisma } from "@prisma/client";

const log = createRequestLogger("apns-service", "PUSH");

/** Root JSON body: `aps` plus custom keys as siblings (not under `data`), so iOS userInfo exposes them to Capacitor. */
type APNSWirePayload = {
  aps: {
    alert: {
      title: string;
      body: string;
    };
    sound?: string;
    badge?: number;
  };
} & Record<string, unknown>;

interface APNSResponse {
  success: boolean;
  error?: string;
  notificationId?: string; // ID of the tracked notification record
}

export interface SendNotificationOptions {
  type?: PushNotificationType;
  sourceType?: string;
  sourceId?: string;
}

/**
 * APNS Service - Sends push notifications to iOS devices
 * Uses HTTP/2 to communicate with Apple Push Notification service
 */
class APNSService {
  private teamId: string;
  private keyId: string;
  private privateKey: string;
  private bundleId: string;
  private isProduction: boolean;
  private jwtToken: string | null = null;
  private jwtTokenExpiry: number = 0;
  /** Reused HTTP/2 connection to APNs (multiplexed streams). */
  private apnsSession: ClientHttp2Session | null = null;
  private apnsSessionAuthority: string | null = null;

  constructor() {
    this.teamId = process.env.APNS_TEAM_ID || "";
    this.keyId = process.env.APNS_KEY_ID || "";
    this.privateKey = (process.env.APNS_KEY_CONTENT || "").replace(/\\n/g, "\n");
    this.bundleId = process.env.APNS_BUNDLE_ID || "com.tiffanyshi.fortheplot";
    /** Default production; set APNS_PRODUCTION=false for sandbox/dev builds. */
    this.isProduction = process.env.APNS_PRODUCTION !== "false";
  }

  private get host(): string {
    return this.isProduction ? "api.push.apple.com" : "api.sandbox.push.apple.com";
  }

  private isConfigured(): boolean {
    return !!(this.teamId && this.keyId && this.privateKey && this.bundleId);
  }

  private destroyApnsSession(): void {
    if (!this.apnsSession) return;
    try {
      this.apnsSession.destroy();
    } catch {
      // ignore
    }
    this.apnsSession = null;
    this.apnsSessionAuthority = null;
  }

  /**
   * Single shared session per APNs host (production vs sandbox). Streams are multiplexed per request.
   */
  private getApnsSession(): ClientHttp2Session {
    const authority = this.host;
    const existing = this.apnsSession;
    if (existing && !existing.closed && !existing.destroyed && this.apnsSessionAuthority === authority) {
      return existing;
    }
    this.destroyApnsSession();
    const client = http2.connect(`https://${authority}`, {
      timeout: 30_000,
    });
    this.apnsSession = client;
    this.apnsSessionAuthority = authority;
    const clearIfCurrent = (session: ClientHttp2Session) => {
      if (this.apnsSession === session) {
        this.apnsSession = null;
        this.apnsSessionAuthority = null;
      }
    };
    client.on("error", () => clearIfCurrent(client));
    client.on("close", () => clearIfCurrent(client));
    return client;
  }

  /**
   * Generate a JWT for APNs (ES256 + .p8 key). Cached ~55m; Apple allows up to 1h.
   */
  private generateJWT(): string {
    const now = Math.floor(Date.now() / 1000);
    if (this.jwtToken && this.jwtTokenExpiry > now) {
      return this.jwtToken;
    }

    this.jwtToken = sign(
      { iss: this.teamId, iat: now },
      this.privateKey,
      {
        algorithm: "ES256",
        keyid: this.keyId,
      },
    );
    this.jwtTokenExpiry = now + 55 * 60;

    return this.jwtToken;
  }

  /**
   * POST to APNs over HTTP/2 (required by Apple; Node fetch may not use HTTP/2).
   */
  private sendViaHttp2(
    deviceToken: string,
    jwt: string,
    body: string,
  ): Promise<{ status: number; apnsId?: string; errorBody: string }> {
    const authority = this.host;
    const path = `/3/device/${encodeURIComponent(deviceToken)}`;

    return new Promise((resolve, reject) => {
      let client: ClientHttp2Session;
      try {
        client = this.getApnsSession();
      } catch (err) {
        reject(err);
        return;
      }

      let settled = false;

      const settle = (fn: () => void) => {
        if (settled) return;
        settled = true;
        fn();
      };

      const req = client.request({
        ":method": "POST",
        ":path": path,
        ":scheme": "https",
        ":authority": authority,
        authorization: `Bearer ${jwt}`,
        "apns-topic": this.bundleId,
        "apns-push-type": "alert",
        "apns-priority": "10",
        "content-type": "application/json; charset=utf-8",
      });

      req.setTimeout(30_000, () => {
        settle(() => reject(new Error("APNs request timeout")));
        try {
          req.close(http2.constants.NGHTTP2_CANCEL);
        } catch {
          // ignore
        }
      });

      const chunks: Buffer[] = [];

      req.on("response", (headers) => {
        const statusHeader = headers[":status"];
        const status =
          typeof statusHeader === "number"
            ? statusHeader
            : parseInt(String(statusHeader ?? "0"), 10);
        const apnsIdRaw = headers["apns-id"];
        const apnsId = typeof apnsIdRaw === "string" ? apnsIdRaw : undefined;

        req.on("data", (chunk: Buffer | string) => {
          chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
        });

        req.on("end", () => {
          const errorBody = Buffer.concat(chunks).toString("utf8");
          settle(() => resolve({ status, apnsId, errorBody }));
        });
      });

      req.on("error", (err) => {
        settle(() => reject(err));
      });

      req.end(body, "utf8");
    });
  }

  /**
   * Send a push notification to a device (internal - no tracking)
   */
  private async sendRaw(
    deviceToken: string,
    title: string,
    body: string,
    data?: Record<string, unknown>,
  ): Promise<{ success: boolean; error?: string; apnsId?: string; errorCode?: string }> {
    if (!this.isConfigured()) {
      log.warn("APNS not configured - skipping push notification");
      return { success: false, error: "APNS not configured" };
    }

    if (!deviceToken) {
      return { success: false, error: "No device token provided" };
    }

    try {
      const jwt = this.generateJWT();

      const payload: APNSWirePayload = {
        aps: {
          alert: { title, body },
          sound: "default",
        },
        ...(data ?? {}),
      };

      const jsonBody = JSON.stringify(payload);
      const { status, apnsId, errorBody } = await this.sendViaHttp2(deviceToken, jwt, jsonBody);

      if (status === 200) {
        log.info("Push notification sent successfully", {
          deviceToken: deviceToken.substring(0, 8) + "...",
          apnsId,
        });
        return { success: true, apnsId };
      }

      let errorCode: string | undefined;
      try {
        const errorJson = JSON.parse(errorBody) as { reason?: string };
        errorCode = errorJson.reason;
      } catch {
        // Not JSON
      }
      log.error("Failed to send push notification", {
        status,
        error: errorBody,
        errorCode,
      });
      return { success: false, error: errorBody || `HTTP ${status}`, errorCode };
    } catch (error) {
      log.error("Error sending push notification", { error });
      return {
        success: false,
        error: error instanceof Error ? error.message : "Unknown error",
      };
    }
  }

  /**
   * Send a push notification to a device (with tracking)
   */
  async send(
    deviceToken: string,
    title: string,
    body: string,
    data?: Record<string, unknown>,
  ): Promise<APNSResponse> {
    // For backwards compatibility, just send without tracking
    const result = await this.sendRaw(deviceToken, title, body, data);
    return { success: result.success, error: result.error };
  }

  /**
   * Send a push notification to a user by their ID (with full tracking)
   */
  async sendToUser(
    userId: string,
    title: string,
    body: string,
    data?: Record<string, unknown>,
    options: SendNotificationOptions = {},
  ): Promise<APNSResponse> {
    // Import prisma dynamically to avoid circular dependencies
    const { prisma } = await import("../db");

    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { pushToken: true },
    });

    if (!user?.pushToken) {
      return { success: false, error: "User has no push token" };
    }

    // Create PushNotification row for delivery + open tracking (`notificationId` on the wire).
    const pushNotification = await PushNotificationRepository.create({
      userId,
      type: options.type || "SYSTEM",
      title,
      body,
      deviceToken: user.pushToken,
      payload: data as Prisma.InputJsonValue,
      sourceType: options.sourceType,
      sourceId: options.sourceId,
    });

    /** `notificationId` = PushNotification id for `/api/v1/push/track`; optional `inAppNotificationId` from caller. */
    const payloadWithTracking = {
      ...data,
      notificationId: pushNotification.id,
    };

    // Send the notification
    const result = await this.sendRaw(user.pushToken, title, body, payloadWithTracking);

    // Update notification record with result
    if (result.success) {
      await PushNotificationRepository.markSent(pushNotification.id, result.apnsId);
    } else {
      await PushNotificationRepository.markFailed(
        pushNotification.id,
        result.error || "Unknown error",
        result.errorCode,
      );

      // If token is invalid, clear it from the user to prevent repeated failures
      if (result.errorCode === "BadDeviceToken" || result.errorCode === "Unregistered") {
        log.info("Clearing invalid push token for user", { userId });
        await prisma.user.update({
          where: { id: userId },
          data: { pushToken: null },
        });
      }
    }

    return {
      success: result.success,
      error: result.error,
      notificationId: pushNotification.id,
    };
  }
}

export const apnsService = new APNSService();
