// patches/next@15.patch: what Next's router does when a page's data arrives after the reader has left that page.
// Unpatched, it put the page they left on screen under the new page's address, or threw the data away and never asked
// again, so Back stayed on the loading screen for good. If this fails after a Next update, the patch has been lost.
import assert from "node:assert/strict";
import Module from "node:module";
import { test } from "node:test";

// The router reads server responses with a module that only exists inside Next's own bundles. Nothing here uses it.
const loader = Module as unknown as { _load: (id: string, ...rest: unknown[]) => unknown };
const load = loader._load;
loader._load = (id, ...rest) => (id === "react-server-dom-webpack/client" ? {} : load(id, ...rest));

const require = Module.createRequire(import.meta.url);
const { serverPatchReducer } = require("next/dist/client/components/router-reducer/reducers/server-patch-reducer");

type Tree = [segment: string | string[], children: Record<string, Tree>];
const page: Tree = ["__PAGE__", {}];
const treeOf = (...segments: Tree[0][]): Tree =>
  segments.reduceRight<Tree>((child, segment) => [segment, { children: child }], page);

const stats = treeOf("", "(main)", "stats");
const feed = treeOf("", "(main)", "feed");
const profile = treeOf("", "(main)", "u", ["username", "ann", "d"]);

// Data asked for by one segment of `from`, arriving while `to` is on screen.
function arrive(from: Tree, lazySegmentPath: unknown[], to: Tree) {
  const lazyData: { discardedTree?: Tree } = {};
  const state = { tree: to, canonicalUrl: "/feed", pushRef: {}, focusAndScrollRef: { apply: false, segmentPaths: [] }, cache: {} };
  let read = false;
  const serverResponse = { get flightData() { read = true; return []; }, canonicalUrl: undefined };
  const next = serverPatchReducer(state, { previousTree: from, serverResponse, navigatedAt: 0, lazyData, lazySegmentPath });
  return { unchanged: next === state, discardedFor: lazyData.discardedTree, read };
}

test("data for a page the reader has left changes nothing, and is asked for again when they come back", () => {
  const beside = arrive(stats, ["children", "(main)", "children", "stats"], feed);
  assert.equal(beside.unchanged, true);
  assert.equal(beside.discardedFor, stats);

  // A page with its own loading screen asks from further down the tree.
  const deeper = arrive(profile, ["children", "(main)", "children", "u", "children", ["username", "ann", "d"], "children", "__PAGE__"], feed);
  assert.equal(deeper.unchanged, true);
  assert.equal(deeper.discardedFor, profile);
});

test("one reader's profile doesn't take another's data", () => {
  const ben = treeOf("", "(main)", "u", ["username", "ben", "d"]);
  const { discardedFor } = arrive(profile, ["children", "(main)", "children", "u", "children", ["username", "ann", "d"]], ben);
  assert.equal(discardedFor, profile);
});

test("data for the page on screen is used", () => {
  const { discardedFor, read } = arrive(stats, ["children", "(main)", "children", "stats"], stats);
  assert.equal(discardedFor, undefined);
  assert.equal(read, true);
});
