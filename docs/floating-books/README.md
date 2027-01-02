# Floating books

Blank hardbacks hanging in the air, dyed in a reader's favourite colour, which lean away from the cursor. Built for the
private profile in December 2026 and taken off it: no other profile has anything floating, and that page should be as
plain as the rest. Kept because the idea was liked. Nothing in the app uses this folder.

It suits a page that stands on its own and has little on it: a welcome or sign-up step, an empty state, a 404, a
Wrapped slide, a launch page.

## modern/ (start here)

Six books made to look like today's special editions: bold printed covers, sprayed page edges, two with the logo's red
ribbon. No titles, so they say nothing about anyone's reading.

- `demo.html`: open it in a browser. It has the placing, the movement and the colours, with switches for colour, light or
  dark, and a phone. Nothing moves until the cursor does; on a phone they settle once as the page opens; with reduced
  motion they're still.
- `*.webp`: three pictures a book (555 KB for all six). `x` is the whole book undyed, `x-second` is where the second
  colour goes, `x-trim` is what isn't dyed (white, foil, paper, ribbon).
- To change one: `covers.mjs` draws the covers flat, `modern.py` binds and photographs them in Blender,
  `export-modern.mjs` crops them. Each says at its top how it's run.

Measured in the demo: 60 frames a second, and at least 17px from the words at ten sizes from 320 to 1920 wide.

## antique/

The first set: eleven cloth and leather bindings, with the React component and styles that ran them in the app
(`FloatingBooks.tsx`, `floating-book.css`). They looked good but like an old library rather than like Bookmark. The
component is the one to start from in React; it needs the third picture and the second colour from the demo to use the
modern books.
