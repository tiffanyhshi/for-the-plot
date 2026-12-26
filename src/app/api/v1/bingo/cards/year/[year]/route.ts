import { NextResponse } from "next/server";
import { withAuth } from "@/lib/auth-helpers";
import { BingoCardNotFoundError, BingoService } from "@/lib/services/bingo.service";
import { serviceLoggers } from "@/lib/services/logger.service";

const log = serviceLoggers.bingo;

type BoardAction = (userId: string, year: number) => Promise<unknown>;

function boardHandler(action: BoardAction) {
  return withAuth(async (_request, user, context) => {
    try {
      const year = Number((await context?.params)?.year);
      return NextResponse.json({ card: await action(user.id, year) });
    } catch (error: unknown) {
      if (error instanceof BingoCardNotFoundError) {
        return NextResponse.json({ error: error.message }, { status: 404 });
      }
      log.error("Error handling bingo board", {
        userId: user.id,
        error: error instanceof Error ? error.message : String(error),
      });
      return NextResponse.json({ error: "Internal server error" }, { status: 500 });
    }
  });
}

/** GET: the signed-in user's board for one year, if it exists. */
export const GET = boardHandler((userId, year) => BingoService.getBoard(userId, year));

/** POST: start this year's board. */
export const POST = boardHandler((userId, year) => BingoService.startBoard(userId, year));
