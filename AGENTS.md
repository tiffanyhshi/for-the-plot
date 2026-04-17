# For The Plot - Agent/AI Development Guide

This document provides critical guidelines for AI agents working on this codebase.

## ⚠️ Critical: Database Safety

**PRODUCTION AND LOCAL DATABASE ARE THE SAME.**

Before running ANY script or operation that:

- Modifies data
- Deletes data
- Runs migrations
- Backfills data

**YOU MUST ASK THE USER FOR EXPLICIT PERMISSION FIRST.**

Example:

> "This script will delete all notifications older than 30 days. This will affect the production database. Should I proceed?"

## Logging Guidelines

### Always Use the Logger Service

**NEVER use `console.log`, `console.error`, `console.warn`, or `console.info` directly.**

Instead, use the structured logger from `@/lib/services/logger.service`:

```typescript
// In API routes
import { createRequestLogger } from "@/lib/services/logger.service";

const log = createRequestLogger("/api/your-route", "POST");
log.info("Processing request", { userId, data });
log.error("Failed to process", { error });

// In services
import { serviceLoggers } from "@/lib/services/logger.service";

const log = serviceLoggers.bingo;
log.info("Creating bingo card", { userId });
```

### For Client-Side Code

- Remove debug `console.log` statements entirely
- For error handling, either:
  - Show user-facing feedback via `toast.error()` from Sonner
  - Use empty catch blocks for non-critical errors
  - Keep the catch block minimal without logging

The logger outputs structured JSON to stdout/stderr, which is captured by:

- Vercel's log aggregation
- Any container runtime (Docker, etc.)
- Server process managers

## Component Architecture

### Componentize Everything

- Break large components into smaller, focused pieces
- Each component should do ONE thing well
- Extract reusable logic into custom hooks
- Keep components under ~200 lines when possible

```typescript
// ✅ Good: Focused components
<FeedItemCard>
  <FeedItemHeader />
  <FeedItemContent />
  <FeedItemActions />
  <FeedItemComments />
</FeedItemCard>

// ❌ Bad: One giant component
<FeedItemCard>
  {/* 500 lines of JSX */}
</FeedItemCard>
```

### Hook Extraction

Extract related state and logic into custom hooks:

```typescript
// ✅ Good: Encapsulated logic
function useFeedItem(feedItemId: string) {
  const [showComments, setShowComments] = useState(false);
  const mutation = useAddComment();
  // ... related logic
  return { showComments, addComment, ... };
}

// ❌ Bad: All state in component
function FeedItemCard() {
  const [showComments, setShowComments] = useState(false);
  const [allComments, setAllComments] = useState([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  // ... 20 more useState calls
}
```

## Mobile-First Development

### Prioritize Mobile UX Over Desktop

This is primarily a mobile app. Always:

1. **Design for mobile first**, then adapt for larger screens
2. **Test on mobile devices** (iOS/Android simulators) before desktop
3. **Touch targets**: Minimum 44x44px tap targets
4. **Typography**: Use `text-base` (16px) minimum for inputs to prevent iOS zoom
5. **Spacing**: Use larger padding/margins for touch interfaces

```typescript
// ✅ Good: Mobile-first responsive
<button className="px-4 py-3 text-base sm:px-3 sm:py-2 sm:text-sm">

// ❌ Bad: Desktop-first
<button className="px-2 py-1 text-sm md:px-4 md:py-3 md:text-base">
```

### Mobile UX Patterns

- Use bottom sheets instead of modals when appropriate
- Implement pull-to-refresh where users expect it
- Support swipe gestures for navigation
- Avoid hover-only interactions

## Capacitor Compatibility

### Ensure Everything is Capacitor-Friendly

This app runs as a native iOS app via Capacitor.

**Always consider:**

1. **No `window.location.reload()`** - Use React Query invalidation instead
2. **Safe area insets** - Account for notches/home indicators
3. **Native APIs** - Use Capacitor plugins, not web APIs for:
   - Push notifications
   - Camera/photos
   - File system
   - Haptics
4. **Deep links** - Handle URL schemes properly
5. **App lifecycle** - Handle background/foreground transitions

```typescript
// ✅ Good: Capacitor-aware
import { Capacitor } from "@capacitor/core";

if (Capacitor.isNativePlatform()) {
  // Use native API
} else {
  // Use web fallback
}

// ❌ Bad: Web-only
window.location.reload();
```

### Authentication

- Support both web (NextAuth) and native (Capacitor) auth flows
- Store tokens appropriately per platform
- Handle session refresh without full page reloads

### ⚠️ CRITICAL: Always Use `authFetch` for Authenticated API Calls

**httpOnly cookies do NOT work reliably in Capacitor/iOS WebViews.** To ensure authentication works on mobile, you MUST use the `authFetch` helper for ALL authenticated API calls.

```typescript
// ✅ CORRECT: Use authFetch for authenticated endpoints
import { authFetch } from "@/lib/utils";

const response = await authFetch("/api/v1/bingo/cards/active");
const response = await authFetch("/api/feed", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify(data),
});

// ❌ WRONG: Never use raw fetch with credentials for authenticated endpoints
const response = await fetch("/api/v1/bingo/cards/active", {
  credentials: "include",
});
```

**Why?**

- On web: Uses cookies via `credentials: "include"`
- On Capacitor/iOS: Sends session token from localStorage as `X-Capacitor-Session-Token` header
- The server checks both cookie and header, using whichever is available

**For `keepalive` requests (e.g., beforeunload):**

```typescript
import { getAuthHeaders } from "@/lib/utils";

await fetch(url, {
  method: "PATCH",
  headers: {
    "Content-Type": "application/json",
    ...getAuthHeaders(),
  },
  credentials: "include",
  keepalive: true,
});
```

**All hooks in `/lib/hooks/` should use `authFetch` for authenticated endpoints.**

## Architecture Overview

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
   - API routes: thin - just auth, validation, calling services
   - Services: business logic
   - Repositories: all database operations
   - No Prisma calls outside repositories

2. **Type Safety**
   - TypeScript everywhere
   - Zod for runtime validation
   - Proper interfaces for all data structures

## Code Style

- **Naming**: camelCase for functions/variables, PascalCase for components/classes
- **File names**: kebab-case (e.g., `feed-item-card.tsx`)
- **Lowercase**: All user-facing text is lowercase (except proper nouns)
- **Imports**: Group by external, internal, relative

## Summary Checklist

Before any change:

- [ ] Is it mobile-first?
- [ ] Is it Capacitor-compatible?
- [ ] Am I using the logger (not console)?
- [ ] Is the component small and focused?
- [ ] Am I using `authFetch` for authenticated API calls?
- [ ] Will this modify production data? (ASK FIRST!)
