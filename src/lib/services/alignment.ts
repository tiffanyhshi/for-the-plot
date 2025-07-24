import { prisma } from '../db'
import { NotificationType } from '../../../generated/prisma'

export interface AlignmentPoint {
  x: number
  y: number
}

export interface SubmissionResult {
  success: boolean
  submission?: {
    id: string
    x: number
    y: number
    submittedAt: Date
  }
  error?: string
}

export class AlignmentService {
  static async submitAlignment(
    userId: string, 
    point: AlignmentPoint, 
    groupId?: string
  ): Promise<SubmissionResult> {
    try {
      // Validate point coordinates
      if (point.x < -10 || point.x > 10 || point.y < -10 || point.y > 10) {
        return {
          success: false,
          error: 'Coordinates must be between -10 and 10'
        }
      }

      // Check if user exists
      const user = await prisma.user.findUnique({
        where: { id: userId },
        include: { streak: true }
      })

      if (!user) {
        return {
          success: false,
          error: 'User not found'
        }
      }

      // If groupId provided, verify membership
      if (groupId) {
        const membership = await prisma.groupMembership.findUnique({
          where: {
            groupId_userId: {
              groupId,
              userId
            }
          }
        })

        if (!membership) {
          return {
            success: false,
            error: 'User is not a member of this group'
          }
        }
      }

      // Create submission
      const submission = await prisma.alignmentSubmission.create({
        data: {
          userId,
          groupId,
          x: point.x,
          y: point.y
        }
      })

      // Update or create user streak
      await this.updateUserStreak(userId)

      // Notify group members if this is a group submission
      if (groupId) {
        await this.notifyGroupMembers(groupId, userId, user.name || user.email)
      }

      return {
        success: true,
        submission: {
          id: submission.id,
          x: submission.x,
          y: submission.y,
          submittedAt: submission.submittedAt
        }
      }
    } catch (error) {
      console.error('Error submitting alignment:', error)
      return {
        success: false,
        error: 'Failed to submit alignment'
      }
    }
  }

  static async getGroupSubmissions(groupId: string, userId: string) {
    try {
      // Verify user is member of group
      const membership = await prisma.groupMembership.findUnique({
        where: {
          groupId_userId: {
            groupId,
            userId
          }
        }
      })

      if (!membership) {
        throw new Error('User is not a member of this group')
      }

      const submissions = await prisma.alignmentSubmission.findMany({
        where: { groupId },
        include: {
          user: {
            select: {
              id: true,
              name: true,
              email: true
            }
          }
        },
        orderBy: { submittedAt: 'desc' }
      })

      return submissions.map(submission => ({
        id: submission.id,
        x: submission.x,
        y: submission.y,
        submittedAt: submission.submittedAt,
        user: {
          id: submission.user.id,
          name: submission.user.name || submission.user.email.split('@')[0]
        }
      }))
    } catch (error) {
      console.error('Error fetching group submissions:', error)
      throw error
    }
  }

  private static async updateUserStreak(userId: string) {
    const today = new Date()
    today.setHours(0, 0, 0, 0)
    
    const yesterday = new Date(today)
    yesterday.setDate(yesterday.getDate() - 1)

    const existingStreak = await prisma.userStreak.findUnique({
      where: { userId }
    })

    if (!existingStreak) {
      // Create new streak
      await prisma.userStreak.create({
        data: {
          userId,
          count: 1,
          lastSubmitted: new Date()
        }
      })
      return
    }

    const lastSubmitted = new Date(existingStreak.lastSubmitted)
    lastSubmitted.setHours(0, 0, 0, 0)

    if (lastSubmitted.getTime() === today.getTime()) {
      // Already submitted today, no change
      return
    } else if (lastSubmitted.getTime() === yesterday.getTime()) {
      // Consecutive day, increment streak
      await prisma.userStreak.update({
        where: { userId },
        data: {
          count: existingStreak.count + 1,
          lastSubmitted: new Date()
        }
      })

      // Check for milestone notifications
      const newCount = existingStreak.count + 1
      if (newCount % 7 === 0) {
        await prisma.notification.create({
          data: {
            userId,
            type: NotificationType.STREAK_MILESTONE,
            title: `${newCount} Day Streak!`,
            message: `Congratulations! You've maintained a ${newCount}-day alignment submission streak.`
          }
        })
      }
    } else {
      // Streak broken, reset to 1
      await prisma.userStreak.update({
        where: { userId },
        data: {
          count: 1,
          lastSubmitted: new Date()
        }
      })
    }
  }

  private static async notifyGroupMembers(groupId: string, submitterId: string, submitterName: string) {
    const members = await prisma.groupMembership.findMany({
      where: {
        groupId,
        userId: { not: submitterId }
      },
      include: {
        user: true
      }
    })

    const notifications = members.map(member => ({
      userId: member.userId,
      type: NotificationType.GROUP_SUBMISSION,
      title: 'New Group Submission',
      message: `${submitterName} submitted a new alignment to your group.`
    }))

    if (notifications.length > 0) {
      await prisma.notification.createMany({
        data: notifications
      })
    }
  }
} 