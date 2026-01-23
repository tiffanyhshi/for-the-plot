#!/usr/bin/env tsx
/**
 * Ralph Wiggam Task Runner
 *
 * Helps break down the Progress Updates feature into small, atomic tasks
 * and generates prompts to give to Claude.
 *
 * Usage:
 *   pnpm tsx scripts/ralph-wiggam.ts              # Interactive mode
 *   pnpm tsx scripts/ralph-wiggam.ts list         # List all tasks
 *   pnpm tsx scripts/ralph-wiggam.ts prompt DB    # Generate prompt for DB tasks
 *   pnpm tsx scripts/ralph-wiggam.ts prompt DB-1  # Generate prompt for specific task
 *   pnpm tsx scripts/ralph-wiggam.ts next         # Show next incomplete task
 */

import * as fs from "fs";
import * as path from "path";
import * as readline from "readline";
import { execSync } from "child_process";

// Task definitions extracted from PROGRESS-UPDATES-FEATURE.md
const TASKS = {
  // Database Tasks
  "DB-1": "Add `ProgressUpdateVisibility` enum to schema.prisma",
  "DB-2": "Add `ProgressUpdate` model to schema.prisma",
  "DB-3": "Add `ProgressUpdatePhoto` model to schema.prisma",
  "DB-4": "Add `ProgressUpdateComment` model to schema.prisma",
  "DB-5": "Add `ProgressUpdateReaction` model and enum to schema.prisma",
  "DB-6": "Add relations to `User` model for progress updates",
  "DB-7": "Add `progressUpdates` relation to `BingoCell` model",
  "DB-8": "Run `prisma migrate dev` and verify migration",

  // Repository Tasks
  "REPO-1": "Create `src/lib/repositories/progress-update.repository.ts` with basic CRUD",
  "REPO-2": "Add `findByCellId` with pagination to repository",
  "REPO-3": "Add `findForFeed` with visibility filtering to repository",
  "REPO-4": "Add comment methods to repository",
  "REPO-5": "Add reaction methods to repository",

  // Service Tasks
  "SVC-1": "Create `src/lib/services/progress-update.service.ts` skeleton",
  "SVC-2": "Implement `createProgressUpdate` with double-write logic",
  "SVC-3": "Implement `deleteProgressUpdate` with cascade",
  "SVC-4": "Implement `addComment` with double-write",
  "SVC-5": "Implement `toggleReaction` with double-write",

  // Validation Tasks
  "VAL-1": "Create `src/lib/validations/progress-update.ts` with Zod schemas",
  "VAL-2": "Add `createProgressUpdateSchema`",
  "VAL-3": "Add `addCommentSchema`",

  // API Tasks
  "API-1": "Create `POST /api/v1/bingo/cells/[cellId]/progress-updates/route.ts`",
  "API-2": "Create `GET /api/v1/bingo/cells/[cellId]/progress-updates/route.ts`",
  "API-3": "Create `DELETE /api/v1/progress-updates/[id]/route.ts`",
  "API-4": "Create `POST /api/v1/progress-updates/[id]/comments/route.ts`",
  "API-5": "Create `POST /api/v1/progress-updates/[id]/reactions/route.ts`",
  "API-6": "Update existing cell image upload to double-write to ProgressUpdate",

  // Hook Tasks
  "HOOK-1": "Create `src/lib/hooks/use-progress-updates.ts` skeleton",
  "HOOK-2": "Add `useProgressUpdates(cellId)` query hook",
  "HOOK-3": "Add `useCreateProgressUpdate` mutation hook",
  "HOOK-4": "Add `useDeleteProgressUpdate` mutation hook",
  "HOOK-5": "Add `useAddProgressUpdateComment` mutation hook",
  "HOOK-6": "Add `useToggleProgressUpdateReaction` mutation hook",

  // UI Tasks - Multi-Photo Picker
  "UI-1": "Install `@capacitor/camera` if not present",
  "UI-2": "Create `src/components/bingo/multi-photo-picker.tsx` component",
  "UI-3": "Implement Capacitor `Camera.pickImages()` path in multi-photo-picker",
  "UI-4": "Implement web fallback with `<input multiple>` in multi-photo-picker",
  "UI-5": "Add photo preview grid with reorder capability",

  // UI Tasks - Compose Screen
  "UI-6": "Create `src/components/bingo/progress-update-composer.tsx`",
  "UI-7": "Add caption input field to composer",
  "UI-8": "Add visibility selector (private/friends/everyone) to composer",
  "UI-9": "Add submit handler that uploads photos then calls API",

  // UI Tasks - Display Components
  "UI-10": "Create `src/components/bingo/progress-update-mini-card.tsx`",
  "UI-11": "Create `src/components/bingo/progress-update-expanded.tsx`",
  "UI-12": "Add photo gallery component (swipeable) for expanded view",
  "UI-13": "Update cell detail modal to show progress updates section",
  "UI-14": "Add 'load more' pagination to progress updates list",

  // Backfill Tasks
  "BF-1": "Create `scripts/backfill-progress-updates.ts` skeleton",
  "BF-2": "Implement grouping logic (10-minute windows) in backfill",
  "BF-3": "Implement ProgressUpdate creation in backfill",
  "BF-4": "Implement FeedItem linking in backfill",
  "BF-5": "Implement comment/reaction copying in backfill",
  "BF-6": "Test backfill on dev database",
  "BF-7": "Run backfill on production (dry-run first)",

  // Testing Tasks
  "TEST-1": "Test multi-photo upload on iOS simulator",
  "TEST-2": "Test multi-photo upload on web",
  "TEST-3": "Test visibility filtering (private/friends/everyone)",
  "TEST-4": "Test comments on progress updates",
  "TEST-5": "Test reactions on progress updates",
  "TEST-6": "Test 'load more' pagination",
  "TEST-7": "Test backfilled data displays correctly",
};

