import { NextResponse } from "next/server";
import { requirePermission } from "@/lib/apiAuth";
import { can } from "@/lib/roles";
import { openAppealCount, reportCounts, staffDesk } from "@/lib/staffOverview";
import { waitingCount } from "@/lib/staffReportRules";

// Everything on the overview (lib/staffOverview.ts staffDesk). ?part=counts is only the numbers on the tabs:
// the report counts, `waiting` for the Staff link and the Reports tab (escalated items count only for
// admins), and for admins the appeals to decide, on the Readers tab.
export async function GET(req: Request) {
  const { user, response } = await requirePermission("reports.review");
  if (response) return response;
  if (new URL(req.url).searchParams.get("part") !== "counts") return NextResponse.json(await staffDesk(user));
  const [counts, appeals] = await Promise.all([reportCounts(), can(user, "users.suspend") ? openAppealCount() : 0]);
  const waiting = waitingCount({ open: counts.openTotal, escalated: counts.escalated }, user);
  return NextResponse.json({ ...counts, waiting, appeals });
}
