import { NextResponse } from "next/server";
import { StreakRepository } from "../../../lib/repositories/streak.repository";

export async function GET() {
  try {
    // Test database connection by performing a simple query
    await StreakRepository.count();

    return NextResponse.json({
      status: "healthy",
      timestamp: new Date().toISOString(),
      database: "connected",
    });
  } catch (error) {
    console.error("Health check failed:", error);

    return NextResponse.json(
      {
        status: "unhealthy",
        timestamp: new Date().toISOString(),
        database: "disconnected",
        error: "Database connection failed",
      },
      { status: 503 },
    );
  }
}
