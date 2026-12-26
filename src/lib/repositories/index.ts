// Repository exports for clean separation of concerns
export { UserRepository } from "./user.repository";
export { AlignmentRepository } from "./alignment.repository";
export { StreakRepository } from "./streak.repository";
export { NotificationRepository } from "./notification.repository";
export { GroupRepository } from "./group.repository";
export { SessionRepository } from "./session.repository";
export { BingoRepository } from "./bingo.repository";
export { FeedRepository } from "./feed.repository";
export { FeedAuditRepository } from "./feed-audit.repository";
export { FeedMutationRepository } from "./feed-mutation.repository";
export { ProgressUpdateRepository } from "./progress-update.repository";
export { AppOpenRepository } from "./app-open.repository";
export { PushNotificationRepository } from "./push-notification.repository";

// Re-export types for convenience
export type { UserWithStreak } from "./user.repository";
export type { AlignmentSubmissionWithUser } from "./alignment.repository";
export type { StreakWithUser, CreateStreakData, UpdateStreakData } from "./streak.repository";
export type {
  CreateNotificationData,
  CreateManyNotificationsData,
} from "./notification.repository";
export type { GroupWithMembers } from "./group.repository";
export type {
  BingoCellWithImage,
  BingoCardWithCells,
  CreateBingoCardData,
  UpdateBingoCardData,
  UpdateBingoCellData,
  CreateBingoImageData,
} from "./bingo.repository";
export type {
  CreateCommentData as CreateFeedCommentData,
  CreateReactionData as CreateFeedReactionData,
  CommentWithAuthor as FeedCommentWithAuthor,
} from "./feed.repository";
export type {
  CreateProgressUpdateData,
  CreateProgressUpdatePhotoData,
  CreateCommentData as CreateProgressUpdateCommentData,
  CreateReactionData as CreateProgressUpdateReactionData,
  CommentWithAuthor as ProgressUpdateCommentWithAuthor,
  ProgressUpdateWithDetails,
} from "./progress-update.repository";
export type {
  CreateAppOpenData,
  UpdateAppOpenData,
  AppOpenWithDuration,
} from "./app-open.repository";
