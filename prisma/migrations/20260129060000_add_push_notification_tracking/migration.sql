-- Add push notification tracking table
-- Stores record of all notifications sent via APNS with delivery and engagement tracking

-- Create enum for notification status
CREATE TYPE "PushNotificationStatus" AS ENUM ('PENDING', 'SENT', 'DELIVERED', 'FAILED', 'INVALID_TOKEN');

-- Create enum for notification type
CREATE TYPE "PushNotificationType" AS ENUM ('FRIEND_REQUEST', 'FRIEND_ACCEPTED', 'COMMENT_RECEIVED', 'REACTION_RECEIVED', 'MENTION', 'GOAL_REMINDER', 'STREAK_REMINDER', 'MARKETING', 'SYSTEM');

-- Create PushNotification table
CREATE TABLE "PushNotification" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "type" "PushNotificationType" NOT NULL,
    "title" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "payload" JSONB,
    "deviceToken" TEXT NOT NULL,
    "status" "PushNotificationStatus" NOT NULL DEFAULT 'PENDING',
    "apnsId" TEXT,
    "errorMessage" TEXT,
    "errorCode" TEXT,
    "sentAt" TIMESTAMP(3),
    "deliveredAt" TIMESTAMP(3),
    "openedAt" TIMESTAMP(3),
    "dismissedAt" TIMESTAMP(3),
    "sourceType" TEXT,
    "sourceId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PushNotification_pkey" PRIMARY KEY ("id")
);

-- Create indexes for efficient querying
CREATE INDEX "PushNotification_userId_createdAt_idx" ON "PushNotification"("userId", "createdAt");
CREATE INDEX "PushNotification_userId_status_idx" ON "PushNotification"("userId", "status");
CREATE INDEX "PushNotification_status_createdAt_idx" ON "PushNotification"("status", "createdAt");
CREATE INDEX "PushNotification_type_createdAt_idx" ON "PushNotification"("type", "createdAt");
CREATE INDEX "PushNotification_sentAt_idx" ON "PushNotification"("sentAt");
CREATE INDEX "PushNotification_openedAt_idx" ON "PushNotification"("openedAt");
CREATE INDEX "PushNotification_sourceType_sourceId_idx" ON "PushNotification"("sourceType", "sourceId");

-- Add foreign key constraint
ALTER TABLE "PushNotification" ADD CONSTRAINT "PushNotification_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

