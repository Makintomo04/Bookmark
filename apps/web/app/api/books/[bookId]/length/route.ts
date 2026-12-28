import { NextResponse } from "next/server";
import { z } from "zod";
import { Prisma } from "@prisma/client";
import prisma from "@/lib/db";
import { requireUser } from "@/lib/apiAuth";
import { onBuddyReadProgress } from "@/lib/buddyReadsServer";
import { applyCopyLength } from "@/lib/copyLength";
import { LENGTH_MAX, progressScale } from "@/lib/progress";
import { lengthFields, lengthProblem } from "@/lib/progressPayload";

type Props = { params: Promise<{ bookId: string }> };

async function ownBook(props: Props) {
  const { user, response } = await requireUser();
  if (response) return { response };
  const { bookId } = await props.params;
  const book = await prisma.book.findUnique({ where: { id: bookId } });
  if (!book) return { response: NextResponse.json({ error: "No Book Found" }, { status: 404 }) };
  if (book.userId !== user.id) return { response: NextResponse.json({ error: "Forbidden" }, { status: 403 }) };
  return { book, user };
}

// Whether to ask how long this copy is before logging a page: it's in a circle, where the answer decides
// which comments open, and the length on it is still a guess (packages/shared progress.ts needsLength).
export async function GET(_req: Request, props: Props) {
  const { book, response } = await ownBook(props);
  if (response) return response;
  const { unit, total } = progressScale(book);
  const asks = !book.lengthConfirmedAt && total > 0 && book.status !== "COMPLETED";
  const inCircle = asks && !!(await prisma.buddyReadMember.findFirst({
    where: { bookId: book.id, userId: book.userId, buddyRead: { status: { not: "ARCHIVED" } } },
    select: { id: true },
  }));
  return NextResponse.json({ needed: inCircle, unit, total });
}

const bodySchema = z.object({ length: z.number().int().min(1).max(LENGTH_MAX) });

// The reader's own copy is this long. The page they're on now counts in their circles, so this can open comments.
export async function POST(req: Request, props: Props) {
  const { book, user, response } = await ownBook(props);
  if (response) return response;
  const parsed = bodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Enter how long your copy is" }, { status: 400 });
  const { length } = parsed.data;
  const problem = lengthProblem(book, length);
  if (problem) return NextResponse.json({ error: problem }, { status: 400 });
  try {
    const updated = await prisma.$transaction(async (tx) => {
      const data = await applyCopyLength(tx, book, lengthFields(book, length, new Date()));
      return tx.book.update({ where: { id: book.id, status: book.status }, data });
    });
    await onBuddyReadProgress(user.id, updated);
    return NextResponse.json(updated);
  } catch (err) {
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2025") {
      return NextResponse.json({ error: "This book changed somewhere else. Refresh and try again." }, { status: 409 });
    }
    throw err;
  }
}
