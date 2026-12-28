import type { Book, Prisma } from "@prisma/client";
import { readLengthsAfterEdit } from "@/lib/progress";
import type { OwnLength } from "@/lib/progressPayload";

// The reader's own answer to "how long is your copy?", on its reads: ended reads of this edition are put
// right with it (as editing the book's details does), and an audiobook's open read takes the running time.
// Hands back the Book fields for the caller to save, so progress sent with it lands in the same update.
export async function applyCopyLength(tx: Prisma.TransactionClient, book: Book, fields: OwnLength) {
  const ended = await tx.bookRead.findMany({
    where: { bookId: book.id, status: { in: ["COMPLETED", "DNF"] } },
    select: { id: true, pages: true, progressUnit: true, audioMinutes: true },
  });
  for (const { id, data } of readLengthsAfterEdit(ended, book, { ...book, ...fields })) await tx.bookRead.update({ where: { id }, data });
  if (fields.audioMinutes) {
    await tx.bookRead.updateMany({
      where: { bookId: book.id, status: { in: ["STARTED", "PAUSED"] } },
      data: { audioMinutes: fields.audioMinutes, ...(fields.currentMinute !== undefined && { currentMinute: fields.currentMinute }) },
    });
  }
  return fields;
}
