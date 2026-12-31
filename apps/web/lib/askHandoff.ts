// "I'm in the mood for…" on Discover hands its words to Ask the shelf (/discover/ask?q=…). The words travel in
// the link, but only a search asked for in this tab runs by itself: each one spends some of the reader's
// allowance, so a link someone sent them, or a reload, fills in the box and waits. Browser only.
const KEY = "bookmark:ask-shelf:asked"

const same = (text: string) => text.trim().toLowerCase()

export function markAsked(query: string) {
  try {
    sessionStorage.setItem(KEY, same(query))
  } catch {
    // Storage blocked: the box is filled in and they press Ask.
  }
}

// True once for a search marked above.
export function takeAsked(query: string): boolean {
  try {
    const asked = sessionStorage.getItem(KEY)
    sessionStorage.removeItem(KEY)
    return !!asked && asked === same(query)
  } catch {
    return false
  }
}
