# For The Plot - Alignment Chart Social App

A full-stack social application for creating and sharing alignment chart submissions with friends. Built with Next.js, Prisma, and deployed on Render.

## 🎯 Features

- **Alignment Submissions**: Submit your position on the classic alignment chart (-10 to +10 scale)
- **Friend Groups**: Create groups and see how your friends align
- **Streak Tracking**: Daily submission streaks with milestone notifications
- **Real-time Notifications**: Get notified when friends submit alignments
- **Leaderboards**: See who has the longest streaks
- **Google OAuth**: Secure authentication with Google

## 🏗️ Architecture

This project follows a **clean architecture pattern** with strict separation of concerns:

```
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│   API Routes    │───▶│    Services     │───▶│  Repositories   │
│ (Presentation)  │    │   (Business)    │    │     (Data)      │
└─────────────────┘    └─────────────────┘    └─────────────────┘
```

- **API Routes**: Handle HTTP requests, authentication, and validation
- **Services**: Implement business logic and orchestrate repositories
- **Repositories**: Manage all database operations with Prisma

## 🚀 Quick Start

### Prerequisites

- Node.js 18+
- pnpm
- PostgreSQL database (we recommend [Neon](https://neon.tech/))
- Google OAuth credentials

### Installation

1. **Clone and install dependencies**:

   ```bash
   git clone <your-repo>
   cd for-the-plot
   pnpm install
   ```

2. **Set up environment variables**:

   ```bash
   cp .env.example .env.local
   ```

   Fill in your `.env.local`:

   ```env
   DATABASE_URL="postgresql://username:password@host/database"
   NEXTAUTH_SECRET="your-secret-key"
   NEXTAUTH_URL="http://localhost:3000"
   GOOGLE_CLIENT_ID="your-google-client-id"
   GOOGLE_CLIENT_SECRET="your-google-client-secret"
   ```

3. **Set up the database**:

   ```bash
   pnpm prisma generate
   pnpm prisma db push
   ```

4. **Start development server**:
   ```bash
   pnpm dev
   ```

Visit `http://localhost:3000` to see your app!

## 📋 Available Scripts

```bash
# Development
pnpm dev              # Start development server with Turbopack
pnpm build            # Build for production
pnpm start            # Start production server

# Database
pnpm db:push          # Push schema to database
pnpm db:migrate       # Run migrations

# Code Quality
pnpm lint             # Run ESLint
pnpm format           # Check code formatting
pnpm format-fix       # Auto-fix code formatting with Prettier
```

## 🎨 Code Style

This project uses Prettier for consistent code formatting. Before committing:

```bash
pnpm run format-fix   # Auto-format all files
```

## 📊 Database Schema

The app uses the following main entities:

- **User**: Google OAuth users with streaks
- **AlignmentSubmission**: Individual chart submissions
- **FriendGroup**: Groups for sharing alignments
- **UserStreak**: Daily submission streak tracking
- **Notification**: Real-time user notifications

## 🌐 API Endpoints

### Authentication

- `GET/POST /api/auth/[...nextauth]` - NextAuth.js authentication

### Alignments

- `POST /api/alignment/submit` - Submit new alignment
- `GET /api/group/[groupId]/submissions` - Get group submissions

### Streaks

- `GET /api/streak` - Get user streak info
- `DELETE /api/streak` - Reset user streak
- `GET /api/streak/leaderboard` - Get streak leaderboard

### Notifications

- `GET /api/notifications` - Get user notifications
- `PATCH /api/notifications` - Mark all as read
- `GET /api/notifications/unread-count` - Get unread count

### Health

- `GET /api/health` - Health check endpoint

For detailed API documentation, see [API.md](./API.md).

## 🚀 Deployment

This app is configured for deployment on [Render](https://render.com/).

### Quick Deploy

1. **Database Setup**: Create a PostgreSQL database on [Neon](https://neon.tech/)

2. **Google OAuth**: Set up OAuth app in [Google Cloud Console](https://console.cloud.google.com/)

3. **Deploy to Render**:
   - Connect your GitHub repository
   - Use the included `render.yaml` configuration
   - Set environment variables in Render dashboard

4. **Database Migration**: After deployment, run:
   ```bash
   pnpm db:push
   ```

For detailed deployment instructions, see [DEPLOYMENT.md](./DEPLOYMENT.md).

## 📖 Documentation

- [API Documentation](./API.md) - Complete API reference
- [Architecture Guide](./ARCHITECTURE.md) - Detailed architecture explanation
- [Deployment Guide](./DEPLOYMENT.md) - Step-by-step deployment instructions

## 🛠️ Tech Stack

- **Framework**: Next.js 15 with App Router
- **Database**: PostgreSQL with Prisma ORM
- **Authentication**: NextAuth.js with Google OAuth
- **Deployment**: Render
- **Styling**: Tailwind CSS
- **Language**: TypeScript
- **Package Manager**: pnpm

## 🏃‍♂️ Development Workflow

1. **Feature Development**:
   - Create repository methods for new data operations
   - Implement business logic in services
   - Add API routes for HTTP handling

2. **Code Quality**:
   - Run `pnpm format-fix` before committing
   - Ensure `pnpm build` passes
   - Follow the architecture guidelines in [ARCHITECTURE.md](./ARCHITECTURE.md)

3. **Testing**:
   - Test API endpoints with tools like Postman
   - Verify database operations work correctly
   - Check authentication flow

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch: `git checkout -b feature/amazing-feature`
3. Make your changes following the architecture guidelines
4. Format your code: `pnpm format-fix`
5. Commit your changes: `git commit -m 'Add amazing feature'`
6. Push to the branch: `git push origin feature/amazing-feature`
7. Open a Pull Request

## 📝 License

This project is licensed under the MIT License.

## ⚡ Performance

- **Build time**: ~1s with Turbopack in development
- **Type-safe**: Full TypeScript coverage across all layers
- **Clean Architecture**: Maintainable and testable codebase
- **Production ready**: Optimized builds with Next.js

---

Built with ❤️ for creating meaningful social connections through alignment charts.
