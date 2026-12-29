import { joinLabels } from "@bookmark/shared/genres";

// Words on a book's page.

export const capitalise = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
export const ratingsText = (n: number) => `${n.toLocaleString("en-GB")} ${n === 1 ? "rating" : "ratings"}`;

// "You, Maya and Priya", or "You, Maya and 3 others" once a circle is too big to name.
export function circleNames(others: string[]): string {
  if (others.length === 0) return "Just you so far";
  if (others.length <= 3) return joinLabels(["You", ...others]);
  return `You, ${others[0]} and ${others.length - 1} others`;
}
