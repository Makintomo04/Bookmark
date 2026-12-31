// The words for the pitch, shared by the web's landing page and the mobile welcome screen so they can't
// drift apart. Don't claim spoiler-locked comments are unique: StoryGraph's buddy reads have them too.
const headlineLines = ["Log it once.", "Read it together."] as const;

export const PITCH = {
  headline: headlineLines.join(" "),
  // The same words, for layouts that give each sentence its own line.
  headlineLines,
  // Names the habit the pitch is for, so readers who keep both apps recognise themselves at once.
  question: "Goodreads for friends, StoryGraph for stats?",
  answer: "Bookmark does both, in one app.",
  importLine: "Import your history in about a minute.",
} as const;
