/**
 * Helpers for handling databases where the Prisma schema is ahead of applied migrations
 * (e.g. local/prod split safety when code ships before `prisma migrate deploy` runs).
 */

export function isMissingSchemaError(error: unknown): boolean {
  if (!error || typeof error !== "object") {
    return false;
  }

  const errObj = error as { code?: unknown; message?: unknown; cause?: unknown };
  const code = typeof errObj.code === "string" ? errObj.code : "";
  if (code === "P2021" || code === "P2022") {
    return true;
  }

  const message = typeof errObj.message === "string" ? errObj.message : "";
  if (
    /column .* does not exist|relation .* does not exist|does not exist in the current database/i.test(
      message,
    )
  ) {
    return true;
  }

  if (errObj.cause) {
    return isMissingSchemaError(errObj.cause);
  }

  return false;
}

export class MigrationRequiredError extends Error {
  readonly status = 503;

  constructor(message = "this action needs a pending database migration before it can be saved.") {
    super(message);
    this.name = "MigrationRequiredError";
  }
}
