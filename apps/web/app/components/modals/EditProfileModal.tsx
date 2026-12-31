"use client"
import { FC, useEffect, useRef, useState } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import axios from 'axios'
import { notify } from '@/lib/notify'
import { useForm } from 'react-hook-form'
import { Camera, ImagePlus, Loader2, Trash2 } from 'lucide-react'
import Modal from './Modal'
import ModalFooter from './ModalFooter'
import { Button } from '../ui/button'
import { ClearableInput } from '@/app/components/ui/clearable-input'
import { Skeleton, SkeletonLine } from '../ui/skeleton'
import { cn } from '@/lib/utils'
import { toHex } from '@/lib/colour'
import { BIO_MAX, DEFAULT_COLOUR, DISPLAY_NAME_MAX, PROFILE_LINKS_MAX, displayNameProblem, normaliseDisplayName, normaliseProfileLink, normaliseUsername, usernameProblem } from '@/lib/profile'
import { uploadedBanner } from '@/lib/banners'
import { supporterOf } from '@/lib/supporter'
import useImageUpload from '@/app/hooks/useImageUpload'
import useUser from '@/app/hooks/useUser'
import useEditProfileModal from '@/app/hooks/useEditProfileModal'
import InitialAvatar from '../profile/InitialAvatar'
import ColourSwatches from '../profile/ColourSwatches'

type ProfileForm = {
  username: string
  displayName: string
  bio: string
  // Always PROFILE_LINKS_MAX rows; blank ones are dropped on save.
  links: string[]
  imageSrc: string
  bannerSrc: string
  color: string
}

const linkRows = (links: string[] = []) => [...links, ...Array(PROFILE_LINKS_MAX).fill("")].slice(0, PROFILE_LINKS_MAX)

const fieldClass = "w-full rounded-md border bg-background px-3 text-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:opacity-60"
const overlayButtonClass = "inline-flex items-center gap-1.5 h-8 px-3 rounded-full text-xs font-medium bg-black/60 text-white backdrop-blur-sm hover:bg-black/75 transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white disabled:opacity-60"

// The form while your account loads: the place for a banner, your photo, then the name, username and bio fields.
// A step stronger than the usual skeleton, which barely shows on a dialog's background.
const ON_DIALOG = "bg-neutral-200 dark:bg-neutral-700"
const FormSkeleton: FC = () => (
  <div className="w-full px-6 self-start flex flex-col gap-8 pb-2" aria-busy="true" aria-label="Loading your profile">
    <div>
      <Skeleton className={cn("h-[58px] rounded-xl", ON_DIALOG)} />
      <div className="mt-4 flex items-center gap-3">
        <Skeleton className={cn("size-20 shrink-0 rounded-full sm:size-24", ON_DIALOG)} />
        <SkeletonLine className="h-5" bar={cn("h-3 w-44", ON_DIALOG)} />
      </div>
    </div>
    <div className="flex flex-col gap-6">
      {["h-10", "h-10", "h-[78px]"].map((field, i) => (
        <div key={i} className="flex flex-col gap-2">
          <SkeletonLine className="h-5" bar={cn("h-3.5 w-24", ON_DIALOG)} />
          <Skeleton className={cn(field, ON_DIALOG)} />
          {/* The hint under the name takes two lines, the username's one. */}
          {i < 2 && (
            <div>
              {i === 0 && <SkeletonLine className="h-4" bar={cn("h-3 w-full", ON_DIALOG)} />}
              <SkeletonLine className="h-4" bar={cn("h-3 w-2/5", ON_DIALOG)} />
            </div>
          )}
        </div>
      ))}
    </div>
  </div>
)