// Track completion status
const STATUS_FILE = path.join(__dirname, ".ralph-wiggam-status.json");

interface TaskStatus {
  completed: string[];
  inProgress: string | null;
  lastUpdated: string;
}

function loadStatus(): TaskStatus {
  try {
    if (fs.existsSync(STATUS_FILE)) {
      return JSON.parse(fs.readFileSync(STATUS_FILE, "utf-8"));
    }
  } catch (e) {
    // Ignore errors, return default
  }
  return { completed: [], inProgress: null, lastUpdated: new Date().toISOString() };
}

function saveStatus(status: TaskStatus): void {
  status.lastUpdated = new Date().toISOString();
  fs.writeFileSync(STATUS_FILE, JSON.stringify(status, null, 2));
}

function getTasksByCategory(prefix: string): string[] {
  return Object.keys(TASKS).filter((id) => id.startsWith(prefix));
}

function getAllCategories(): string[] {
  const categories = new Set<string>();
  Object.keys(TASKS).forEach((id) => {
    const match = id.match(/^([A-Z]+)-/);
    if (match) categories.add(match[1]);
  });
  return Array.from(categories);
}

function generatePrompt(taskIds: string[]): string {
  const tasks = taskIds.map((id) => `- **${id}**: ${TASKS[id as keyof typeof TASKS]}`).join("\n");

  const specPath = "PROGRESS-UPDATES-FEATURE.md";

  return `
I need you to implement the following task(s) for the Progress Updates feature.

**Reference the spec at \`${specPath}\` for full context.**

## Task(s) to Complete

${tasks}

## Guidelines

1. Follow the existing codebase patterns (see AGENTS.md for architecture guidelines)
2. Don't over-engineer - just implement what's needed for this task
3. If you need to create a new file, follow existing naming conventions
4. If you're unsure about something, ask before implementing

## ⚠️ CRITICAL: Verify & Fix Build Until Clean

After implementing, you MUST run verification and **keep fixing until everything passes**:

\`\`\`bash
# If you modified Prisma schema, generate client first
npx prisma generate

# Check TypeScript compiles
pnpm tsc --noEmit

# Check ESLint
pnpm lint
\`\`\`

### 🔄 FIX-VERIFY LOOP

1. Run the checks above
2. If ANY check fails → fix the errors
3. Run checks again
4. Repeat until ALL checks pass
5. Only then is the task complete

**DO NOT stop or ask me if there are errors. Just fix them and verify again.**

Common fixes:
- TypeScript errors: Fix types, add missing imports
- ESLint errors: Fix formatting, unused vars, etc.
- Prisma errors: Run \`npx prisma generate\` after schema changes

## Completion Checklist

- [ ] Task implemented
- [ ] \`npx prisma generate\` (if schema changed)
- [ ] \`pnpm tsc --noEmit\` passes ✅
- [ ] \`pnpm lint\` passes ✅
- [ ] Summarize what was done

Let's start!
`.trim();
}

