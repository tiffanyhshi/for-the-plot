import { createRequestLogger } from "./logger.service";

const log = createRequestLogger("apns-service", "PUSH");

interface APNSPayload {
  aps: {
    alert: {
      title: string;
      body: string;
    };
    sound?: string;
    badge?: number;
  };
  data?: Record<string, unknown>;
}

interface APNSResponse {
  success: boolean;
  error?: string;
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

  constructor() {
    this.teamId = process.env.APNS_TEAM_ID || "";
    this.keyId = process.env.APNS_KEY_ID || "";
    this.privateKey = (process.env.APNS_KEY_CONTENT || "").replace(/\\n/g, "\n");
    this.bundleId = process.env.APNS_BUNDLE_ID || "com.tiffanyshi.fortheplot";
    this.isProduction = process.env.APNS_PRODUCTION === "true";
  }

  private get host(): string {
    return this.isProduction ? "api.push.apple.com" : "api.sandbox.push.apple.com";
  }

  private isConfigured(): boolean {
    return !!(this.teamId && this.keyId && this.privateKey && this.bundleId);
  }

  /**
   * Generate a JWT token for APNS authentication
   */
  private async generateJWT(): Promise<string> {
    // Check if we have a valid cached token (tokens are valid for 1 hour, we refresh at 55 min)
    const now = Math.floor(Date.now() / 1000);
    if (this.jwtToken && this.jwtTokenExpiry > now) {
      return this.jwtToken;
    }

    // Import crypto for JWT signing
    const crypto = await import("crypto");

    // JWT Header
    const header = {
      alg: "ES256",
      kid: this.keyId,
    };

    // JWT Payload
    const payload = {
      iss: this.teamId,
      iat: now,
    };

    // Base64url encode
    const base64url = (data: object | Buffer): string => {
      const str =
        typeof data === "object" && !(data instanceof Buffer)
          ? JSON.stringify(data)
          : data.toString("base64");
      return Buffer.from(str)
        .toString("base64")
        .replace(/=/g, "")
        .replace(/\+/g, "-")
        .replace(/\//g, "_");
    };

    const headerEncoded = base64url(header);
    const payloadEncoded = base64url(payload);
    const signatureInput = `${headerEncoded}.${payloadEncoded}`;

    // Sign with ES256
    const sign = crypto.createSign("SHA256");
    sign.update(signatureInput);
    const signature = sign.sign(this.privateKey);

    // Convert DER signature to raw r||s format for JWT
    const derToRaw = (der: Buffer): Buffer => {
      // DER format: 0x30 [total-len] 0x02 [r-len] [r] 0x02 [s-len] [s]
      let offset = 2; // Skip 0x30 and total length

      // Read r
      offset++; // Skip 0x02
      const rLen = der[offset++];
      let r = der.subarray(offset, offset + rLen);
      offset += rLen;

      // Read s
      offset++; // Skip 0x02
      const sLen = der[offset++];
      let s = der.subarray(offset, offset + sLen);

      // Remove leading zeros if present (DER adds them for sign)
      if (r.length === 33 && r[0] === 0) r = r.subarray(1);
      if (s.length === 33 && s[0] === 0) s = s.subarray(1);

      // Pad to 32 bytes if needed
      const rPadded = Buffer.alloc(32);
      const sPadded = Buffer.alloc(32);
      r.copy(rPadded, 32 - r.length);
      s.copy(sPadded, 32 - s.length);

      return Buffer.concat([rPadded, sPadded]);
    };

    const rawSignature = derToRaw(signature);
    const signatureEncoded = rawSignature
      .toString("base64")
      .replace(/=/g, "")
      .replace(/\+/g, "-")
      .replace(/\//g, "_");

    this.jwtToken = `${signatureInput}.${signatureEncoded}`;
    this.jwtTokenExpiry = now + 55 * 60; // 55 minutes

    return this.jwtToken;
  }

  /**
   * Send a push notification to a device
   */
  async send(
    deviceToken: string,
    title: string,
    body: string,
    data?: Record<string, unknown>,
  ): Promise<APNSResponse> {
    if (!this.isConfigured()) {
      log.warn("APNS not configured - skipping push notification");
      return { success: false, error: "APNS not configured" };
    }

    if (!deviceToken) {
      return { success: false, error: "No device token provided" };
    }

    try {
      const jwt = await this.generateJWT();

      const payload: APNSPayload = {
        aps: {
          alert: { title, body },
          sound: "default",
        },
        data,
      };

      const response = await fetch(`https://${this.host}/3/device/${deviceToken}`, {
        method: "POST",
        headers: {
          authorization: `bearer ${jwt}`,
          "apns-topic": this.bundleId,
          "apns-push-type": "alert",
          "apns-priority": "10",
          "content-type": "application/json",
        },
        body: JSON.stringify(payload),
      });

      if (response.ok) {
        log.info("Push notification sent successfully", {
          deviceToken: deviceToken.substring(0, 8) + "...",
        });
        return { success: true };
      } else {
        const errorBody = await response.text();
        log.error("Failed to send push notification", {
          status: response.status,
          error: errorBody,
        });
        return { success: false, error: errorBody };
      }
    } catch (error) {
      log.error("Error sending push notification", { error });
      return {
        success: false,
        error: error instanceof Error ? error.message : "Unknown error",
      };
    }
  }

  /**
   * Send a push notification to a user by their ID
   */
  async sendToUser(
    userId: string,
    title: string,
    body: string,
    data?: Record<string, unknown>,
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

    return this.send(user.pushToken, title, body, data);
  }
}

export const apnsService = new APNSService();
