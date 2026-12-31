// How Discover's Bookmark Picks fill their rows (lib/picksLayout.ts). No network.
//
//   node --import ./scripts/test/register.mjs --test scripts/test/picksLayout.test.ts
import { test } from "node:test"
import assert from "node:assert/strict"
import { picksLayout } from "@/lib/picksLayout"

// Places boxes the way a CSS grid does, in order and never going back, and returns the cells left empty.
function emptyCells(boxes: { span: number, rows: number }[], columns: number) {
  const taken: boolean[][] = []
  const free = (r: number, c: number) => !taken[r]?.[c]
  let row = 0, col = 0
  for (const { span, rows } of boxes) {
    const fits = () => col + span <= columns && Array.from({ length: rows }, (_, r) => Array.from({ length: span }, (_, c) => free(row + r, col + c)).every(Boolean)).every(Boolean)
    while (!fits()) if (++col + span > columns) { col = 0; row++ }
    for (let r = row; r < row + rows; r++) for (let c = col; c < col + span; c++) (taken[r] ??= Array(columns).fill(false))[c] = true
    col += span
  }
  return taken.flat().filter((cell) => !cell).length
}

test("the check itself sees a gap: six lists in a plain grid of four leave three empty places", () => {
  assert.equal(emptyCells([{ span: 2, rows: 2 }, ...Array(5).fill({ span: 1, rows: 1 })], 4), 3)
})

test("every row is full on a tablet and on a wide screen, for any number of lists", () => {
  for (let count = 1; count <= 30; count++) {
    const { lead, rest } = picksLayout(count)
    assert.equal(rest.length, count - 1, `${count} lists`)
    assert.equal(emptyCells([lead, ...rest].map((s) => ({ span: s.tablet, rows: 1 })), 2), 0, `${count} lists on a tablet`)
    assert.equal(emptyCells([{ span: lead.wide, rows: lead.rows }, ...rest.map((s) => ({ span: s.wide, rows: 1 }))], 12), 0, `${count} lists on a wide screen`)
  }
})

test("the large list is never smaller than the ones around it, and no other takes a whole row", () => {
  for (let count = 1; count <= 30; count++) {
    const { lead, rest } = picksLayout(count)
    assert.ok(rest.every((s) => s.wide <= lead.wide && s.wide <= 6), `${count} lists`)
  }
})
