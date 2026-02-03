-- Add notification preferences field to User table
-- Stores user's preferences for which push notifications they want to receive

ALTER TABLE "User" ADD COLUMN "notificationPreferences" JSONB;

