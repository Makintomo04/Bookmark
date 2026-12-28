// The phone tab bar: which tab is lit, and where the bar steps aside.
//
//   node --import ./scripts/test/register.mjs --test scripts/test/tabBar.test.ts
import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { activeTab, hidesTabBar } from '../../lib/tabBar'

describe('activeTab', () => {
  it('lights Library on your own profile and the pages under it', () => {
    assert.equal(activeTab('/u/nadia', 'nadia'), 'library')
    assert.equal(activeTab('/u/nadia/shelf/read', 'nadia'), 'library')
    assert.equal(activeTab('/notes', 'nadia'), 'library')
  })
  it("lights nothing on another reader's profile, even one whose name starts the same", () => {
    assert.equal(activeTab('/u/sam', 'nadia'), null)
    assert.equal(activeTab('/u/nadiareads', 'nadia'), null)
    assert.equal(activeTab('/u/nadia', null), null)
  })
  it('keeps a section lit on the pages inside it', () => {
    assert.equal(activeTab('/feed', 'nadia'), 'feed')
    assert.equal(activeTab('/circles/new', 'nadia'), 'circles')
    assert.equal(activeTab('/clubs/abc', 'nadia'), 'circles')
    assert.equal(activeTab('/discover/genre/fantasy', 'nadia'), 'discover')
    assert.equal(activeTab('/authors/le-guin/series/earthsea', 'nadia'), 'discover')
  })
  it('lights More on the places it links to', () => {
    for (const path of ['/more', '/stats/explore', '/achievements', '/wrapped/2026', '/favourites', '/settings', '/plus', '/import', '/privacy']) {
      assert.equal(activeTab(path, 'nadia'), 'more', path)
    }
  })
  it('lights nothing on a book, or on a path that only starts like a section', () => {
    assert.equal(activeTab('/books/OL1W-dune', 'nadia'), null)
    assert.equal(activeTab('/feedback', 'nadia'), null)
  })
})

describe('hidesTabBar', () => {
  it('steps aside on a reading circle, where the comment box is fixed to the bottom', () => {
    assert.equal(hidesTabBar('/circles/clx123'), true)
    assert.equal(hidesTabBar('/circles/clx123/'), true)
  })
  it('stays on the list, on starting or joining a circle, and on clubs', () => {
    for (const path of ['/circles', '/circles/new', '/circles/join/abc', '/clubs/abc', '/u/nadia', '/']) {
      assert.equal(hidesTabBar(path), false, path)
    }
  })
})