function generateBatchPrompt(category: string): string {
  const taskIds = getTasksByCategory(category);
  return generatePrompt(taskIds);
}

function listTasks(status: TaskStatus): void {
  console.log("\n📋 Progress Updates Feature - Task List\n");
  console.log("=".repeat(60) + "\n");

  const categories = getAllCategories();

  for (const category of categories) {
    const taskIds = getTasksByCategory(category);
    const completedCount = taskIds.filter((id) => status.completed.includes(id)).length;

    console.log(`\n### ${category} Tasks (${completedCount}/${taskIds.length})\n`);

    for (const id of taskIds) {
      const isCompleted = status.completed.includes(id);
      const isInProgress = status.inProgress === id;
      const icon = isCompleted ? "✅" : isInProgress ? "🔄" : "⬜";
      console.log(`  ${icon} ${id}: ${TASKS[id as keyof typeof TASKS]}`);
    }
  }

  const totalTasks = Object.keys(TASKS).length;
  const completedTasks = status.completed.length;
  const progress = Math.round((completedTasks / totalTasks) * 100);

  console.log("\n" + "=".repeat(60));
  console.log(`\n📊 Overall Progress: ${completedTasks}/${totalTasks} (${progress}%)\n`);
}

function getNextTask(status: TaskStatus): string | null {
  // Return in-progress task if there is one
  if (status.inProgress) return status.inProgress;

  // Find first incomplete task
  for (const id of Object.keys(TASKS)) {
    if (!status.completed.includes(id)) {
      return id;
    }
  }
  return null;
}

interface VerifyResult {
  success: boolean;
  typescript: { success: boolean; output: string };
  lint: { success: boolean; output: string };
  prisma: { success: boolean; output: string };
}

function runVerification(): VerifyResult {
  const projectRoot = path.resolve(__dirname, "..");

  const result: VerifyResult = {
    success: true,
    typescript: { success: false, output: "" },
    lint: { success: false, output: "" },
    prisma: { success: false, output: "" },
  };

  console.log("\n🔍 Running build verification...\n");

  // 1. TypeScript check
  console.log("  📦 Checking TypeScript...");
  try {
    execSync("pnpm tsc --noEmit", { cwd: projectRoot, stdio: "pipe" });
    result.typescript = { success: true, output: "No errors" };
    console.log("     ✅ TypeScript: OK");
  } catch (e: unknown) {
    const error = e as { stdout?: Buffer; stderr?: Buffer };
    result.typescript = {
      success: false,
      output: error.stdout?.toString() || error.stderr?.toString() || "Unknown error",
    };
    result.success = false;
    console.log("     ❌ TypeScript: FAILED");
  }

  // 2. ESLint check
  console.log("  🔎 Checking ESLint...");
  try {
    execSync("pnpm lint", { cwd: projectRoot, stdio: "pipe" });
    result.lint = { success: true, output: "No errors" };
    console.log("     ✅ ESLint: OK");
  } catch (e: unknown) {
    const error = e as { stdout?: Buffer; stderr?: Buffer };
    result.lint = {
      success: false,
      output: error.stdout?.toString() || error.stderr?.toString() || "Unknown error",
    };
    result.success = false;
    console.log("     ❌ ESLint: FAILED");
  }

  // 3. Prisma generate (always run to ensure client is up to date)
  console.log("  🗃️  Generating Prisma client...");
  try {
    execSync("npx prisma generate", { cwd: projectRoot, stdio: "pipe" });
    result.prisma = { success: true, output: "Generated successfully" };
    console.log("     ✅ Prisma: OK");
  } catch (e: unknown) {
    const error = e as { stdout?: Buffer; stderr?: Buffer };
    result.prisma = {
      success: false,
      output: error.stdout?.toString() || error.stderr?.toString() || "Unknown error",
    };
    result.success = false;
    console.log("     ❌ Prisma: FAILED");
  }

  console.log("");
  if (result.success) {
    console.log("✅ All checks passed!\n");
  } else {
    console.log("❌ Some checks failed. Fix errors before marking task as done.\n");

    if (!result.typescript.success) {
      console.log("TypeScript errors:");
      console.log(result.typescript.output.slice(0, 1000));
      console.log("");
    }
    if (!result.lint.success) {
      console.log("ESLint errors:");
      console.log(result.lint.output.slice(0, 1000));
      console.log("");
    }
    if (!result.prisma.success) {
      console.log("Prisma errors:");
      console.log(result.prisma.output.slice(0, 1000));
      console.log("");
    }
  }

  return result;
}

