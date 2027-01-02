"use client"
import { FC, useState } from 'react'
import { ChevronDown, Flame, Gauge, ShieldAlert } from 'lucide-react'
import { cn } from '@/lib/utils'
import { readableInk } from '@/lib/colour'
import {
  MOODS, MOOD_LABEL, MOODS_MAX, MOOD_PERCENT_MIN_READERS, PACES, PACE_LABEL, SPICE_HINT, SPICE_LABEL, SPICE_LEVELS, SPICE_MAX,
  SPICE_MIN_REPORTS, STORY_FOCUSES, STORY_FOCUS_LABEL, VERDICT_MIN_REPORTS, WARNING_LEVELS, WARNING_LEVEL_LABEL, WARNING_TOPICS,
  readsLike, shownMoods,
  type ContentWarning, type Mood, type ReaderTagsInput, type SpiceLevel, type TagAggregate, type WarningLevel, type WarningTopic,
} from '@/lib/workTags'

const plural = (n: number, word: string) => `${n} ${n === 1 ? word : `${word}s`}`

const levelClass: Record<WarningLevel, string> = {
  MINOR: "bg-neutral-100 dark:bg-neutral-800 text-foreground",
  MODERATE: "bg-amber-100 dark:bg-amber-900/40 text-amber-950 dark:text-amber-100",
  GRAPHIC: "bg-rose-100 dark:bg-rose-900/40 text-rose-950 dark:text-rose-100",
}

// ---- Reading the aggregate ------------------------------------------------------------------

// "emotional · tense · dark": the moods most readers gave a book, strongest first.
export const MoodChips: FC<{ moods: TagAggregate["moods"], readers: number, className?: string }> = ({ moods, readers, className }) => {
  if (moods.length === 0) return null
  const percents = readers >= MOOD_PERCENT_MIN_READERS
  return (
    <ul className={cn("flex flex-wrap items-center gap-2", className)} aria-label="Moods">
      {shownMoods(moods, readers, 6).map(({ mood, count }) => (
        <li
          key={mood}
          title={`${plural(count, "reader")} of ${readers}`}
          className="inline-flex items-center gap-1 rounded-full bg-neutral-100 dark:bg-neutral-800 px-3 h-7 text-xs font-medium"
        >
          {MOOD_LABEL[mood]}
          {percents && <span className="text-muted-foreground tabular-nums">{Math.round((count / readers) * 100)}%</span>}
        </li>
      ))}
      {!percents && <li className="px-1 text-xs text-muted-foreground">from {plural(readers, "reader")}</li>}
    </ul>
  )
}

// Each thing readers have flagged, with how strong most of them found it.
export const WarningChips: FC<{ warnings: (ContentWarning & { count?: number })[], className?: string }> = ({ warnings, className }) => (
  <ul className={cn("flex flex-wrap gap-2", className)}>
    {warnings.map((w) => (
      <li key={w.topic} title={w.count ? `${plural(w.count, "reader")}: ${WARNING_LEVEL_LABEL[w.level]}` : undefined} className={cn("inline-flex items-center gap-2 rounded-full px-3 h-7 text-xs font-medium", levelClass[w.level])}>
        {w.topic}
        <span className="opacity-70">{WARNING_LEVEL_LABEL[w.level]}</span>
      </li>
    ))}
  </ul>
)

