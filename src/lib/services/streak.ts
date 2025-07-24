import { StreakRepository } from "../repositories/streak.repository";

export interface StreakInfo {
  count: number;
  lastSubmitted: Date;
  canSubmitToday: boolean;
}

export class StreakService {
  static async getUserStreak(userId: string): Promise<StreakInfo | null> {
    try {
      const streak = await StreakRepository.findByUserId(userId);

      if (!streak) {
        return null;
      }

      const today = new Date();
      today.setHours(0, 0, 0, 0);

      const lastSubmitted = new Date(streak.lastSubmitted);
      lastSubmitted.setHours(0, 0, 0, 0);

      const canSubmitToday = lastSubmitted.getTime() !== today.getTime();

      return {
        count: streak.count,
        lastSubmitted: streak.lastSubmitted,
        canSubmitToday,
      };
    } catch (error) {
      console.error("Error fetching user streak:", error);
      throw error;
    }
  }

  static async resetUserStreak(userId: string): Promise<void> {
    try {
      await StreakRepository.delete(userId);
    } catch (error) {
      console.error("Error resetting user streak:", error);
      throw error;
    }
  }

  static async getStreakLeaderboard(limit: number = 10) {
    try {
      const streaks = await StreakRepository.findTopStreaks(limit);

      return streaks.map((streak) => ({
        userId: streak.userId,
        userName: streak.user.name || streak.user.email.split("@")[0],
        count: streak.count,
        lastSubmitted: streak.lastSubmitted,
      }));
    } catch (error) {
      console.error("Error fetching streak leaderboard:", error);
      throw error;
    }
  }
}