async function interactiveMode(): Promise<void> {
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  });

  const question = (prompt: string): Promise<string> => {
    return new Promise((resolve) => rl.question(prompt, resolve));
  };

  let status = loadStatus();

  console.log("\n🐛 Ralph Wiggam Task Runner\n");
  console.log("Commands:");
  console.log("  list          - Show all tasks");
  console.log("  next          - Get prompt for next task");
  console.log("  prompt <ID>   - Get prompt for specific task (e.g., 'prompt DB-1')");
  console.log("  batch <CAT>   - Get prompt for category (e.g., 'batch DB')");
  console.log("  verify        - Run build verification (tsc, lint, prisma)");
  console.log("  done <ID>     - Mark task as completed (runs verify first!)");
  console.log("  done! <ID>    - Mark task as completed (skip verification)");
  console.log("  reset         - Reset all progress");
  console.log("  quit          - Exit\n");

  while (true) {
    const input = await question("ralph> ");
    const [command, ...args] = input.trim().split(/\s+/);

    switch (command?.toLowerCase()) {
      case "list":
        listTasks(status);
        break;

      case "next": {
        const nextId = getNextTask(status);
        if (nextId) {
          console.log(`\n📌 Next task: ${nextId}\n`);
          console.log("Copy this prompt to Claude:\n");
          console.log("-".repeat(60));
          console.log(generatePrompt([nextId]));
          console.log("-".repeat(60) + "\n");
          status.inProgress = nextId;
          saveStatus(status);
        } else {
          console.log("\n🎉 All tasks completed!\n");
        }
        break;
      }

      case "prompt": {
        const taskId = args[0]?.toUpperCase();
        if (!taskId) {
          console.log("Usage: prompt <TASK-ID> (e.g., prompt DB-1)");
        } else if (!TASKS[taskId as keyof typeof TASKS]) {
          console.log(`Unknown task: ${taskId}`);
        } else {
          console.log("\nCopy this prompt to Claude:\n");
          console.log("-".repeat(60));
          console.log(generatePrompt([taskId]));
          console.log("-".repeat(60) + "\n");
        }
        break;
      }

      case "batch": {
        const category = args[0]?.toUpperCase();
        if (!category) {
          console.log("Usage: batch <CATEGORY> (e.g., batch DB)");
          console.log("Categories: " + getAllCategories().join(", "));
        } else {
          const taskIds = getTasksByCategory(category);
          if (taskIds.length === 0) {
            console.log(`No tasks found for category: ${category}`);
          } else {
            console.log(`\nCopy this prompt to Claude (${taskIds.length} tasks):\n`);
            console.log("-".repeat(60));
            console.log(generateBatchPrompt(category));
            console.log("-".repeat(60) + "\n");
          }
        }
        break;
      }

      case "verify": {
        runVerification();
        break;
      }

      case "done!": {
        // Skip verification, just mark done
        const taskId = args[0]?.toUpperCase();
        if (!taskId) {
          console.log("Usage: done! <TASK-ID> (e.g., done! DB-1)");
        } else if (!TASKS[taskId as keyof typeof TASKS]) {
          console.log(`Unknown task: ${taskId}`);
        } else if (status.completed.includes(taskId)) {
          console.log(`Task ${taskId} is already marked as completed.`);
        } else {
          status.completed.push(taskId);
          if (status.inProgress === taskId) {
            status.inProgress = null;
          }
          saveStatus(status);
          console.log(`✅ Marked ${taskId} as completed (skipped verification)!`);

          const nextId = getNextTask(status);
          if (nextId) {
            console.log(`   Next up: ${nextId}`);
          } else {
            console.log("   🎉 All tasks completed!");
          }
        }
        break;
      }

      case "done": {
        const taskId = args[0]?.toUpperCase();
        if (!taskId) {
          console.log("Usage: done <TASK-ID> (e.g., done DB-1)");
        } else if (!TASKS[taskId as keyof typeof TASKS]) {
          console.log(`Unknown task: ${taskId}`);
        } else if (status.completed.includes(taskId)) {
          console.log(`Task ${taskId} is already marked as completed.`);
        } else {
          // Run verification first
          console.log(`\nVerifying build before marking ${taskId} as complete...`);
          const verifyResult = runVerification();

          if (!verifyResult.success) {
            console.log(`❌ Cannot mark ${taskId} as complete - build verification failed!`);
            console.log(
              "   Fix the errors above and try again, or use 'done!' to skip verification.",
            );
          } else {
            status.completed.push(taskId);
            if (status.inProgress === taskId) {
              status.inProgress = null;
            }
            saveStatus(status);
            console.log(`✅ Marked ${taskId} as completed!`);

            const nextId = getNextTask(status);
            if (nextId) {
              console.log(`   Next up: ${nextId}`);
            } else {
              console.log("   🎉 All tasks completed!");
            }
          }
        }
        break;
      }

      case "reset": {
        const confirm = await question("Are you sure you want to reset all progress? (yes/no): ");
        if (confirm.toLowerCase() === "yes") {
          status = { completed: [], inProgress: null, lastUpdated: new Date().toISOString() };
          saveStatus(status);
          console.log("Progress reset.");
        } else {
          console.log("Reset cancelled.");
        }
        break;
      }

      case "quit":
      case "exit":
      case "q":
        console.log("Bye! 👋\n");
        rl.close();
        return;

      case "":
        break;

      default:
        console.log(`Unknown command: ${command}`);
        console.log("Type 'list' for tasks, 'next' for next task, or 'quit' to exit.");
    }
  }
}

