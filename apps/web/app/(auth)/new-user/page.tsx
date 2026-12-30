"use client"
import { useEffect, useRef, useState } from 'react'
import Image from 'next/image'
import { useRouter } from 'next/navigation'
import axios from 'axios'
import { notify, apiError } from '@/lib/notify'
import { useForm } from 'react-hook-form'
import { BookOpen, Camera, Check, ChevronRight, Compass, Loader2, Target, Upload, Users } from 'lucide-react'
import Loader from '@/app/components/Loader'
import FetchErrorState from '@/app/components/FetchErrorState'
import { Button } from '@/app/components/ui/button'
import { ClearableInput } from '@/app/components/ui/clearable-input'
import ColourSwatches from '@/app/components/profile/ColourSwatches'
import CommunityStep from '@/app/components/new-user/CommunityStep'
import AuthFrame, { StepsFrame } from '@/app/components/auth/AuthFrame'
import useUser from '@/app/hooks/useUser'
import useImageUpload from '@/app/hooks/useImageUpload'
import useBookEntryModal from '@/app/hooks/useBookEntryModal'
import { cn } from '@/lib/utils'
import { bannerTintCss } from '@/lib/banners'
import { readableInk } from '@/lib/colour'
import { safeCallbackPath } from '@/lib/callbackUrl'
import { signupSourceFrom } from '@bookmark/shared/signupSource'
import { DEFAULT_COLOUR, DISPLAY_NAME_MAX, displayNameProblem, normaliseDisplayName, normaliseUsername, suggestUsername, usernameProblem } from '@/lib/profile'

// Three screens: the profile (username, colour and an optional photo), genres and profile visibility,
// then a few ways to start the shelf. The profile saves at the end of the first, so the
// rest are genuinely optional, and readers who arrived from somewhere (e.g. a reading circle invite) skip them
// and go straight back there.

type ProfileForm = { username: string; displayName: string; color: string; imageSrc: string }
type Availability = "idle" | "checking" | "available" | "taken"

const fieldClass = "w-full h-11 pointer-fine:h-10 rounded-md border bg-background px-3 text-base pointer-fine:text-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:opacity-60"
const GOAL_PRESETS = [12, 24, 52]

type Step = 1 | 2 | 3
const STEPS = ["Your profile", "What you read", "Where to start"] as const

