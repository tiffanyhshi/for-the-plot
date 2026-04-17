/**
 * Structured Logger Service
 *
 * Provides a consistent logging interface with:
 * - Log levels (error, warn, info, debug)
 * - Child loggers with inherited context
 * - Stack traces for errors
 * - Server-side only (do not use in client components — avoid browser console noise)
 * - Structured JSON output for log aggregation
 */

export type LogLevel = "error" | "warn" | "info" | "debug";

export interface LogContext {
  [key: string]: unknown;
}

export interface LogEntry {
  timestamp: string;
  level: LogLevel;
  message: string;
  context: LogContext;
  stack?: string;
  parentContexts?: LogContext[];
}

// Log level priorities (lower = more important)
const LOG_LEVEL_PRIORITY: Record<LogLevel, number> = {
  error: 0,
  warn: 1,
  info: 2,
  debug: 3,
};

// Default log level from environment (defaults to 'info' in production, 'debug' in development)
const DEFAULT_LOG_LEVEL: LogLevel =
  (process.env.LOG_LEVEL as LogLevel) || (process.env.NODE_ENV === "production" ? "info" : "debug");

class Logger {
  private context: LogContext;
  private parentLogger: Logger | null;
  private minLevel: LogLevel;

  constructor(
    context: LogContext = {},
    parentLogger: Logger | null = null,
    minLevel: LogLevel = DEFAULT_LOG_LEVEL,
  ) {
    this.context = context;
    this.parentLogger = parentLogger;
    this.minLevel = minLevel;
  }

  /**
   * Create a child logger with additional context
   * The child inherits the parent's context and adds its own
   */
  child(childContext: LogContext): Logger {
    return new Logger(childContext, this, this.minLevel);
  }

  /**
   * Get the full context chain from parent to child
   */
  private getContextChain(): LogContext[] {
    const chain: LogContext[] = [];

    // eslint-disable-next-line @typescript-eslint/no-this-alias
    let current: Logger | null = this;
    while (current) {
      if (Object.keys(current.context).length > 0) {
        chain.unshift(current.context);
      }
      current = current.parentLogger;
    }

    return chain;
  }

  /**
   * Get merged context from all parents and self
   */
  private getMergedContext(): LogContext {
    const chain = this.getContextChain();
    return chain.reduce((merged, ctx) => ({ ...merged, ...ctx }), {});
  }

  /**
   * Check if a log level should be output
   */
  private shouldLog(level: LogLevel): boolean {
    return LOG_LEVEL_PRIORITY[level] <= LOG_LEVEL_PRIORITY[this.minLevel];
  }

  /**
   * Format and output a log entry
   */
  private log(level: LogLevel, message: string, data?: LogContext, error?: Error): void {
    if (!this.shouldLog(level)) {
      return;
    }

    const mergedContext = this.getMergedContext();
    const contextChain = this.getContextChain();

    const entry: LogEntry = {
      timestamp: new Date().toISOString(),
      level,
      message,
      context: { ...mergedContext, ...data },
      ...(contextChain.length > 1 && { parentContexts: contextChain }),
      ...(error?.stack && { stack: error.stack }),
    };

    // Output based on level
    const output = JSON.stringify(entry);

    switch (level) {
      case "error":
        console.error(output);
        break;
      case "warn":
        console.warn(output);
        break;
      case "info":
        console.info(output);
        break;
      case "debug":
        console.debug(output);
        break;
    }
  }

  /**
   * Log an error message
   * Automatically captures stack trace if an Error object is provided
   */
  error(message: string, data?: LogContext | Error, error?: Error): void {
    // Handle case where data is actually an Error
    if (data instanceof Error) {
      this.log("error", message, {}, data);
    } else {
      this.log("error", message, data, error);
    }
  }

  /**
   * Log a warning message
   */
  warn(message: string, data?: LogContext): void {
    this.log("warn", message, data);
  }

  /**
   * Log an info message
   */
  info(message: string, data?: LogContext): void {
    this.log("info", message, data);
  }

  /**
   * Log a debug message
   */
  debug(message: string, data?: LogContext): void {
    this.log("debug", message, data);
  }

  /**
   * Log with explicit level
   */
  logAt(level: LogLevel, message: string, data?: LogContext, error?: Error): void {
    this.log(level, message, data, error);
  }

  /**
   * Create a logger for a specific service/module
   */
  static forService(serviceName: string): Logger {
    return new Logger({ service: serviceName });
  }

  /**
   * Create a logger for a specific API route
   */
  static forRoute(route: string, method: string): Logger {
    return new Logger({ route, method });
  }

  /**
   * Create a logger for a specific repository
   */
  static forRepository(repoName: string): Logger {
    return new Logger({ repository: repoName });
  }

  /**
   * Create a logger for a specific operation with request context
   */
  static forRequest(requestId: string, userId?: string): Logger {
    return new Logger({
      requestId,
      ...(userId && { userId }),
    });
  }
}

// Export a root logger instance
export const logger = new Logger({ app: "for-the-plot" });

// Export the class for creating specialized loggers
export { Logger };

// Helper to create request-scoped loggers
export function createRequestLogger(
  route: string,
  method: string,
  userId?: string,
  requestId?: string,
): Logger {
  const id = requestId || crypto.randomUUID();
  return new Logger({
    requestId: id,
    route,
    method,
    ...(userId && { userId }),
  });
}

// Pre-configured service loggers
export const serviceLoggers = {
  auth: Logger.forService("auth"),
  feed: Logger.forService("feed"),
  bingo: Logger.forService("bingo"),
  progressUpdate: Logger.forService("progress-update"),
  activity: Logger.forService("activity"),
  notification: Logger.forService("notification"),
  session: Logger.forService("session"),
} as const;
