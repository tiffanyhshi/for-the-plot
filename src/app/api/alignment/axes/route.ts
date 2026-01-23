import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { createRequestLogger } from "@/lib/services/logger.service";

export async function GET() {
  try {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const dailyAxes = await prisma.dailyAlignmentAxes.findUnique({
      where: { date: today },
      select: {
        date: true,
        xNegativeLabel: true,
        xPositiveLabel: true,
        yNegativeLabel: true,
        yPositiveLabel: true,
      },
    });

    if (!dailyAxes) {
      // Fallback to default axes if none found for today
      return NextResponse.json({
        xNegativeLabel: "Structured",
        xPositiveLabel: "Creative",
        yNegativeLabel: "Introverted",
        yPositiveLabel: "Extroverted",
      });
    }

    return NextResponse.json({
      xNegativeLabel: dailyAxes.xNegativeLabel,
      xPositiveLabel: dailyAxes.xPositiveLabel,
      yNegativeLabel: dailyAxes.yNegativeLabel,
      yPositiveLabel: dailyAxes.yPositiveLabel,
    });
  } catch (error) {
    const log = createRequestLogger("/api/alignment/axes", "GET");
    log.error("Error fetching daily axes", { error });
    return NextResponse.json({ error: "Failed to fetch daily axes" }, { status: 500 });
  }
}
