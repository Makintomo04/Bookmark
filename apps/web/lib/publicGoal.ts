import prisma from "@/lib/db";
import { getGoalProgress } from "@/lib/stats";

// Whether a reader has met this year's goal, for their profile when they've chosen to show it (Settings, privacy:
// showGoal). Met or not is all that leaves: a profile never says how far off someone is (BOO-118).
export async function goalMet(userId: string, now = new Date()): Promise<boolean> {
  const year = now.getFullYear();
  const goal = await prisma.readingGoal.findFirst({ where: { userId, year }, select: { targetBooks: true } });
  if (!goal?.targetBooks) return false;
  return (await getGoalProgress(userId, year)).books >= goal.targetBooks;
}