// Collapsed behind a tap by default: a reader who wants to go in blind shouldn't have to look away.
export const ContentWarnings: FC<{ warnings: TagAggregate["warnings"], readers: number, className?: string }> = ({ warnings, readers, className }) => {
  const [open, setOpen] = useState(false)
  if (warnings.length === 0) return null
  const graphic = warnings.filter((w) => w.level === "GRAPHIC").length
  return (
    <div className={cn("raised", className)}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="flex w-full items-center gap-2 px-3 py-3 text-left text-sm rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <ShieldAlert size={16} aria-hidden className="shrink-0 text-muted-foreground" />
        <span className="flex-1">
          <span className="font-medium">{plural(warnings.length, "content warning")}</span>
          <span className="text-muted-foreground">{graphic > 0 ? ` · ${graphic} graphic` : ""} · from {plural(readers, "reader")}</span>
        </span>
        <ChevronDown size={16} aria-hidden className={cn("shrink-0 text-muted-foreground transition-transform", open && "rotate-180")} />
      </button>
      {open && <WarningChips warnings={warnings} className="px-3 pb-3" />}
    </div>
  )
}

// Five flames, `level` of them lit. Decorative: the words beside it say the level.
export const SpiceFlames: FC<{ level: SpiceLevel, size?: number, className?: string }> = ({ level, size = 14, className }) => (
  <span aria-hidden className={cn("inline-flex gap-1", className)}>
    {Array.from({ length: SPICE_MAX }, (_, i) => (
      <Flame key={i} size={size} className={i < level ? "fill-current text-foreground" : "text-neutral-300 dark:text-neutral-700"} />
    ))}
  </span>
)

// "Spice 3 of 5 · steamy": readers' median, once enough have reported it; before that, an "Early" reading
// from two or more readers, else when it will show. Deliberately no reader count once it's settled: the
// level is what a reader is after.
export const SpiceLine: FC<{ spice: TagAggregate["spice"] | undefined, className?: string }> = ({ spice, className }) => {
  if (!spice || spice.reports === 0) return null
  if (spice.level === null && spice.early !== null) {
    return (
      <p className={cn("flex flex-wrap items-center gap-x-2 gap-y-1 text-sm", className)} title={SPICE_HINT[spice.early]}>
        <SpiceFlames level={spice.early} size={16} />
        <span>
          <span className="font-medium">Early: spice {spice.early} of {SPICE_MAX}</span>
          <span className="text-muted-foreground"> · {SPICE_LABEL[spice.early]}, from {spice.reports} readers</span>
        </span>
      </p>
    )
  }
  if (spice.level === null) {
    return (
      <p className={cn("flex items-center gap-2 text-sm text-muted-foreground", className)}>
        <Flame size={16} aria-hidden className="shrink-0" />
        Spice shows once {SPICE_MIN_REPORTS} readers have reported it
      </p>
    )
  }
  return (
    <p className={cn("flex flex-wrap items-center gap-x-2 gap-y-1 text-sm", className)} title={SPICE_HINT[spice.level]}>
      <SpiceFlames level={spice.level} size={16} />
      <span>
        <span className="font-medium">Spice {spice.level} of {SPICE_MAX}</span>
        <span className="text-muted-foreground"> · {SPICE_LABEL[spice.level]}</span>
      </span>
    </p>
  )
}

// "Fast-paced · Character-driven · Ends on a cliffhanger": how the book reads, from readers' answers. An
// answer from fewer than VERDICT_MIN_REPORTS readers is early: alone, the line says so up front, as spice
// does; beside settled answers, it's muted and says how many readers gave it on hover.
export const ReadsLikeLine: FC<{ tags: Pick<TagAggregate, "pace" | "focus" | "cliffhanger"> | undefined, className?: string }> = ({ tags, className }) => {
  const parts = readsLike(tags)
  if (parts.length === 0) return null
  const allEarly = parts.every((p) => p.early)
  const most = Math.max(...parts.map((p) => p.reports))
  return (
    <p className={cn("flex flex-wrap items-center gap-x-2 gap-y-1 text-sm", className)} aria-label="How it reads">
      <Gauge size={16} aria-hidden className="shrink-0 text-muted-foreground" />
      <span>
        {allEarly && <span className="font-medium">Early: </span>}
        {parts.map((p, i) => (
          <span key={p.key}>
            {i > 0 && <span className="text-muted-foreground"> · </span>}
            <span
              title={p.early ? `Early: from ${plural(p.reports, "reader")}. Shows for sure once ${VERDICT_MIN_REPORTS} readers have answered.` : undefined}
              className={cn(allEarly ? "font-medium" : p.early ? "text-muted-foreground" : "font-medium")}
            >
              {i === 0 || !allEarly ? p.text : p.text.toLowerCase()}
            </span>
          </span>
        ))}
        {allEarly && <span className="text-muted-foreground"> · from {plural(most, "reader")}</span>}
      </span>
    </p>
  )
}