// Main entry point
async function main(): Promise<void> {
  const args = process.argv.slice(2);
  const status = loadStatus();

  if (args.length === 0) {
    // Interactive mode
    await interactiveMode();
    return;
  }

  const command = args[0].toLowerCase();

  switch (command) {
    case "list":
      listTasks(status);
      break;

    case "next": {
      const nextId = getNextTask(status);
      if (nextId) {
        console.log(generatePrompt([nextId]));
      } else {
        console.log("🎉 All tasks completed!");
      }
      break;
    }

    case "prompt": {
      const taskId = args[1]?.toUpperCase();
      if (!taskId) {
        console.error("Usage: ralph-wiggam.ts prompt <TASK-ID or CATEGORY>");
        process.exit(1);
      }

      // Check if it's a category
      const categoryTasks = getTasksByCategory(taskId);
      if (categoryTasks.length > 0) {
        console.log(generateBatchPrompt(taskId));
      } else if (TASKS[taskId as keyof typeof TASKS]) {
        console.log(generatePrompt([taskId]));
      } else {
        console.error(`Unknown task or category: ${taskId}`);
        process.exit(1);
      }
      break;
    }

    case "verify": {
      const result = runVerification();
      process.exit(result.success ? 0 : 1);
      break;
    }

    case "done": {
      const taskId = args[1]?.toUpperCase();
      if (!taskId || !TASKS[taskId as keyof typeof TASKS]) {
        console.error("Usage: ralph-wiggam.ts done <TASK-ID>");
        process.exit(1);
      }

      // Run verification first
      console.log(`\nVerifying build before marking ${taskId} as complete...`);
      const verifyResult = runVerification();

      if (!verifyResult.success) {
        console.error(`❌ Cannot mark ${taskId} as complete - build verification failed!`);
        process.exit(1);
      }

      if (!status.completed.includes(taskId)) {
        status.completed.push(taskId);
        if (status.inProgress === taskId) status.inProgress = null;
        saveStatus(status);
      }
      console.log(`✅ ${taskId} marked as completed`);
      break;
    }

    default:
      console.error(`Unknown command: ${command}`);
      console.error("Commands: list, next, prompt <ID>, done <ID>, verify");
      process.exit(1);
  }
}

main().catch(console.error);
