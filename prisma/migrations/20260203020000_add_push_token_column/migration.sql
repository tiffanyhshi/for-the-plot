-- Add pushToken column to User table if it doesn't exist
-- This column stores the APNS device token for push notifications

DO $$ 
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'User' AND column_name = 'pushToken'
    ) THEN
        ALTER TABLE "User" ADD COLUMN "pushToken" TEXT;
    END IF;
END $$;

