// Where each page's breadcrumb leads back to.
//
//   node --import ./scripts/test/register.mjs --test scripts/test/trail.test.ts
import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { backTo, cameFrom, parseTrail, sectionStop, steppedTo, visit, withAddress, type Stop } from '../../lib/trail'

const stop = (path: string, label = path): Stop => sectionStop(path) ?? { path, label }
// Follow links through these pages, in order.
const through = (...paths: string[]) => paths.reduce<Stop[]>((trail, path) => visit(trail, stop(path)), [])
const crumb = (trail: Stop[]) => trail.at(-2)?.path ?? null

describe('visit', () => {
  it('leads back to the page you came from, whatever kind it is', () => {
    assert.equal(crumb(through('/discover', '/books/a')), '/discover')
    assert.equal(crumb(through('/discover', '/books/a', '/authors/x')), '/books/a')
    assert.equal(crumb(through('/feed', '/u/sam/reviews/1')), '/feed')
    assert.equal(crumb(through('/circles', '/clubs/1', '/circles/2')), '/clubs/1')
  })
  it('keeps the start while you go from book to book, or between shelves', () => {
    assert.equal(crumb(through('/discover', '/books/a', '/books/b')), '/discover')
    assert.equal(crumb(through('/u/sam', '/u/sam/shelf/finished', '/u/sam/shelf/reading')), '/u/sam')
  })
  it("doesn't count a book's lists, or another reader's shelf, as a swap", () => {
    assert.equal(crumb(through('/books/a', '/books/a/lists')), '/books/a')
    assert.equal(crumb(through('/u/sam/shelf/finished', '/u/jo/shelf/finished')), '/u/sam/shelf/finished')
  })
  it('follows a link to an earlier page as a new step', () => {
    assert.equal(crumb(through('/discover', '/books/a', '/feed', '/books/a')), '/feed')
  })
  it('changes nothing when the page is said twice', () => {
    const trail = through('/discover', '/books/a')
    assert.deepEqual(visit(trail, stop('/books/a')), trail)
  })
  it('forgets the oldest pages rather than growing for ever', () => {
    assert.equal(through(...Array.from({ length: 50 }, (_, i) => `/authors/${i}`)).length, 20)
  })
})

describe('backTo', () => {
  it("doesn't leave a book and its author leading to each other", () => {
    const back = visit(backTo(through('/discover', '/books/a', '/authors/x'), '/books/a'), stop('/books/a'))
    assert.equal(crumb(back), '/discover')
  })
  it('leaves the trail alone when the page was never on it', () => {
    const trail = through('/discover', '/books/a')
    assert.deepEqual(backTo(trail, '/authors/x'), trail)
  })
})

describe('steppedTo', () => {
  it("steps back whether or not the page has been drawn yet", () => {
    const left = through('/discover', '/books/a', '/authors/x')
    assert.equal(crumb(steppedTo(left, '/books/a')), '/discover')
    assert.equal(crumb(steppedTo(visit(left, stop('/books/a')), '/books/a')), '/discover')
  })
  it('steps back past a main section too', () => {
    assert.equal(crumb(steppedTo(through('/discover', '/books/a', '/feed', '/books/a'), '/books/a')), '/discover')
  })
  it('leaves the trail alone for a page it has only just reached', () => {
    const trail = through('/discover', '/books/a')
    assert.deepEqual(steppedTo(trail, '/books/a'), trail)
    assert.deepEqual(steppedTo(trail, '/authors/x'), trail)
  })
})

describe('cameFrom', () => {
  it('says the same before and after the visit is noted', () => {
    const before = through('/discover', '/books/a')
    const after = visit(before, stop('/authors/x', 'X'))
    assert.equal(cameFrom(before, '/authors/x', 'X')?.path, '/books/a')
    assert.equal(cameFrom(after, '/authors/x', 'X')?.path, '/books/a')
  })
  it('is empty for a page opened from a shared link', () => {
    assert.equal(cameFrom([], '/authors/x', 'X'), null)
  })
  it('skips a form once it has been sent', () => {
    const onForm = through('/circles')
    assert.equal(cameFrom(onForm, '/circles/new')?.path, '/circles')
    assert.equal(crumb(visit(onForm, stop('/circles/2'))), '/circles')
  })
})

describe('withAddress', () => {
  it("keeps a page's search, so its crumb brings the results back", () => {
    const trail = visit(withAddress(through('/discover'), '/discover?q=dune'), stop('/books/a'))
    assert.deepEqual(trail.at(-2), { path: '/discover?q=dune', label: 'Discover' })
  })
  it("doesn't rename a page that hasn't said what it is yet", () => {
    const trail = through('/discover')
    assert.deepEqual(withAddress(trail, '/authors/x'), trail)
  })
})

describe('sectionStop', () => {
  it('names the main sections as the menus do', () => {
    assert.deepEqual(sectionStop('/circles'), { path: '/circles', label: 'Reading circles' })
    assert.deepEqual(sectionStop('/staff/reports?id=1'), { path: '/staff/reports?id=1', label: 'Staff' })
    assert.deepEqual(sectionStop('/'), { path: '/', label: 'Home', home: true })
  })
  it('leaves every other page to name itself', () => {
    assert.equal(sectionStop('/authors/x'), null)
    assert.equal(sectionStop('/circles/new'), null)
  })
})

describe('parseTrail', () => {
  it('reads nothing from a missing or broken trail', () => {
    assert.deepEqual(parseTrail(null), [])
    assert.deepEqual(parseTrail('{'), [])
    assert.deepEqual(parseTrail('{"path":"/"}'), [])
    assert.deepEqual(parseTrail('[{"path":"/discover","label":"Discover"},{"path":1}]'), [{ path: '/discover', label: 'Discover' }])
  })
})