const Page = () => {
  const { user, mutate, isError } = useUser()
  const router = useRouter()
  const openBookEntry = useBookEntryModal((s) => s.onOpen)
  const [ready, setReady] = useState(false)
  const [step, setStep] = useState<Step>(1)
  const [saving, setSaving] = useState(false)
  const [nextPath, setNextPath] = useState<string | null>(null)
  const [availability, setAvailability] = useState<Availability>("idle")
  const avatarInput = useRef<HTMLInputElement>(null)

  const { register, handleSubmit, setValue, watch, setError, reset, formState: { errors } } = useForm<ProfileForm>({
    defaultValues: { username: "", displayName: "", color: DEFAULT_COLOUR, imageSrc: "" },
  })
  const [username, displayName, colour, imageSrc] = watch(["username", "displayName", "color", "imageSrc"])
  const accent = colour || DEFAULT_COLOUR
  const avatar = useImageUpload((url) => setValue("imageSrc", url, { shouldDirty: true }))

  // Decided once, on the first load: a background refetch after saving must not bounce the reader off the later steps.
  const checked = useRef(false)
  useEffect(() => {
    if (!user || checked.current) return
    checked.current = true
    const callback = safeCallbackPath(new URLSearchParams(window.location.search).get("callbackUrl"), window.location.origin)
    setNextPath(callback)
    if (user.favColour) {
      router.replace(callback ?? "/")
      return
    }
    // Google and GitHub accounts arrive with a name and photo; start from those.
    reset({ username: suggestUsername(user), displayName: "", color: DEFAULT_COLOUR, imageSrc: user.image ?? "" })
    setReady(true)
  }, [user, router, reset])

  // Debounced, and ignores replies to names the reader has since typed past.
  useEffect(() => {
    const name = normaliseUsername(username)
    if (usernameProblem(name)) {
      setAvailability("idle")
      return
    }
    setAvailability("checking")
    let current = true
    const timer = setTimeout(() => {
      axios.get(`/api/new-user?username=${encodeURIComponent(name)}`)
        .then((res) => { if (current) setAvailability(res.data?.available ? "available" : "taken") })
        .catch(() => { if (current) setAvailability("idle") })
    }, 350)
    return () => { current = false; clearTimeout(timer) }
  }, [username])

  const onSubmit = async (data: ProfileForm) => {
    if (availability === "taken") {
      setError("username", { type: "server", message: "That username is already taken." }, { shouldFocus: true })
      return
    }
    setSaving(true)
    try {
      const res = await axios.post("/api/new-user", { username: normaliseUsername(data.username), displayName: normaliseDisplayName(data.displayName) || undefined, color: data.color, imageSrc: data.imageSrc || undefined, source: signupSourceFrom(nextPath) ?? undefined })
      mutate(res.data, { revalidate: false })
      if (nextPath) {
        router.push(nextPath)
        return
      }
      setStep(2)
      window.scrollTo(0, 0)
    } catch (err) {
      const message = axios.isAxiosError(err) && err.response?.data?.error || "Couldn't save your profile. Check your connection and try again."
      const field = axios.isAxiosError(err) ? err.response?.data?.field : null
      if (field === "username" || field === "displayName") {
        setError(field, { type: "server", message }, { shouldFocus: true })
      } else {
        notify.error(message)
      }
    }
    setSaving(false)
  }

  if (!ready) {
    // Without this, a failed /api/user (signed out, offline, a server error) would spin forever.
    if (isError) {
      return (
        <div className="min-h-dvh w-full flex items-start sm:items-center justify-center px-4 py-10">
          <div className="w-full max-w-md">
            <FetchErrorState error={isError} what="your account" onRetry={() => mutate()} />
          </div>
        </div>
      )
    }
    return <div className="min-h-dvh w-full"><Loader /></div>
  }

  const savedName = normaliseUsername(username)
  // What heads their profile: the display name when they give one, else the username.
  const shownName = normaliseDisplayName(displayName) || savedName
  const profileHref = `/u/${encodeURIComponent(savedName)}`
  const initial = (savedName[0] ?? "?").toUpperCase()
  const avatarSrc = avatar.preview || imageSrc
  const busy = saving || avatar.isUploading

  const usernameHint = errors.username
    ? <p id="username-hint" role="alert" className="text-sm text-danger">{errors.username.message}</p>
    : availability === "taken"
      ? <p id="username-hint" role="alert" className="text-sm text-danger">That username is already taken.</p>
      : availability === "available"
        ? <p id="username-hint" className="text-sm text-green-700 dark:text-green-400 flex items-start gap-1 [overflow-wrap:anywhere]"><Check size={14} className="mt-[3px] shrink-0" aria-hidden /> <span className="min-w-0">Available · your profile will be <span className="inline-block max-w-full">/u/{savedName}</span></span></p>
        : <p id="username-hint" className="text-sm text-muted-foreground [overflow-wrap:anywhere]">{availability === "checking" ? "Checking…" : <>Your profile will be <span className="inline-block max-w-full">/u/{savedName || "…"}</span></>}</p>

  const profileStep = (
    <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-6" noValidate>
      {/* Live preview of the profile header, which doubles as the photo picker. */}
      <div className="overflow-hidden rounded-xl border bg-popover">
        {/* The strip every profile has until they upload a banner (BOO-99). */}
        <div className="h-20 transition-colors sm:h-24" style={{ background: bannerTintCss(accent) }} />
        <div className="flex items-start gap-4 px-4 pb-4 sm:px-6 sm:pb-5">
          <button
            type="button"
            onClick={() => avatarInput.current?.click()}
            disabled={busy}
            aria-label={imageSrc ? "Change profile picture" : "Add a profile picture"}
            className="group relative -mt-8 size-20 shrink-0 overflow-hidden rounded-full border-4 border-popover grid place-items-center text-3xl font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
            style={{ background: accent, color: readableInk(accent) }}
          >
            {avatarSrc ? <Image src={avatarSrc} alt="" fill sizes="80px" unoptimized={!!avatar.preview} className="object-cover" /> : <span aria-hidden>{initial}</span>}
            <span className={cn("absolute inset-0 grid place-items-center bg-neutral-950/50 text-white transition-opacity", avatar.isUploading ? "opacity-100" : "opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100")}>
              {avatar.isUploading ? <Loader2 className="size-5 animate-spin motion-reduce:animate-none" aria-hidden /> : <Camera className="size-5" aria-hidden />}
            </span>
          </button>
          <input
            ref={avatarInput}
            type="file"
            accept="image/*"
            aria-label="Upload profile picture"
            className="sr-only"
            tabIndex={-1}
            onChange={(e) => { avatar.upload(e.target.files?.[0]); e.target.value = "" }}
          />
          <div className="min-w-0 pt-2 leading-tight">
            <p className="truncate font-display text-xl font-semibold">{shownName || "your-name"}</p>
            {shownName !== savedName && savedName && <p className="truncate text-sm text-muted-foreground">@{savedName}</p>}
            <div className="mt-1 flex gap-3 text-sm text-muted-foreground">
              <button type="button" onClick={() => avatarInput.current?.click()} disabled={busy} className="-my-1.5 rounded-sm py-1.5 font-medium text-foreground underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-60">
                {imageSrc ? "Change photo" : "Add a photo"}
              </button>
              {imageSrc ? (
                <button type="button" onClick={() => setValue("imageSrc", "")} disabled={busy} className="-my-1.5 rounded-sm py-1.5 underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-60">Remove</button>
              ) : <span>optional</span>}
            </div>
          </div>
        </div>
      </div>

      <div className="grid gap-6 sm:grid-cols-2">
      <div className="flex min-w-0 flex-col gap-2">
        <label htmlFor="username" className="text-sm font-medium">Username</label>
        <ClearableInput
          id="username"
          autoComplete="username"
          autoCapitalize="none"
          spellCheck={false}
          placeholder="e.g. bookworm99"
          disabled={saving}
          aria-invalid={!!errors.username || availability === "taken"}
          aria-describedby="username-hint"
          className={cn(fieldClass, errors.username || availability === "taken" ? "border-danger" : "border-input")}
          {...register("username", {
            validate: (v) => {
              const name = normaliseUsername(v)
              if (!name) return "Choose a username."
              return usernameProblem(name) ?? true
            },
          })}
        />
        {usernameHint}
      </div>

      <div className="flex min-w-0 flex-col gap-2">
        <div className="flex items-baseline justify-between gap-3">
          <label htmlFor="displayName" className="text-sm font-medium">Display name <span className="font-normal text-muted-foreground">· optional</span></label>
          <span className={cn("text-xs tabular-nums", (displayName?.length ?? 0) > DISPLAY_NAME_MAX ? "text-danger" : "text-muted-foreground")} aria-live="polite">
            {displayName?.length ?? 0}/{DISPLAY_NAME_MAX}
          </span>
        </div>
        <ClearableInput
          id="displayName"
          autoComplete="name"
          placeholder="e.g. Jane Reader"
          disabled={saving}
          aria-invalid={!!errors.displayName}
          aria-describedby="display-name-hint"
          className={cn(fieldClass, errors.displayName ? "border-danger" : "border-input")}
          {...register("displayName", { validate: (v) => displayNameProblem(normaliseDisplayName(v)) ?? true })}
        />
        {errors.displayName
          ? <p id="display-name-hint" role="alert" className="text-sm text-danger">{errors.displayName.message}</p>
          : <p id="display-name-hint" className="text-sm text-muted-foreground">Heads your profile, with your username under it. Skip it to go by your username.</p>}
      </div>
      </div>

      <div className="flex flex-col gap-2">
        <span id="colour-label" className="text-sm font-medium">Your colour</span>
        <p className="-mt-1 text-sm text-muted-foreground">Tints your banner and buttons, and fills your avatar until you add a photo.</p>
        <div className="mt-1">
          <ColourSwatches value={accent} onChange={(c) => setValue("color", c, { shouldDirty: true })} labelledBy="colour-label" disabled={saving} />
        </div>
      </div>

      <Button type="submit" disabled={busy || availability === "checking"} loading={saving} className="mt-2 sm:min-w-40 sm:self-start">
        {saving ? "Saving…" : nextPath ? "Save and continue" : "Continue"}
      </Button>
    </form>
  )

  const shelfStep = (
    <div className="flex flex-col gap-6">
      {/* What the landing page promises, so it leads: pick the book, then the circle form opens with it. */}
      <button
        type="button"
        onClick={() => { openBookEntry(undefined, { shelf: "STARTED", startCircle: true }); router.push(profileHref) }}
        className="group flex w-full items-center gap-4 rounded-xl border bg-popover p-5 text-left transition-colors hover:border-input active:bg-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:p-6"
      >
        <Users size={24} strokeWidth={1.75} className="shrink-0 self-start text-brand-text" aria-hidden />
        <span className="min-w-0 flex-1">
          <span className="block font-display text-2xl font-semibold leading-7">Start a reading circle</span>
          <span className="mt-2 block text-muted-foreground">Read one book with friends: pick it, share one link, and talk about it as you go.</span>
        </span>
        <ChevronRight size={20} className={chevronClass} aria-hidden />
      </button>

      <div className="divide-y border-y sm:border-x sm:border-x-transparent">
        {/* For a reader who doesn't know what to read yet (BOO-52). No AI: Ask the shelf is offered on that page, labelled. */}
        <ShelfOption
          icon={<Compass size={20} strokeWidth={1.75} aria-hidden />}
          title="Help me pick my first book"
          description="Popular books in the genres you picked, and what the Bookmark team and people you follow recommend."
          onClick={() => router.push("/first-book")}
        />
        <ShelfOption
          icon={<BookOpen size={20} strokeWidth={1.75} aria-hidden />}
          title="Add the book you're reading"
          description="Search by title or author."
          onClick={() => { openBookEntry(undefined, { shelf: "STARTED" }); router.push(profileHref) }}
        />
        <ShelfOption
          icon={<Upload size={20} strokeWidth={1.75} aria-hidden />}
          title="Import from Goodreads or StoryGraph"
          description="Bring your shelves, ratings and dates in about a minute."
          onClick={() => router.push("/import")}
        />
        <GoalOption />
      </div>

      <Button type="button" onClick={() => router.push(profileHref)} variant="outline" className="sm:self-start">
        Go to my profile
      </Button>
    </div>
  )

  const profileHead = { title: "Set up your profile", lede: "This is how other readers see you. You can change it any time." }
  // Back to the invite after this one screen, so there are no steps to count.
  if (nextPath) return <AuthFrame {...profileHead} wide>{profileStep}</AuthFrame>

  if (step === 1) return <StepsFrame steps={STEPS} step={1} {...profileHead}>{profileStep}</StepsFrame>
  if (step === 2) {
    return (
      <StepsFrame steps={STEPS} step={2} title="What do you like to read?" lede="We'll use this to suggest books to start your shelf. Everything else starts on sensible defaults you can change in Settings.">
        <CommunityStep onDone={() => { setStep(3); window.scrollTo(0, 0) }} />
      </StepsFrame>
    )
  }
  return <StepsFrame steps={STEPS} step={3} title={`Welcome, ${shownName}`} lede="Your profile is ready. Here are a few ways to start.">{shelfStep}</StepsFrame>
}