// Moods, spice and warnings together, for a book page. Renders nothing until someone has tagged the book.
// `flat`: on a page, where the warnings are a plain panel rather than a card.
export const WorkTagsSummary: FC<{ tags: TagAggregate | undefined, flat?: boolean, className?: string }> = ({ tags, flat = false, className }) => {
  if (!tags || tags.readers === 0) return null
  return (
    <div className={cn("flex flex-col gap-3", className)}>
      <MoodChips moods={tags.moods} readers={tags.readers} />
      <ReadsLikeLine tags={tags} />
      {tags.spiceApplies && <SpiceLine spice={tags.spice} />}
      <ContentWarnings warnings={tags.warnings} readers={tags.readers} className={flat ? "shadow-none" : undefined} />
    </div>
  )
}

// ---- Tagging at review time -----------------------------------------------------------------

interface ReaderTagsEditorProps {
  value: ReaderTagsInput
  onChange: (next: ReaderTagsInput) => void
  disabled?: boolean
  accent?: string
  // Spice is only asked of a reader who finished a book it applies to (spiceAskable in lib/workTags.ts).
  canReportSpice?: boolean
  // Whether it ends on a cliffhanger is only asked of a reader who finished it. Pace and story focus are
  // asked whenever the editor shows, which is only once a book is started.
  canReportCliffhanger?: boolean
}

export const EMPTY_TAGS: ReaderTagsInput = { moods: [], warnings: [], spice: null, pace: null, focus: null, cliffhanger: null }
const tagsKey = (t: ReaderTagsInput) =>
  JSON.stringify({
    m: [...t.moods].sort(), w: [...t.warnings].sort((x, y) => x.topic.localeCompare(y.topic)), s: t.spice ?? null,
    p: t.pace ?? null, f: t.focus ?? null, c: t.cliffhanger ?? null,
  })
export const sameTags = (a: ReaderTagsInput, b: ReaderTagsInput) => tagsKey(a) === tagsKey(b)

const chipBase = "inline-flex items-center h-8 px-3 rounded-full text-sm transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:opacity-50"

// One answer from a few, as chips: tapping the chosen one again clears it.
function ChoiceChips<T extends string | boolean>({ label, options, value, onChange, disabled, accent }: {
  label: string
  options: { value: T, text: string }[]
  value: T | null | undefined
  onChange: (next: T | null) => void
  disabled?: boolean
  accent?: string
}) {
  return (
    <div role="radiogroup" aria-label={label} className="flex flex-wrap gap-2">
      {options.map((o) => {
        const on = value === o.value
        return (
          <button
            key={String(o.value)}
            type="button"
            role="radio"
            aria-checked={on}
            disabled={disabled}
            onClick={() => onChange(on ? null : o.value)}
            style={on && accent ? { background: accent, borderColor: accent, color: readableInk(accent) } : undefined}
            className={cn(chipBase, "border", on ? "border-foreground bg-foreground text-background" : "border-neutral-300 dark:border-neutral-700 hover:bg-neutral-100 dark:hover:bg-neutral-900")}
          >
            {o.text}
          </button>
        )
      })}
    </div>
  )
}

