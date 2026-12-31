import { NextResponse } from "next/server";
import { requireUser } from "@/lib/apiAuth";
import { starterInput } from "@/lib/firstBook";
import { preferencesOf } from "@/lib/preferences";
import { starterSections, type FirstBookPicks } from "@bookmark/shared/firstBook";

// The book picker (BOO-52: onboarding's first book, and "Help me pick a book" after), for the web's /first-book and the app's picker: your Want to read,
// what people you follow loved, the team's picks and what's popular in your genres. No AI, so it works with
// AI features off; Ask the shelf is offered after it as a separate, labelled step.
export async function GET() {
  const { user, response } = await requireUser();
  if (response) return response;

  const { input } = await starterInput(user);
  const body: FirstBookPicks = {
    sections: starterSections(input),
    hasGenres: (user.favGenres ?? []).length > 0,
    aiFeatures: preferencesOf(user).aiFeatures,
  };
  return NextResponse.json(body);
}
