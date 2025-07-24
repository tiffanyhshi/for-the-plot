# Architecture Documentation

This backend follows a clean architecture pattern with strict separation of concerns across three distinct layers.

## 🏗️ Architecture Overview

```
┌─────────────────────────────────────────────────────────────┐
│                    Presentation Layer                       │
│                     (API Routes)                           │
│  /api/alignment/submit, /api/streak, /api/notifications    │
└─────────────────────┬───────────────────────────────────────┘
                      │
┌─────────────────────▼───────────────────────────────────────┐
│                   Business Layer                           │
│                    (Services)                              │
│  AlignmentService, StreakService, NotificationService      │
└─────────────────────┬───────────────────────────────────────┘
                      │
┌─────────────────────▼───────────────────────────────────────┐
│                  Data Access Layer                         │
│                   (Repositories)                           │
│  UserRepository, AlignmentRepository, StreakRepository     │
│  NotificationRepository, GroupRepository                   │
└─────────────────────┬───────────────────────────────────────┘
                      │
┌─────────────────────▼───────────────────────────────────────┐
│                    Database                                 │
│                 (Prisma + Neon)                            │
└─────────────────────────────────────────────────────────────┘
```

## 📁 Directory Structure

```
src/
├── app/api/                    # API Routes (Presentation Layer)
│   ├── alignment/
│   ├── streak/
│   ├── notifications/
│   └── auth/
├── lib/
│   ├── repositories/           # Data Access Layer
│   │   ├── user.repository.ts
│   │   ├── alignment.repository.ts
│   │   ├── streak.repository.ts
│   │   ├── notification.repository.ts
│   │   ├── group.repository.ts
│   │   └── index.ts
│   ├── services/              # Business Logic Layer
│   │   ├── alignment.ts
│   │   ├── streak.ts
│   │   └── notifications.ts
│   ├── db.ts                  # Database Connection
│   └── auth.ts                # Authentication Config
└── types/                     # Type Definitions
```

## 🔄 Layer Responsibilities

### 1. Presentation Layer (`/api` routes)

**Responsibility**: Handle HTTP requests, validation, authentication, and response formatting

**Rules**:

- ✅ Can call Service layer
- ❌ Cannot call Repository layer directly
- ❌ Cannot contain business logic
- ❌ No direct database operations

**Example**:

```typescript
// ✅ Good: API route calls service
const result = await AlignmentService.submitAlignment(userId, point, groupId);

// ❌ Bad: API route calls repository directly
const submission = await AlignmentRepository.create(data);
```

### 2. Business Logic Layer (`services/`)

**Responsibility**: Implement business rules, coordinate repositories, handle complex operations

**Rules**:

- ✅ Can call Repository layer
- ✅ Contains business logic and validation
- ✅ Orchestrates multiple repositories
- ❌ No direct database operations (use repositories)
- ❌ No HTTP concerns

**Example**:

```typescript
// ✅ Good: Service uses repositories
const user = await UserRepository.findById(userId);
const isMember = await GroupRepository.isMember(groupId, userId);

// ❌ Bad: Service makes direct Prisma calls
const user = await prisma.user.findUnique({ where: { id: userId } });
```

### 3. Data Access Layer (`repositories/`)

**Responsibility**: Handle all database operations, provide data access interface

**Rules**:

- ✅ Contains all Prisma/database calls
- ✅ Provides clean interface for data operations
- ✅ Handles database-specific logic
- ❌ No business logic
- ❌ No HTTP concerns

**Example**:

```typescript
// ✅ Good: Repository handles database operations
static async findById(id: string): Promise<User | null> {
  return prisma.user.findUnique({ where: { id } })
}

// ❌ Bad: Repository contains business logic
static async findById(id: string): Promise<User | null> {
  if (!id || id.length < 5) throw new Error('Invalid ID') // Business logic
  return prisma.user.findUnique({ where: { id } })
}
```

## 🎯 Benefits of This Architecture

### 1. **Separation of Concerns**

- Each layer has a single, well-defined responsibility
- Easy to understand and maintain
- Changes in one layer don't affect others

### 2. **Testability**

- Services can be tested independently by mocking repositories
- API routes can be tested by mocking services
- Database operations isolated in repositories

### 3. **Reusability**

- Services can be used by multiple API routes
- Repositories can be used by multiple services
- Clean interfaces between layers

### 4. **Maintainability**

- Database schema changes only affect repositories
- Business logic changes only affect services
- API changes only affect route handlers

### 5. **Type Safety**

- Each layer has well-defined TypeScript interfaces
- Repository types flow up through services to API routes
- Compile-time validation of data flow

## 📋 Development Guidelines

### Adding New Features

1. **Start with Repository** (if new data needed):

   ```typescript
   // Create repository method for data access
   static async findByCustomField(value: string): Promise<Entity[]>
   ```

2. **Add Service Logic**:

   ```typescript
   // Implement business logic using repositories
   static async doComplexOperation(params) {
     const data = await SomeRepository.findByCustomField(params.value)
     // Business logic here
     return result
   }
   ```

3. **Create API Route**:
   ```typescript
   // Handle HTTP request and call service
   const result = await SomeService.doComplexOperation(params);
   return NextResponse.json(result);
   ```

### Code Review Checklist

- [ ] API routes only call services (no repositories)
- [ ] Services only call repositories (no direct Prisma)
- [ ] Repositories only contain database operations
- [ ] No business logic in repositories
- [ ] No HTTP logic in services
- [ ] Proper error handling at each layer
- [ ] TypeScript interfaces properly defined

## 🔧 Common Patterns

### Error Handling

```typescript
// Repository: Throw database errors
// Service: Catch and transform to business errors
// API: Catch and transform to HTTP responses
```

### Data Transformation

```typescript
// Repository: Return raw database entities
// Service: Transform to business objects
// API: Transform to API response format
```

This architecture ensures our codebase remains maintainable, testable, and scalable as the application grows.