export const ReaderTagsEditor: FC<ReaderTagsEditorProps> = ({ value, onChange, disabled, accent, canReportSpice, canReportCliffhanger }) => {
  const [adding, setAdding] = useState(false)
  const [topic, setTopic] = useState<WarningTopic | "">("")
  const [level, setLevel] = useState<WarningLevel>("MODERATE")
  const taken = new Set(value.warnings.map((w) => w.topic))

  const toggleMood = (mood: Mood) => {
    const has = value.moods.includes(mood)
    if (!has && value.moods.length >= MOODS_MAX) return
    onChange({ ...value, moods: has ? value.moods.filter((m) => m !== mood) : [...value.moods, mood] })
  }

  const addWarning = () => {
    if (!topic) return
    const next: ContentWarning = { topic, level }
    onChange({ ...value, warnings: [...value.warnings.filter((w) => w.topic !== topic), next] })
    setTopic("")
    setAdding(false)
  }

  const removeWarning = (t: WarningTopic) => onChange({ ...value, warnings: value.warnings.filter((w) => w.topic !== t) })

  const selectClass = "h-9 rounded-md border border-input bg-background px-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"

  return (
    <div className="flex flex-col gap-8">
      {/* A legend sits outside its fieldset's flex flow, so gap doesn't reach it: it needs its own margin. */}
      <fieldset className="flex flex-col gap-2">
        <legend className="mb-2 text-sm font-medium">
          How did it feel? <span className="font-normal text-muted-foreground">· optional, up to {MOODS_MAX}</span>
        </legend>
        <div className="flex flex-wrap gap-2">
          {MOODS.map((mood) => {
            const on = value.moods.includes(mood)
            return (
              <button
                key={mood}
                type="button"
                aria-pressed={on}
                disabled={disabled || (!on && value.moods.length >= MOODS_MAX)}
                onClick={() => toggleMood(mood)}
                style={on && accent ? { background: accent, borderColor: accent, color: readableInk(accent) } : undefined}
                className={cn(chipBase, "border", on ? "border-foreground bg-foreground text-background" : "border-neutral-300 dark:border-neutral-700 hover:bg-neutral-100 dark:hover:bg-neutral-900")}
              >
                {MOOD_LABEL[mood]}
              </button>
            )
          })}
        </div>
      </fieldset>

      <fieldset className="flex flex-col gap-3">
        <legend className="mb-1 text-sm font-medium">
          How did it read? <span className="font-normal text-muted-foreground">· optional</span>
        </legend>
        <div className="flex flex-col gap-2">
          <span className="text-sm text-muted-foreground">Pace</span>
          <ChoiceChips
            label="Pace"
            options={PACES.map((p) => ({ value: p, text: PACE_LABEL[p] }))}
            value={value.pace}
            onChange={(pace) => onChange({ ...value, pace })}
            disabled={disabled}
            accent={accent}
          />
        </div>
        <div className="flex flex-col gap-2">
          <span className="text-sm text-muted-foreground">Driven by</span>
          <ChoiceChips
            label="Driven by"
            options={STORY_FOCUSES.map((f) => ({ value: f, text: STORY_FOCUS_LABEL[f] }))}
            value={value.focus}
            onChange={(focus) => onChange({ ...value, focus })}
            disabled={disabled}
            accent={accent}
          />
        </div>
        {canReportCliffhanger && (
          <div className="flex flex-col gap-2">
            <span className="text-sm text-muted-foreground">Does it end on a cliffhanger?</span>
            <ChoiceChips
              label="Ends on a cliffhanger"
              options={[{ value: true, text: "yes" }, { value: false, text: "no" }]}
              value={value.cliffhanger}
              onChange={(cliffhanger) => onChange({ ...value, cliffhanger })}
              disabled={disabled}
              accent={accent}
            />
          </div>
        )}
      </fieldset>

      {canReportSpice && (
        <fieldset className="flex flex-col gap-2">
          <legend className="mb-1 text-sm font-medium">
            How spicy was it? <span className="font-normal text-muted-foreground">· optional</span>
          </legend>
          <p className="mb-1 text-sm text-muted-foreground">
            A book shows the middle answer once {SPICE_MIN_REPORTS} readers have given one. Tap your answer again to clear it.
          </p>
          <div role="radiogroup" aria-label="Spice level" className="flex flex-wrap gap-2">
            {SPICE_LEVELS.map((n) => {
              const on = value.spice === n
              return (
                <button
                  key={n}
                  type="button"
                  role="radio"
                  aria-checked={on}
                  aria-label={`${n}, ${SPICE_LABEL[n]}: ${SPICE_HINT[n]}`}
                  title={SPICE_HINT[n]}
                  disabled={disabled}
                  onClick={() => onChange({ ...value, spice: on ? null : n })}
                  style={on && accent ? { background: accent, borderColor: accent, color: readableInk(accent) } : undefined}
                  className={cn(chipBase, "gap-2 border tabular-nums", on ? "border-foreground bg-foreground text-background" : "border-neutral-300 dark:border-neutral-700 hover:bg-neutral-100 dark:hover:bg-neutral-900")}
                >
                  <span className="font-medium">{n}</span> {SPICE_LABEL[n]}
                </button>
              )
            })}
          </div>
          {value.spice != null && <p className="text-sm text-muted-foreground" aria-live="polite">{SPICE_HINT[value.spice as SpiceLevel]}</p>}
        </fieldset>
      )}

      <fieldset className="flex flex-col gap-2">
        <legend className="mb-1 text-sm font-medium">
          Content warnings <span className="font-normal text-muted-foreground">· optional</span>
        </legend>
        <p className="mb-1 text-sm text-muted-foreground">Other readers see these collapsed, so nobody gets more than they asked for.</p>
        {value.warnings.length > 0 && (
          <ul className="flex flex-wrap gap-2">
            {value.warnings.map((w) => (
              <li key={w.topic}>
                <button
                  type="button"
                  onClick={() => removeWarning(w.topic)}
                  disabled={disabled}
                  aria-label={`Remove ${w.topic} (${WARNING_LEVEL_LABEL[w.level]})`}
                  className={cn(chipBase, "gap-2 h-7 text-xs font-medium", levelClass[w.level])}
                >
                  {w.topic} <span className="opacity-70">{WARNING_LEVEL_LABEL[w.level]}</span> <span aria-hidden>×</span>
                </button>
              </li>
            ))}
          </ul>
        )}
        {adding ? (
          <div className="flex flex-wrap items-center gap-2">
            <label htmlFor="warning-topic" className="sr-only">Topic</label>
            <select id="warning-topic" value={topic} onChange={(e) => setTopic(e.target.value as WarningTopic)} disabled={disabled} className={cn(selectClass, "min-w-0 flex-1")}>
              <option value="">Choose a topic</option>
              {WARNING_TOPICS.filter((t) => !taken.has(t)).map((t) => <option key={t} value={t}>{t}</option>)}
            </select>
            <label htmlFor="warning-level" className="sr-only">Level</label>
            <select id="warning-level" value={level} onChange={(e) => setLevel(e.target.value as WarningLevel)} disabled={disabled} className={selectClass}>
              {WARNING_LEVELS.map((l) => <option key={l} value={l}>{WARNING_LEVEL_LABEL[l]}</option>)}
            </select>
            <button type="button" onClick={addWarning} disabled={disabled || !topic} className={cn(chipBase, "border border-foreground font-medium")}>Add</button>
            <button type="button" onClick={() => setAdding(false)} className="text-sm text-muted-foreground underline underline-offset-4 hover:text-foreground">Cancel</button>
          </div>
        ) : (
          <button type="button" onClick={() => setAdding(true)} disabled={disabled} className="w-fit text-sm underline underline-offset-4 text-muted-foreground hover:text-foreground">
            + Add a content warning
          </button>
        )}
      </fieldset>
    </div>
  )
}
