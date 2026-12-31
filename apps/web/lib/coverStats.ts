// How many covers /stats draws its cover charts with. No database, so scripts/test/coverStats.test.ts can check it.

// A star column is a wall of covers, three wide (two on a phone), so eighteen fill it six rows deep.
export const MOST_STAR_COVERS = 18;
// The fan on the top genre's and top author's panels.
export const PANEL_COVERS = 4;

// How many covers each column shows. One a book while the tallest column fits; past that every column shrinks by the
// same amount, so they still compare, and `each` says how many books a cover stands for.
export function coverColumns(counts: number[]): { shown: number[]; each: number } {
  const max = Math.max(0, ...counts);
  if (max <= MOST_STAR_COVERS) return { shown: [...counts], each: 1 };
  const each = max / MOST_STAR_COVERS;
  return { shown: counts.map((n) => (n > 0 ? Math.max(1, Math.round(n / each)) : 0)), each };
}