const chevronClass = "shrink-0 text-muted-foreground transition-transform motion-reduce:transition-none group-hover:translate-x-0.5"

const ShelfOption = ({ icon, title, description, onClick }: { icon: React.ReactNode; title: string; description: string; onClick: () => void }) => (
  <button
    type="button"
    onClick={onClick}
    className="group flex w-full items-center gap-4 py-4 text-left transition-colors hover:bg-popover active:bg-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring sm:px-6"
  >
    <span className="flex w-6 shrink-0 justify-center self-start pt-0.5 text-muted-foreground">{icon}</span>
    <span className="min-w-0 flex-1">
      <span className="block font-medium">{title}</span>
      <span className="block text-sm text-muted-foreground">{description}</span>
    </span>
    <ChevronRight size={20} className={chevronClass} aria-hidden />
  </button>
)

// Sets this year's goal in place, so it doesn't need a trip to another page.
const GoalOption = () => {
  const year = new Date().getFullYear()
  const [target, setTarget] = useState<number | null>(null)
  const [custom, setCustom] = useState("")
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState<number | null>(null)
  const [rangeError, setRangeError] = useState<string | null>(null)

  const save = async (value: number) => {
    if (!Number.isInteger(value) || value < 1 || value > 999) {
      setRangeError("Pick a goal between 1 and 999 books.")
      return
    }
    setRangeError(null)
    setTarget(value)
    setSaving(true)
    try {
      // askReminders is ignored here on purpose, as in the app's sign-up: the reader has enough to take in
      // already, and reminders are offered on their third reading day or when they next set a goal (BOO-48).
      await axios.post("/api/reading-goal", { year, targetBooks: value })
      setSaved(value)
    } catch (err) {
      notify.error(apiError(err, "Couldn't save your goal. Try again."), { retry: () => save(value) })
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:gap-4 sm:px-6">
      <div className="flex min-w-0 flex-1 gap-4">
        <span className="flex w-6 shrink-0 justify-center pt-0.5 text-muted-foreground"><Target size={20} strokeWidth={1.75} aria-hidden /></span>
        <div className="min-w-0 flex-1">
          <p id="goal-label" className="font-medium">Set a {year} reading goal</p>
          <p className="text-sm text-muted-foreground" aria-live="polite">
            {saved ? <span className="inline-flex items-center gap-1 text-green-700 dark:text-green-400"><Check size={14} aria-hidden /> {saved} books this year. Change it any time.</span> : "How many books this year?"}
          </p>
        </div>
      </div>
      <div role="group" aria-labelledby="goal-label" className="flex flex-wrap items-center gap-2 pl-10 sm:max-w-[60%] sm:justify-end sm:pl-0">
        {GOAL_PRESETS.map((n) => (
          <button
            key={n}
            type="button"
            onClick={() => save(n)}
            disabled={saving}
            aria-pressed={saved === n}
            className={cn(
              "h-11 pointer-fine:h-8 rounded-full border px-4 pointer-fine:px-3 text-sm font-medium tabular-nums transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-60",
              saved === n ? "border-brand-fill bg-brand-fill text-white" : "border-input hover:border-foreground active:bg-secondary"
            )}
          >
            {saving && target === n ? <Loader2 size={14} className="animate-spin motion-reduce:animate-none" aria-label="Saving" /> : n}
          </button>
        ))}
        <form
          className="flex items-center gap-1"
          onSubmit={(e) => { e.preventDefault(); save(parseInt(custom, 10)) }}
        >
          <input
            type="number"
            inputMode="numeric"
            min={1}
            max={999}
            value={custom}
            onChange={(e) => setCustom(e.target.value)}
            placeholder="Other"
            aria-label="Other goal"
            aria-invalid={!!rangeError}
            aria-describedby={rangeError ? "goal-error" : undefined}
            className="h-11 pointer-fine:h-8 w-20 rounded-full border border-input bg-background px-3 text-base pointer-fine:text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          />
          {custom && <button type="submit" disabled={saving} className="h-11 pointer-fine:h-8 rounded-full px-3 text-sm font-medium text-brand-text hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">Set</button>}
        </form>
        {rangeError && <p id="goal-error" role="alert" className="w-full text-sm text-danger">{rangeError}</p>}
      </div>
    </div>
  )
}

export default Page
