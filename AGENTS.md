# For The Plot - Agent/AI Development Guide

This document provides patterns, conventions, and guidelines for AI agents working on this codebase.

## Architecture Overview

### Layered Architecture

```
┌─────────────────────────────────────┐
│          UI Components              │  React components
├─────────────────────────────────────┤
│          React Hooks                │  Data fetching, state management
├─────────────────────────────────────┤
│          API Routes                 │  Next.js API endpoints (thin layer)
├─────────────────────────────────────┤
│          Services                   │  Business logic
├─────────────────────────────────────┤
│          Repositories               │  Data access layer
├─────────────────────────────────────┤
│          Prisma ORM                 │  Database queries
└─────────────────────────────────────┘
```

### Key Principles

1. **Separation of Concerns**
   - API routes should be thin - just auth, validation, calling services
   - Services contain business logic
   - Repositories handle all database operations
   - No Prisma calls outside repositories

2. **DRY (Don't Repeat Yourself)**
   - Reusable logic goes in services
   - Common patterns abstracted into utilities
   - Shared types defined once

3. **Type Safety**
   - TypeScript everywhere
   - Zod for runtime validation
   - Proper interfaces for all data structures

## Directory Structure

```
src/
├── app/                      # Next.js 15 app router
│   ├── api/                  # API routes (thin layer)
│   └── [pages]/              # Page components
├── components/               # React components
│   ├── bingo/               # Bingo-specific components
│   ├── feed/                # Social feed components
│   └── ui/                  # Reusable UI primitives
├── lib/
│   ├── repositories/        # Data access layer (Prisma)
│   ├── services/            # Business logic
│   ├── hooks/               # React Query hooks
│   ├── validations/         # Zod schemas
│   └── types/               # TypeScript interfaces
```

## Code Patterns

### 1. API Routes (Thin Layer)

```typescript
// ✅ GOOD: Thin, delegates to service
export async function POST(request: NextRequest) {
  try {
    const { user, error } = await requireAuth(request);
    if (error) return error;

    const body = await request.json();
    const validation = createCommentSchema.safeParse(body);
    if (!validation.success) {
      return NextResponse.json({ error: "Invalid data" }, { status: 400 });
    }

    const result = await FeedService.addComment(
      user.id,
      validation.data
    );

    return NextResponse.json(result);
  } catch (error) {
    return handleApiError(error);
  }
}

// ❌ BAD: Business logic in route
export async function POST(request: NextRequest) {
  // ... auth ...
  const feedItem = await prisma.feedItem.findUnique(...);
  const friendship = await prisma.friendship.findFirst(...);
  // ... lots of logic ...
}
```

### 2. Services (Business Logic)

```typescript
// ✅ GOOD: Clear business logic
export class FeedService {
  static async addComment(userId: string, data: CreateCommentInput): Promise<CommentOutput> {
    // Verify access
    const actorId = await this.verifyFeedItemAccess(data.feedItemId, userId);

    // Create comment
    const comment = await FeedRepository.createComment({
      ...data,
      authorId: userId,
    });

    // Send notification
    if (actorId !== userId) {
      await NotificationService.notifyComment(actorId, comment);
    }

    return this.formatComment(comment);
  }
}
```

### 3. Repositories (Data Access)

```typescript
// ✅ GOOD: Pure data operations
export class FeedRepository {
  static async createComment(
    data: CreateCommentData
  ): Promise<CommentWithAuthor> {
    return prisma.feedComment.create({
      data,
      include: { author: { select: authorSelect } },
    });
  }

  static async getFeedItems(
    actorIds: string[],
    cursor?: string,
    limit = 25
  ) {
    return prisma.feedItem.findMany({
      where: { actorId: { in: actorIds } },
      // ... query details ...
    });
  }
}

// ❌ BAD: Business logic in repository
export class FeedRepository {
  static async createComment(data: CreateCommentData) {
    // Check if users are friends (business logic - belongs in service!)
    const friendship = await prisma.friendship.findFirst(...);
    if (!friendship) throw new Error("Not friends");

    return prisma.feedComment.create({ data });
  }
}
```

### 4. Validation with Zod

```typescript
// Define schema
export const createCommentSchema = z.object({
  feedItemId: z.string().cuid(),
  body: z.string().min(1).max(500),
});

export type CreateCommentInput = z.infer<typeof createCommentSchema>;

// Use in API route
const validation = createCommentSchema.safeParse(body);
if (!validation.success) {
  return NextResponse.json(
    { error: "Invalid data", details: validation.error.issues },
    { status: 400 },
  );
}

const result = await FeedService.addComment(user.id, validation.data);
```

### 5. Type Definitions

```typescript
// ✅ GOOD: Clear, reusable types
export interface CommentWithAuthor {
  id: string;
  feedItemId: string;
  authorId: string;
  body: string;
  createdAt: Date;
  author: {
    id: string;
    username: string | null;
    name: string | null;
    image: string | null;
  };
}

// Input/Output types separate
export interface CreateCommentInput {
  feedItemId: string;
  body: string;
}

export interface CommentOutput {
  id: string;
  feedItemId: string;
  authorId: string;
  author: AuthorProfile;
  body: string;
  createdAt: string; // ISO string for API
}
```

### 6. Error Handling

```typescript
// Service layer throws typed errors
export class ServiceError extends Error {
  constructor(
    message: string,
    public code: "NOT_FOUND" | "UNAUTHORIZED" | "VALIDATION_ERROR" | "INTERNAL_ERROR",
    public statusCode: number,
  ) {
    super(message);
  }
}

// API route handles errors consistently
function handleApiError(error: unknown): Response {
  if (error instanceof ServiceError) {
    return NextResponse.json({ error: error.message }, { status: error.statusCode });
  }

  console.error("Unexpected error:", error);
  return NextResponse.json({ error: "Internal server error" }, { status: 500 });
}
```

## React Patterns

### 1. Custom Hooks

```typescript
// ✅ GOOD: Encapsulates related logic
export function useFeedItem(feedItemId: string) {
  const [showComments, setShowComments] = useState(false);
  const [allComments, setAllComments] = useState<Comment[]>([]);

  const fetchComments = useMutation({
    mutationFn: () => fetchAllComments(feedItemId),
    onSuccess: (data) => {
      setAllComments(data);
      setShowComments(true);
    },
  });

  return {
    showComments,
    allComments,
    loadAllComments: fetchComments.mutate,
    isLoading: fetchComments.isPending,
  };
}
```

### 2. Component Composition

```typescript
// ✅ GOOD: Small, focused components
export function FeedItemCard({ item }: { item: FeedItem }) {
  return (
    <Card>
      <FeedItemHeader actor={item.actor} createdAt={item.createdAt} />
      <FeedItemContent summary={item.summary} metadata={item.metadata} />
      <FeedItemActions item={item} />
      <FeedItemComments item={item} />
    </Card>
  );
}

// ❌ BAD: One giant component
export function FeedItemCard({ item }: { item: FeedItem }) {
  // 500 lines of code...
}
```

## Database Patterns

### 1. Prisma Best Practices

```typescript
// ✅ GOOD: Select only needed fields
const user = await prisma.user.findUnique({
  where: { id },
  select: {
    id: true,
    username: true,
    image: true,
  },
});

// ❌ BAD: Fetches everything
const user = await prisma.user.findUnique({ where: { id } });

// ✅ GOOD: Use transactions for related operations
await prisma.$transaction([
  prisma.feedComment.create({ data: commentData }),
  prisma.notification.create({ data: notificationData }),
]);
```

## Testing Patterns

### 1. Test Scripts

Place test scripts in `scripts/` directory:

- `test-notifications.ts` - Generate fake data for testing
- `backfill-*.ts` - Data migration scripts
- `clear-*.ts` - Cleanup scripts

### 2. Running Tests

```bash
# Run a test script
pnpm tsx scripts/test-notifications.ts

# Database push (dev only)
npx prisma db push

# Generate Prisma client
npx prisma generate
```

## Common Tasks

### Adding a New Feature

1. **Define Types** (`src/lib/types/`)

   ```typescript
   export interface NewFeature {
     id: string;
     // ... fields
   }
   ```

2. **Create Zod Schema** (`src/lib/validations/`)

   ```typescript
   export const createFeatureSchema = z.object({
     // ... validation rules
   });
   ```

3. **Add Repository Methods** (`src/lib/repositories/`)

   ```typescript
   export class FeatureRepository {
     static async create(data: CreateFeatureData) {
       return prisma.feature.create({ data });
     }
   }
   ```

4. **Create Service** (`src/lib/services/`)

   ```typescript
   export class FeatureService {
     static async createFeature(userId: string, data: CreateFeatureInput) {
       // Business logic
       return FeatureRepository.create(data);
     }
   }
   ```

5. **Add API Route** (`src/app/api/features/route.ts`)

   ```typescript
   export async function POST(request: NextRequest) {
     const { user, error } = await requireAuth(request);
     // ... validation, call service
   }
   ```

6. **Create React Hook** (`src/lib/hooks/`)

   ```typescript
   export function useFeature() {
     return useMutation({
       mutationFn: (data) => fetch("/api/features", {...}),
     });
   }
   ```

7. **Build UI Component** (`src/components/`)
   ```typescript
   export function FeatureComponent() {
     const mutation = useFeature();
     // ... UI
   }
   ```

## Code Style

- **Naming**: camelCase for functions/variables, PascalCase for components/classes
- **File names**: kebab-case for files (e.g., `feed-item-card.tsx`)
- **Lowercase**: All user-facing text is lowercase (except proper nouns)
- **Formatting**: Use Prettier (configured in project)
- **Imports**: Group by external, internal, relative

## Performance

- Use React Query for caching
- Implement pagination/infinite scroll for lists
- Select only needed fields in Prisma queries
- Index frequently queried database columns
- Lazy load components when appropriate

## Security

- Always use `requireAuth` in API routes
- Validate all inputs with Zod
- Check permissions in service layer
- Never trust client-side data
- Use Prisma parameterized queries (prevents SQL injection)

## Debugging

- Use repository pattern to make testing easier
- Add logging in services (not routes)
- Use TypeScript strict mode
- Check linter errors before committing

---

**Remember**: When in doubt, favor separation of concerns and explicit code over clever abstractions.
