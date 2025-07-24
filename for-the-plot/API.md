# Alignment Chart Social App - API Documentation

This backend provides a complete API for an alignment chart social application with authentication, streak tracking, and group notifications.

## Environment Variables Required

```env
DATABASE_URL="postgresql://username:password@localhost:5432/alignment_chart_db"
NEXTAUTH_SECRET="d/E+TWuovzGKWwXwLU2hmN2eWTGm1HyLsckHa1uqrQo="
NEXTAUTH_URL="http://localhost:3000"
GOOGLE_CLIENT_ID="1001187290146-vqj1rll9250g11kqbeab0btl8a000te9.apps.googleusercontent.com"
GOOGLE_CLIENT_SECRET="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"
```

## Authentication

All API routes require authentication via NextAuth session. Include the session cookie in requests.

## API Endpoints

### Alignment Submission

**POST** `/api/alignment/submit`
Submit an alignment point for the current user.

```json
{
  "x": -5.2,
  "y": 3.7,
  "groupId": "optional-group-id"
}
```

Response:

```json
{
  "success": true,
  "submission": {
    "id": "submission-id",
    "x": -5.2,
    "y": 3.7,
    "submittedAt": "2024-01-01T12:00:00Z"
  }
}
```

### Group Submissions

**GET** `/api/group/[groupId]/submissions`
Get all submissions for a specific group (requires group membership).

Response:

```json
{
  "submissions": [
    {
      "id": "submission-id",
      "x": -5.2,
      "y": 3.7,
      "submittedAt": "2024-01-01T12:00:00Z",
      "user": {
        "id": "user-id",
        "name": "User Name"
      }
    }
  ]
}
```

### Streak Management

**GET** `/api/streak`
Get current user's streak information.

Response:

```json
{
  "streak": {
    "count": 7,
    "lastSubmitted": "2024-01-01T12:00:00Z",
    "canSubmitToday": false
  }
}
```

**DELETE** `/api/streak`
Reset current user's streak.

Response:

```json
{
  "success": true,
  "message": "Streak reset successfully"
}
```

**GET** `/api/streak/leaderboard?limit=10`
Get streak leaderboard (default limit: 10, max: 100).

Response:

```json
{
  "leaderboard": [
    {
      "userId": "user-id",
      "userName": "User Name",
      "count": 15,
      "lastSubmitted": "2024-01-01T12:00:00Z"
    }
  ]
}
```

### Notifications

**GET** `/api/notifications?limit=20`
Get user's notifications (default limit: 20, max: 100).

Response:

```json
{
  "notifications": [
    {
      "id": "notification-id",
      "type": "GROUP_SUBMISSION",
      "title": "New Group Submission",
      "message": "User submitted a new alignment to your group.",
      "read": false,
      "createdAt": "2024-01-01T12:00:00Z"
    }
  ]
}
```

**PATCH** `/api/notifications`
Mark all notifications as read.

**PATCH** `/api/notifications/[notificationId]`
Mark specific notification as read.

**GET** `/api/notifications/unread-count`
Get count of unread notifications.

Response:

```json
{
  "unreadCount": 3
}
```

## Database Setup

1. Set up a Neon PostgreSQL database
2. Add DATABASE_URL to environment variables
3. Run Prisma commands:

```bash
pnpm prisma generate
pnpm prisma db push
```

## Architecture

This backend follows a **clean architecture pattern** with strict separation of concerns:

- **API Routes** (Presentation Layer) - Handle HTTP requests and responses
- **Services** (Business Layer) - Implement business logic and orchestrate repositories
- **Repositories** (Data Layer) - Handle all database operations

See `ARCHITECTURE.md` for detailed documentation on the layered architecture.

## Deployment

See `DEPLOYMENT.md` for complete deployment guide to Render.

**Important**: Update your Google OAuth settings with production URLs before deploying!

## Features

- **Clean Architecture** with repository pattern for maintainability
- **Type-safe API routes** with input validation
- **Authentication** via NextAuth with Google OAuth
- **Streak tracking** with daily submission logic
- **Group notifications** when members submit alignments
- **Milestone notifications** for streak achievements (every 7 days)
- **Membership verification** for group access
- **Error handling** with proper HTTP status codes
- **Rate limiting** built into query parameters

## Business Logic

- Alignment coordinates must be between -10 and 10
- Streaks increment on consecutive daily submissions
- Streaks reset if a day is missed
- Group notifications sent to all members except submitter
- Milestone notifications created automatically
- Users can only access groups they're members of
