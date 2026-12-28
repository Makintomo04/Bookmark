import { requireUser } from "@/lib/apiAuth";
import { sanitizeUser } from "@/lib/sanitizeUser";
import { NextResponse } from "next/server";
import { rereadingIds, shelfBooks, withFormat } from "@/lib/shelfBooks";
import prisma from "@/lib/db";
import { EditionFormat } from "@prisma/client";
import { convertPosition, percentToPosition, progressScale, readLengthsAfterEdit } from "@/lib/progress";
import { bookFieldsProblem, parseAudioMinutes } from "@/lib/bookInput";
import { shareableCover } from "@/lib/uploads";
import { onBuddyReadProgress } from "@/lib/buddyReadsServer";

// A new cover is copied to UploadThing afterwards, by ./cover.

export async function GET(request: Request, props: { params: Promise<{ bookId: string }> }) {
  const params = await props.params;
  const bookId = params.bookId
  const { user: currentUser, response } = await requireUser();
  if (response) return response;

  const book = await prisma.book.findUnique({
    where: {
      id: bookId
    },
    include: withFormat,
  })
  if(!book){
    return NextResponse.json({ error: 'No Book Found' }, { status: 404 });
  }
  if(book.userId !== currentUser.id){
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }
  // As the shelf sends it (shelfBooks), plus its blurb and whether it's a re-read, so the phone's book page
  // needs this one book and not the whole shelf.
  const [shelved] = await shelfBooks([book])
  const rereading = book.status === "STARTED" && (await rereadingIds(currentUser.id, [book])).has(book.id)
  return NextResponse.json({ ...shelved, description: book.description, rereading })
}
export async function PATCH(request: Request, props: { params: Promise<{ bookId: string }> }) {
  const params = await props.params;
  const bookId = params.bookId
  const { user: currentUser, response } = await requireUser();
  if (response) return response;

  const book = await prisma.book.findUnique({
    where: {
      id: bookId
    }
  })
  if(!book){
    return NextResponse.json({ error: 'No Book Found' }, { status: 404 });
  }
  if(book.userId !== currentUser.id){
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const body = await request.json().catch(() => null)
  if (!body || typeof body !== "object") return NextResponse.json({ error: "Invalid request" }, { status: 400 })
  const { title, author, pages, coverImgSrc, cardColour, genre, format, audioMinutes } = body
  // A cover already on the book (perhaps from before the host allowlist) can be kept as it is.
  const fieldError = bookFieldsProblem({ title, author, genre, coverImgSrc: coverImgSrc === book.coverImage ? undefined : coverImgSrc, cardColour })
  if (fieldError) return NextResponse.json({ error: fieldError }, { status: 400 })
  // A cover can be the reader's own upload, never someone else's (lib/uploads.ts).
  if (coverImgSrc && coverImgSrc !== book.coverImage && !(await shareableCover(coverImgSrc, currentUser.id))) {
    return NextResponse.json({ error: "That cover can't be used. Upload it instead" }, { status: 400 })
  }
  // Format and running time decide the unit: an audiobook with a running time runs on minutes.
  // Older clients send neither, which leaves the book's scale as it is.
  const parsedFormat = Object.values(EditionFormat).includes(format) ? (format as EditionFormat) : null
  const wantsMinutes = format === undefined ? book.progressUnit === "MINUTES" : parsedFormat === "AUDIOBOOK"
  const runningTime = wantsMinutes ? (audioMinutes === undefined ? book.audioMinutes : parseAudioMinutes(audioMinutes)) : null
  const totalPages = pages === undefined || pages === null || pages === "" ? 0 : parseInt(pages)
  if(!title || !author){
    return NextResponse.json({ error: 'Title and author are required' }, { status: 400 });
  }
  if (wantsMinutes && !runningTime) {
    return NextResponse.json({ error: "Enter the audiobook's running time" }, { status: 400 });
  }
  if (!wantsMinutes && !(totalPages > 0)) {
    return NextResponse.json({ error: 'Title, author and pages are required' }, { status: 400 });
  }
  if (isNaN(totalPages) || totalPages < 0) {
    return NextResponse.json({ error: 'Pages must be a number' }, { status: 400 });
  }

  // Changing the scale keeps the reader's place as a percent, so a circle doesn't see them drop to 0.
  const before = progressScale(book)
  const after = { unit: wantsMinutes ? "MINUTES" : "PAGES", total: wantsMinutes ? runningTime ?? 0 : totalPages } as const
  const moved = before.unit !== after.unit && before.total > 0 && before.current > 0
  // A place logged as a percent is the reader's own: the page (or minute) follows it on the new length,
  // so a Kindle book with no page count catches up when one is added (0 pages → 400 puts 25% on page 100).
  const position = book.currentPercent != null && after.total > 0 ? percentToPosition(book.currentPercent, after.total)
    : moved ? convertPosition(before.current, before.total, after.total) : null
  const open = book.status === "STARTED" || book.status === "PAUSED"
  // A length the reader changed is their own copy's. Saved as it was, it's no more certain than before; a
  // switch of format onto a length nobody touched is a guess again.
  const gaveLength = wantsMinutes ? runningTime !== book.audioMinutes : totalPages !== book.pages

  // Ended reads keep the format and length they were read in: a correction reaches the reads of this
  // edition, a switch to another format doesn't (lib/progress.ts readLengthsAfterEdit).
  const updatedBook = await prisma.$transaction(async (tx) => {
    const ended = await tx.bookRead.findMany({
      where: { bookId, status: { in: ["COMPLETED", "DNF"] } },
      select: { id: true, pages: true, progressUnit: true, audioMinutes: true },
    })
    const stamps = readLengthsAfterEdit(ended, book, { pages: totalPages, progressUnit: after.unit, audioMinutes: runningTime })
    for (const { id, data } of stamps) await tx.bookRead.update({ where: { id }, data })

    return tx.book.update({
      where: {
        id: bookId
      },
      data: {
        title,
        author,
        pages: totalPages,
        coverImage: coverImgSrc || book.coverImage,
        cardColour: cardColour || book.cardColour,
        genre: genre || null,
        progressUnit: wantsMinutes ? "MINUTES" : book.progressUnit ? "PAGES" : undefined,
        audioMinutes: runningTime,
        ...(gaveLength ? { lengthConfirmedAt: new Date() } : before.unit !== after.unit ? { lengthConfirmedAt: null } : {}),
        ...(position !== null && (wantsMinutes ? { currentMinute: position } : { currentPage: position })),
        // The open read mirrors the book's scale.
        ...(open && {
          reads: {
            updateMany: {
              where: { status: { in: ["STARTED", "PAUSED"] } },
              data: {
                progressUnit: wantsMinutes ? "MINUTES" : "PAGES",
                audioMinutes: runningTime,
                currentMinute: wantsMinutes ? position ?? book.currentMinute ?? 0 : null,
              },
            },
          },
        }),
      }
    })
  })
  // Their page now counts in the circles this book is in, which can open comments.
  if (gaveLength) await onBuddyReadProgress(currentUser.id, updatedBook)
  return NextResponse.json(updatedBook)
}
export async function DELETE(request: Request, props: { params: Promise<{ bookId: string }> }) {
  const params = await props.params;
  const bookId = params.bookId

  const { user: currentUser, response } = await requireUser();
  if (response) return response;

  const book = await prisma.book.findUnique({
    where: {
      id: bookId
    }
  })
  if(!book){
    return NextResponse.json({ error: 'No Book Found' }, { status: 404 });
  }
  if(book.userId !== currentUser.id){
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const user = await prisma.user.findUnique({
    where: {
      id: currentUser.id
    }
  })

  await prisma.book.delete({
    where: {
      id: bookId
    }
  })

  let updatedUser = {}
  if(user?.favouriteIds.includes(bookId)){
    const rawUpdatedUser = await prisma.user.update({
      where:{
        id:currentUser.id
      },
      data:{
        favouriteIds: user.favouriteIds.filter(favId => favId !== bookId)
      }
    })
    updatedUser = sanitizeUser(rawUpdatedUser)
  }
  return NextResponse.json({book,updatedUser})
}