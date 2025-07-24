import { prisma } from '../db'

export interface StreakInfo {
  count: number
  lastSubmitted: Date
  canSubmitToday: boolean
}

export class StreakService {
  static async getUserStreak(userId: string): Promise<StreakInfo | null> {
    try {
      const streak = await prisma.userStreak.findUnique({
        where: { userId }
      })

      if (!streak) {
        return null
      }

      const today = new Date()
      today.setHours(0, 0, 0, 0)
      
      const lastSubmitted = new Date(streak.lastSubmitted)
      lastSubmitted.setHours(0, 0, 0, 0)

      const canSubmitToday = lastSubmitted.getTime() !== today.getTime()

      return {
        count: streak.count,
        lastSubmitted: streak.lastSubmitted,
        canSubmitToday
      }
    } catch (error) {
      console.error('Error fetching user streak:', error)
      throw error
    }
  }

  static async resetUserStreak(userId: string): Promise<void> {
    try {
      await prisma.userStreak.delete({
        where: { userId }
      })
    } catch (error) {
      if (error.code === 'P2025') {
        // Record not found, already reset
        return
      }
      console.error('Error resetting user streak:', error)
      throw error
    }
  }

  static async getStreakLeaderboard(limit: number = 10) {
    try {
      const streaks = await prisma.userStreak.findMany({
        include: {
          user: {
            select: {
              id: true,
              name: true,
              email: true
            }
          }
        },
        orderBy: {
          count: 'desc'
        },
        take: limit
      })

      return streaks.map(streak => ({
        userId: streak.userId,
        userName: streak.user.name || streak.user.email.split('@')[0],
        count: streak.count,
        lastSubmitted: streak.lastSubmitted
      }))
    } catch (error) {
      console.error('Error fetching streak leaderboard:', error)
      throw error
    }
  }
} 