import useSWR from "swr"
import { fetcher, swrOptions } from "@/lib/fetcher"
import type { ProgressUnit } from "@/lib/progress"

// Whether to ask how long this copy is before a page is logged: it's in a reading circle, and the length on
// it is a guess (GET /api/books/<id>/length). Refreshed with the shelf after every save.
export default function useCopyLength(bookId: string | null | undefined) {
  const { data, isLoading } = useSWR<{ needed: boolean, unit: ProgressUnit, total: number }>(bookId ? `/api/books/${bookId}/length` : null, fetcher, swrOptions)
  return { needed: !!data?.needed, isLoading }
}