const EditProfileModal: FC = () => {
  const { user, isLoading: isUserLoading, mutate } = useUser()
  const router = useRouter()
  const pathname = usePathname()
  const { isOpen, onClose } = useEditProfileModal()
  const [isSaving, setIsSaving] = useState(false)
  const avatarInput = useRef<HTMLInputElement>(null)
  const bannerInput = useRef<HTMLInputElement>(null)

  const { register, handleSubmit, setValue, watch, setError, reset, formState: { errors, isDirty } } = useForm<ProfileForm>({
    defaultValues: { username: "", displayName: "", bio: "", links: linkRows(), imageSrc: "", bannerSrc: "", color: DEFAULT_COLOUR },
  })

  const setField = (name: Exclude<keyof ProfileForm, "links">, value: string) =>
    setValue(name, value, { shouldDirty: true, shouldValidate: true })

  const avatar = useImageUpload((url) => setField("imageSrc", url))
  const banner = useImageUpload((url) => setField("bannerSrc", url))
  const isUploading = avatar.isUploading || banner.isUploading
  const isBusy = isSaving || isUploading

  // Start from the saved profile every time the modal opens, so abandoned edits don't linger.
  useEffect(() => {
    if (!isOpen || !user) return
    reset({
      username: user.username ?? "",
      displayName: user.displayName ?? "",
      bio: user.bio ?? "",
      links: linkRows(user.profileLinks),
      imageSrc: user.image ?? "",
      bannerSrc: user.banner ?? "",
      color: toHex(user.favColour ?? "") ?? DEFAULT_COLOUR,
    })
  // Keyed on the id so a background refetch mid-edit doesn't wipe what the user typed.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, user?.id, reset])

  const [username, displayName, bio, imageSrc, bannerSrc, colour] = watch(["username", "displayName", "bio", "imageSrc", "bannerSrc", "color"])
  const accent = colour || DEFAULT_COLOUR
  const avatarSrc = avatar.preview || imageSrc
  // The photo's shape, as on the profile: a rounded square for a Plus supporter, a circle for everyone else.
  const squareAvatar = !!user && supporterOf(user).supporter
  // An uploaded picture (or one mid-upload). Without one a profile has no banner (BOO-118), so there's only a place to
  // add one.
  const hasBannerPhoto = !!uploadedBanner(bannerSrc)
  const bannerShown = banner.preview || uploadedBanner(bannerSrc)

  const close = () => {
    if (isBusy) return
    onClose()
  }

  const onSubmit = async (profile: ProfileForm) => {
    setIsSaving(true)
    try {
      const { links, ...rest } = profile
      const profileLinks = links.map((l) => l.trim()).filter(Boolean).map((l) => normaliseProfileLink(l) ?? l)
      const res = await axios.post("/api/user", { ...rest, profileLinks, username: normaliseUsername(profile.username), displayName: normaliseDisplayName(profile.displayName), imageSrc: profile.imageSrc || null, bannerSrc: profile.bannerSrc || null })
      // Revalidated: the POST reply lacks the counts GET adds (books read and the like).
      if (res.data?.id) mutate(res.data)
      onClose()
      // A rename moves the profile, and the old /u/ address no longer exists.
      const before = user?.username
      const after = res.data?.username
      if (before && after && after !== before && decodeURIComponent(pathname ?? "").startsWith(`/u/${before}`)) {
        router.replace(`/u/${encodeURIComponent(after)}`)
      }
    } catch (err: any) {
      const message = err?.response?.data?.error
      if (err?.response?.status === 409) {
        setError("username", { type: "server", message: message || "That username is already taken." }, { shouldFocus: true })
      } else {
        notify.error(message || "Couldn't save your profile. Check your connection and try again.")
      }
    } finally {
      setIsSaving(false)
    }
  }

  const fileInput = (ref: typeof avatarInput, onFile: (f: File | undefined) => void, label: string) => (
    <input
      ref={ref}
      type="file"
      accept="image/*"
      aria-label={label}
      className="sr-only"
      tabIndex={-1}
      onChange={(e) => {
        onFile(e.target.files?.[0])
        e.target.value = ""
      }}
    />
  )

  const preview = (
    <div>
      <div className={cn("relative overflow-hidden rounded-xl", bannerShown ? "h-32 bg-neutral-200 dark:bg-neutral-800 sm:h-40" : "border border-dashed border-neutral-300 dark:border-neutral-700")}>
        {bannerShown && <Image src={bannerShown} alt="" fill sizes="(min-width: 768px) 800px, 100vw" unoptimized={!!banner.preview} className={cn("object-cover", banner.isUploading && "opacity-60")} />}
        {banner.isUploading && (
          <div className="absolute inset-0 grid place-items-center">
            <Loader2 className="size-6 animate-spin text-white drop-shadow" aria-hidden />
          </div>
        )}
        {!bannerShown && (
          <button type="button" onClick={() => bannerInput.current?.click()} disabled={isBusy}
            className="flex min-h-14 w-full items-center gap-3 rounded-xl px-4 py-2.5 text-left transition hover:bg-neutral-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring disabled:opacity-60 dark:hover:bg-neutral-900">
            <ImagePlus size={18} aria-hidden className="shrink-0 text-muted-foreground" />
            <span className="min-w-0"><span className="block text-sm font-medium">Upload a banner</span><span className="block text-xs text-muted-foreground">A picture behind the top of your profile. Optional.</span></span>
          </button>
        )}
        <div className={cn("absolute right-3 top-3 gap-2", bannerShown ? "flex" : "hidden")}>
          <button type="button" onClick={() => bannerInput.current?.click()} disabled={isBusy} className={overlayButtonClass}>
            <ImagePlus size={14} aria-hidden />Change banner
          </button>
          {hasBannerPhoto && !banner.isUploading && (
            <button type="button" onClick={() => setField("bannerSrc", "")} disabled={isBusy} aria-label="Remove banner" className={cn(overlayButtonClass, "px-2")}>
              <Trash2 size={14} aria-hidden />
            </button>
          )}
        </div>
        {fileInput(bannerInput, banner.upload, "Upload banner image")}
      </div>

      <div className={cn("flex gap-3", bannerShown ? "-mt-10 items-end px-4 sm:-mt-12" : "mt-4 items-center")}>
        <button
          type="button"
          onClick={() => avatarInput.current?.click()}
          disabled={isBusy}
          aria-label={imageSrc ? "Change profile picture" : "Add profile picture"}
          className={cn("group relative size-20 sm:size-24 shrink-0 overflow-hidden border-4 border-background", squareAvatar ? "rounded-[28px]" : "rounded-full", "transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2")}
          style={{ background: accent }}
        >
          {avatarSrc
            ? <Image src={avatarSrc} alt="" fill sizes="96px" unoptimized={!!avatar.preview} className="object-cover" />
            : <InitialAvatar username={username || user?.username} favColour={accent} />}
          <span className={cn(
            "absolute inset-0 grid place-items-center bg-black/45 text-white transition-opacity",
            avatar.isUploading ? "opacity-100" : "opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100"
          )}>
            {avatar.isUploading ? <Loader2 className="size-5 animate-spin" aria-hidden /> : <Camera className="size-5" aria-hidden />}
          </span>
        </button>
        {fileInput(avatarInput, avatar.upload, "Upload profile picture")}
        <div className={cn("flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground", bannerShown && "pb-1")}>
          <button type="button" onClick={() => avatarInput.current?.click()} disabled={isBusy} className="font-medium text-foreground underline-offset-4 hover:underline disabled:opacity-60">
            {imageSrc ? "Change photo" : "Add photo"}
          </button>
          {imageSrc && !avatar.isUploading && (
            <button type="button" onClick={() => setField("imageSrc", "")} disabled={isBusy} className="underline-offset-4 hover:underline hover:text-foreground disabled:opacity-60">Remove</button>
          )}
          <span>JPG, PNG or GIF, up to 4MB</span>
        </div>
      </div>

    </div>
  )

  const fields = (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <div className="flex items-baseline justify-between gap-3">
          <label htmlFor="displayName" className="text-sm font-medium">Display name <span className="font-normal text-muted-foreground">· optional</span></label>
          <span className={cn("text-xs tabular-nums", (displayName?.length ?? 0) > DISPLAY_NAME_MAX ? "text-danger" : "text-muted-foreground")} aria-live="polite">
            {displayName?.length ?? 0}/{DISPLAY_NAME_MAX}
          </span>
        </div>
        <ClearableInput
          id="displayName"
          autoComplete="name"
          disabled={isSaving}
          placeholder={user?.username ?? ""}
          aria-invalid={!!errors.displayName}
          aria-describedby="display-name-hint"
          className={cn(fieldClass, "h-10", errors.displayName ? "border-danger" : "border-input")}
          {...register("displayName", { validate: (v) => displayNameProblem(normaliseDisplayName(v)) ?? true })}
        />
        {errors.displayName
          ? <p id="display-name-hint" role="alert" className="text-sm text-danger">{errors.displayName.message}</p>
          : <p id="display-name-hint" className="text-xs text-muted-foreground">Heads your profile and your activity, with your username under it. Leave it empty to go by your username.</p>}
      </div>

      <div className="flex flex-col gap-2">
        <label htmlFor="username" className="text-sm font-medium">Username</label>
        <ClearableInput
          id="username"
          autoComplete="off"
          spellCheck={false}
          disabled={isSaving}
          aria-invalid={!!errors.username}
          aria-describedby="username-hint"
          className={cn(fieldClass, "h-10", errors.username ? "border-danger" : "border-input")}
          {...register("username", {
            validate: (v) => {
              const name = normaliseUsername(v)
              // A name from before the current rules can be kept; only a new one has to meet them.
              if (name === user?.username?.toLowerCase()) return true
              return usernameProblem(name) ?? true
            },
          })}
        />
        {errors.username
          ? <p id="username-hint" role="alert" className="text-sm text-danger">{errors.username.message}</p>
          : <p id="username-hint" className="text-xs text-muted-foreground break-all">Your profile lives at /u/{username ? normaliseUsername(username) : "…"}</p>}
      </div>

      <div className="flex flex-col gap-2">
        <div className="flex items-baseline justify-between gap-3">
          <label htmlFor="bio" className="text-sm font-medium">Bio <span className="font-normal text-muted-foreground">· optional</span></label>
          <span className={cn("text-xs tabular-nums", (bio?.length ?? 0) > BIO_MAX ? "text-danger" : "text-muted-foreground")} aria-live="polite">
            {bio?.length ?? 0}/{BIO_MAX}
          </span>
        </div>
        <textarea
          id="bio"
          rows={3}
          disabled={isSaving}
          placeholder="What do you like to read?"
          aria-invalid={!!errors.bio}
          className={cn(fieldClass, "py-2 resize-y", errors.bio ? "border-danger" : "border-input")}
          {...register("bio", { maxLength: { value: BIO_MAX, message: `Keep your bio to ${BIO_MAX} characters.` } })}
        />
        {errors.bio && <p role="alert" className="text-sm text-danger">{errors.bio.message}</p>}
      </div>

      <fieldset className="flex flex-col gap-2" disabled={isSaving}>
        <legend className="text-sm font-medium">Links <span className="font-normal text-muted-foreground">· optional</span></legend>
        <p className="text-xs text-muted-foreground">Up to {PROFILE_LINKS_MAX}, like your TikTok, Instagram or newsletter, so your profile can be your link in bio. They show to whoever can see your profile.</p>
        {linkRows().map((_, i) => (
          <div key={i} className="flex flex-col gap-1">
            <input
              type="text"
              inputMode="url"
              autoComplete="url"
              aria-label={`Link ${i + 1}`}
              placeholder={["tiktok.com/@you", "instagram.com/you", "you.substack.com", "yourwebsite.com"][i]}
              aria-invalid={!!errors.links?.[i]}
              className={cn(fieldClass, "h-10", errors.links?.[i] ? "border-danger" : "border-input")}
              {...register(`links.${i}` as const, { validate: (v) => !v.trim() || normaliseProfileLink(v) !== null || "That doesn't look like a web address." })}
            />
            {errors.links?.[i] && <p role="alert" className="text-sm text-danger">{errors.links[i]?.message}</p>}
          </div>
        ))}
      </fieldset>

      <div className="flex flex-col gap-2">
        <span id="colour-label" className="text-sm font-medium">Colour</span>
        <p className="text-xs text-muted-foreground -mt-1">Fills your photo until you add one, and colours your stats and your place in reading circles.</p>
        <div className="mt-1">
          <ColourSwatches value={accent} onChange={(c) => setField("color", c)} labelledBy="colour-label" disabled={isSaving} />
        </div>
      </div>
    </div>
  )


  const body = isUserLoading || !user ? <FormSkeleton /> : (
    <form
      id="edit-profile-form"
      onSubmit={handleSubmit(onSubmit)}
      className="w-full px-6 self-start flex flex-col gap-8 pb-2"
      noValidate
    >
      {preview}
      {fields}
      <p className="border-t pt-4 text-xs text-muted-foreground">
        Theme, privacy, Plus billing and your data are in{" "}
        <Link href="/settings" onClick={close} className="font-medium text-foreground underline-offset-4 hover:underline">Settings</Link>.
      </p>
    </form>
  )

  const saveLabel = isSaving ? "Saving…" : isUploading ? "Uploading…" : "Save changes"

  const footer = (
    <ModalFooter>
      <Button type="button" variant="ghost" onClick={close} disabled={isBusy}>Cancel</Button>
      <Button type="submit" form="edit-profile-form" disabled={!isDirty || isBusy} loading={isBusy}>
        {saveLabel}
      </Button>
    </ModalFooter>
  )

  return (
    <Modal
      title="Edit profile"
      body={body}
      footer={footer}
      onClose={close}
      isOpen={isOpen}
      disabled={isBusy}
      closeOnBackdrop={!isDirty}
      size="m"
    />
  )
}

export default EditProfileModal
