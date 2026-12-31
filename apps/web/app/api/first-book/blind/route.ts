import { NextResponse } from "next/server";
import { requireUser } from "@/lib/apiAuth";
import { blindBooks } from "@/lib/blindDate";
import { zoneOf } from "@/lib/jobs/common";
import { localClock } from "@bookmark/shared/reminders";
import type { BlindDate } from "@bookmark/shared/blindDate";

// The blind books above the picker's covers (lib/blindDate.ts). Their own request, so looking up what each is about
// never holds up the covers. No AI.
export async function GET() {
  const { user, response } = await requireUser();
  if (response) return response;

  const body: BlindDate = { books: await blindBooks(user, localClock(new Date(), zoneOf(user.timeZone)).day) };
  return NextResponse.json(body, { headers: { "Cache-Control": "private, no-store" } });
}
