import type { User } from '@/types'

export type BirthdayUser = User & { wish_message: string | null }

/** What the list is showing: the selected date (range start), and whether it is a range or today. */
export interface BirthdayView {
    date: string
    isRange: boolean
    isToday: boolean
}
