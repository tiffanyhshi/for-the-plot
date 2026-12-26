-- Add soft-delete timestamps to ProgressUpdate and FeedItem,
-- and create FeedItemAuditLog to track edit, mark_done, visibility_change, and delete actions.

ALTER TABLE "ProgressUpdate" ADD COLUMN IF NOT EXISTS "deletedAt" TIMESTAMP(3);
ALTER TABLE "FeedItem" ADD COLUMN IF NOT EXISTS "deletedAt" TIMESTAMP(3);

CREATE INDEX IF NOT EXISTS "ProgressUpdate_deletedAt_idx" ON "ProgressUpdate"("deletedAt");
CREATE INDEX IF NOT EXISTS "FeedItem_deletedAt_idx" ON "FeedItem"("deletedAt");

DO $$ BEGIN
    CREATE TYPE "FeedAuditAction" AS ENUM ('EDIT', 'MARK_DONE', 'VISIBILITY_CHANGE', 'DELETE');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE "FeedAuditTargetType" AS ENUM ('FEED_ITEM', 'PROGRESS_UPDATE');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

CREATE TABLE IF NOT EXISTS "FeedItemAuditLog" (
    "id" TEXT NOT NULL,
    "actorId" TEXT NOT NULL,
    "targetType" "FeedAuditTargetType" NOT NULL,
    "targetId" TEXT NOT NULL,
    "feedItemId" TEXT,
    "progressUpdateId" TEXT,
    "cellId" TEXT,
    "action" "FeedAuditAction" NOT NULL,
    "before" JSONB,
    "after" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "FeedItemAuditLog_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "FeedItemAuditLog_actorId_createdAt_idx" ON "FeedItemAuditLog"("actorId", "createdAt");
CREATE INDEX IF NOT EXISTS "FeedItemAuditLog_targetType_targetId_createdAt_idx" ON "FeedItemAuditLog"("targetType", "targetId", "createdAt");
CREATE INDEX IF NOT EXISTS "FeedItemAuditLog_feedItemId_createdAt_idx" ON "FeedItemAuditLog"("feedItemId", "createdAt");
CREATE INDEX IF NOT EXISTS "FeedItemAuditLog_progressUpdateId_createdAt_idx" ON "FeedItemAuditLog"("progressUpdateId", "createdAt");
CREATE INDEX IF NOT EXISTS "FeedItemAuditLog_action_createdAt_idx" ON "FeedItemAuditLog"("action", "createdAt");

DO $$ BEGIN
    ALTER TABLE "FeedItemAuditLog" ADD CONSTRAINT "FeedItemAuditLog_actorId_fkey" FOREIGN KEY ("actorId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;
