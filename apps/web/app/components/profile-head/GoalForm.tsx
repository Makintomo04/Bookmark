"use client"
import { FC, useState } from 'react'
import axios from 'axios'
import { Crown } from 'lucide-react'
import type { ReadingGoal } from '@prisma/client'
import { useForm, FieldValues, SubmitHandler } from 'react-hook-form'
import { cn } from '@/lib/utils'
import { notify, apiError } from '@/lib/notify'
import { entitlementsOf, isUpgradeRequired } from '@/lib/entitlements'
import { GOAL_MONTHLY_MAX, GOAL_PAGES_MAX } from '@/lib/goals'
import useUser from '@/app/hooks/useUser'
import { useRemindersPrompt } from '@/app/hooks/useEarnMoment'
import { Input as RawInput } from '../ui/input'
import UpgradePrompt from '../plus/UpgradePrompt'
import { primaryButtonClass, secondaryButtonClass } from './ProfileHeader'

const fmt = (n: number) => n.toLocaleString('en-GB')
// "" clears a Plus goal; a number sets it.
const extraValue = (raw: unknown) => (raw === "" || raw === undefined || raw === null ? null : Number(raw))
const fieldClass = "h-9"

interface GoalFormProps {
  year: number
  goal: ReadingGoal | null | undefined
  // After a save, for whoever shows the goal to fetch it again.
  onSaved: () => void
  onClose: () => void
  className?: string
}

// Setting or changing the year's goal: how many books, and on Plus a page goal and a monthly target. Opens in place of
// the goal wherever that's shown (ReadingGoalWidget, YearSoFar), and starts from what it is now.
const GoalForm: FC<GoalFormProps> = ({ year, goal, onSaved, onClose, className }) => {
  const { user } = useUser()
  const [isSaving, setIsSaving] = useState(false)
  const [refused, setRefused] = useState(false)
  const canExtra = entitlementsOf(user ?? {}).extraGoalTypes
  const { register, handleSubmit, formState: { errors } } = useForm<FieldValues>({
    defaultValues: { targetBooks: goal?.targetBooks || 12, targetPages: goal?.targetPages ?? "", targetBooksPerMonth: goal?.targetBooksPerMonth ?? "" },
  })

  const onSubmit: SubmitHandler<FieldValues> = (data) => {
    setIsSaving(true)
    // A free account only sends the book count, so a goal set while on Plus stays put.
    const extras = canExtra ? { targetPages: extraValue(data.targetPages), targetBooksPerMonth: extraValue(data.targetBooksPerMonth) } : {}
    axios.post("/api/reading-goal", { year, targetBooks: data.targetBooks, ...extras })
      .then((res) => {
        onSaved()
        onClose()
        // Setting a goal is one of the moments reminders are offered, once.
        if (res.data?.askReminders) useRemindersPrompt.getState().ask(res.data.askReminders)
      })
      .catch((err) => {
        if (isUpgradeRequired(err?.response?.data)) return setRefused(true)
        notify.error(apiError(err, "Couldn't save your goal. Try again."), { retry: () => onSubmit(data) })
      })
      .finally(() => setIsSaving(false))
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className={cn("max-w-md rounded-xl border border-neutral-200 bg-background px-4 py-3 dark:border-neutral-800", className)}>
      <label htmlFor="targetBooks" className="block text-sm font-medium">How many books do you want to read in {year}?</label>
      <div className="mt-2.5 flex flex-wrap items-start gap-2">
        <div className="w-20">
          <RawInput register={register} errors={errors} inputValidation={{ required: true, min: 1, message: "Enter a goal" }} name="targetBooks" id="targetBooks" type="number" min={1} autoComplete="off" autoFocus className={fieldClass} disabled={isSaving} />
        </div>
        <span className="self-center text-sm text-muted-foreground">books</span>
      </div>

      {canExtra ? (
        <fieldset className="mt-4 flex flex-col gap-3">
          <legend className="mb-2 flex items-center gap-1.5 text-sm font-medium">
            <Crown size={14} aria-hidden className="text-brand" /> Plus goals <span className="font-normal text-muted-foreground">· optional</span>
          </legend>
          <div className="flex flex-wrap items-center gap-2">
            <div className="w-28">
              <RawInput register={register} errors={errors} inputValidation={{ min: 1, max: GOAL_PAGES_MAX, message: `1 to ${fmt(GOAL_PAGES_MAX)}` }} name="targetPages" id="targetPages" type="number" min={1} max={GOAL_PAGES_MAX} placeholder="e.g. 10000" autoComplete="off" className={fieldClass} disabled={isSaving} />
            </div>
            <label htmlFor="targetPages" className="text-sm text-muted-foreground">pages in {year}</label>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="w-20">
              <RawInput register={register} errors={errors} inputValidation={{ min: 1, max: GOAL_MONTHLY_MAX, message: `1 to ${GOAL_MONTHLY_MAX}` }} name="targetBooksPerMonth" id="targetBooksPerMonth" type="number" min={1} max={GOAL_MONTHLY_MAX} placeholder="e.g. 3" autoComplete="off" className={fieldClass} disabled={isSaving} />
            </div>
            <label htmlFor="targetBooksPerMonth" className="text-sm text-muted-foreground">books every month</label>
          </div>
          <p className="text-xs text-muted-foreground">Leave one empty to turn it off. Without a monthly target, your pace comes from your yearly goal.</p>
        </fieldset>
      ) : (
        <UpgradePrompt feature="extraGoalTypes" variant="inline" message="Want a page goal or your own monthly target? They're part of Plus." className="mt-3 block" />
      )}
      {refused && <UpgradePrompt feature="extraGoalTypes" className="mt-3" />}

      <div className="mt-4 flex justify-end gap-2">
        <button type="button" disabled={isSaving} onClick={() => onClose()} className={secondaryButtonClass}>Cancel</button>
        <button type="submit" disabled={isSaving} className={primaryButtonClass}>Save goal</button>
      </div>
    </form>
  )
}

export default GoalForm
