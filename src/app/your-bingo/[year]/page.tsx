import { redirect } from "next/navigation";
import { BoardScreen } from "@/components/bingo/board-screen";
import { isBoardYear } from "@/lib/bingo-config";

export default async function YearBoardPage({ params }: { params: Promise<{ year: string }> }) {
  const year = Number((await params).year);
  if (!isBoardYear(year)) {
    redirect("/your-bingo");
  }

  return <BoardScreen key={year} year={year} />;
}
