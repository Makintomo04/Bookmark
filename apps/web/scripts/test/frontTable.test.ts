// Where each book stands on Discover's front table (lib/frontTable.ts). No network.
//
//   node --import ./scripts/test/register.mjs --test scripts/test/frontTable.test.ts
import { test } from "node:test"
import assert from "node:assert/strict"
import { standsFor } from "@/lib/frontTable"

const slots = (count: number, front: number, previous?: number) => standsFor(count, front, previous).map((s) => s.slot)

test("the front book is largest and the rest stand behind it, never overlapping", () => {
  const stands = standsFor(4, 0)
  assert.deepEqual(stands.map((s) => s.slot), [0, 1, 2, 3])
  assert.equal(stands[0].scale, 1)
  for (let i = 1; i < stands.length; i++) {
    assert.ok(stands[i].scale < stands[i - 1].scale)
    assert.ok(stands[i].covers >= stands[i - 1].covers + stands[i - 1].scale - 0.001)
  }
})

test("a short list shows every book; a longer one keeps the last off the left end", () => {
  for (const count of [1, 2, 3, 4]) assert.ok(slots(count, 0).every((s) => s >= 0))
  assert.deepEqual(slots(5, 0), [0, 1, 2, 3, -1])
  assert.deepEqual(slots(5, 2), [3, -1, 0, 1, 2])
})

test("exactly one book is at the front, whichever is chosen", () => {
  for (let count = 1; count <= 8; count++)
    for (let front = 0; front < count; front++) {
      const at = slots(count, front)
      assert.equal(at[front], 0)
      assert.equal(at.filter((s) => s === 0).length, 1)
      assert.equal(new Set(at).size, count)
    }
})

test("only books that go round the end jump; the rest slide", () => {
  // Next: the front one slides off the left, and the one waiting there appears at the far end.
  assert.deepEqual(standsFor(6, 1, 0).map((s) => s.jumped), [false, false, false, false, false, true])
  // Back: the waiting one slides in, and the one at the far end goes to wait.
  assert.deepEqual(standsFor(6, 0, 1).map((s) => s.jumped), [false, false, false, false, false, true])
  // Straight to the third along: the ones passed over, and the one waiting, appear further along.
  assert.deepEqual(standsFor(6, 3, 0).map((s) => s.jumped), [true, true, false, false, false, true])
  // Nothing moved.
  assert.ok(standsFor(6, 2, 2).every((s) => !s.jumped))
})

test("an empty list is an empty table", () => {
  assert.deepEqual(standsFor(0, 0), [])
})
