import { Link } from '@inertiajs/react'
import { useTranslation } from 'react-i18next'
import AvatarInitials from '@/shared/ui/AvatarInitials'
import { calculateAge } from '@/lib/date'
import { rowIgnore, rowLink, rowLinkHost } from '@/lib/rowLink'
import type { BirthdayUser, BirthdayView } from './types'

/** The next occurrence of a birthday on or after the range start `from`. */
export function birthdayInRange(dob: string | null, from: string): string | null {
    if (!dob) {
        return null
    }

    const [, month, day] = dob.split('-')
    const startYear = Number(from.split('-')[0])
    const candidate = `${startYear}-${month}-${day}`

    return candidate >= from ? candidate : `${startYear + 1}-${month}-${day}`
}

interface BirthdayTileProps {
    user: BirthdayUser
    view: BirthdayView
    copied: boolean
    onWish: () => void
    onCopy: () => void
}

/** One birthday as a card: who, how old they turn, the day (in a range), and the wish / copy actions. */
export function BirthdayTile({ user, view, copied, onWish, onCopy }: BirthdayTileProps) {
    const { t, i18n } = useTranslation('admin')
    const { date, isRange, isToday } = view
    const nextBirthday = birthdayInRange(user.date_of_birth, date)
    const age = calculateAge(user.date_of_birth, nextBirthday ?? date)
    const dayLabel = nextBirthday ? new Date(`${nextBirthday}T00:00:00`).toLocaleDateString(i18n.language, { day: 'numeric', month: 'short' }) : null

    return (
        <article className={`birthday-tile cursor-pointer${isToday ? ' is-today' : ''}`} {...rowLinkHost}>
            <header className="birthday-tile-head">
                {user.avatar ? (
                    <img src={user.avatar} alt="" width={52} height={52} className="rounded-circle object-fit-cover" />
                ) : (
                    <AvatarInitials name={user.name} size={52} />
                )}
                <div className="min-w-0 flex-grow-1">
                    <Link href={`/admin/users/${user.id}`} className="birthday-tile-name text-reset text-decoration-none text-truncate d-block" {...rowLink}>
                        {user.name}
                        {isToday && <span className="ms-1" aria-hidden="true">🎉</span>}
                    </Link>
                    {user.email && <div className="text-ava-muted text-tiny text-truncate">{user.email}</div>}
                </div>
                {isRange && dayLabel && (
                    <span className="birthday-day" dir="auto">
                        <i className="bi bi-calendar-event" aria-hidden="true" />
                        {dayLabel}
                    </span>
                )}
            </header>

            <div className="d-flex flex-wrap gap-2">
                <span className="role-chip">{user.stage.name}</span>
                {age !== null && (
                    <span className="role-chip">
                        <i className="bi bi-cake2 me-1" aria-hidden="true" />
                        {t('birthdays.turns', { age })}
                    </span>
                )}
            </div>

            <footer className="birthday-tile-foot" {...rowIgnore}>
                <button type="button" className="btn btn-sm btn-wish flex-grow-1" onClick={onWish} title={user.phone ? undefined : t('birthdays.noPhone')}>
                    <i className="bi bi-whatsapp me-1" aria-hidden="true" />
                    {t('birthdays.wish')}
                </button>
                <button type="button" className="btn btn-sm btn-outline-primary" onClick={onCopy}>
                    <i className={`bi ${copied ? 'bi-check2' : 'bi-clipboard'} me-1`} aria-hidden="true" />
                    {copied ? t('birthdays.copied') : t('birthdays.copy')}
                </button>
            </footer>
        </article>
    )
}
