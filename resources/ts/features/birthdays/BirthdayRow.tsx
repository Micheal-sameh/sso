import { Link } from '@inertiajs/react'
import { useTranslation } from 'react-i18next'
import UserCell from '@/shared/ui/UserCell'
import { calculateAge, formatDateDMY } from '@/lib/date'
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

interface BirthdayRowProps {
    user: BirthdayUser
    view: BirthdayView
    copied: boolean
    onWish: () => void
    onCopy: () => void
}

export function BirthdayRow({ user, view, copied, onWish, onCopy }: BirthdayRowProps) {
    const { t } = useTranslation('admin')
    const { date, isRange, isToday } = view
    const nextBirthday = birthdayInRange(user.date_of_birth, date)

    return (
        <tr className="cursor-pointer" {...rowLinkHost}>
            <td>
                <Link href={`/admin/users/${user.id}`} className="text-reset text-decoration-none" {...rowLink}>
                    <UserCell user={user} />
                </Link>
                {isToday && <span className="ms-1">🎉</span>}
            </td>
            <td>
                <span className="role-chip">{user.stage.name}</span>
            </td>
            {isRange && <td>{formatDateDMY(nextBirthday)}</td>}
            <td className="text-ava-muted">{formatDateDMY(user.date_of_birth)}</td>
            <td className="text-ava-muted">{calculateAge(user.date_of_birth, nextBirthday ?? date)}</td>
            <td className="text-nowrap" {...rowIgnore}>
                <button
                    type="button"
                    className="btn btn-sm btn-wish me-1"
                    onClick={onWish}
                    title={user.phone ? undefined : t('birthdays.noPhone')}
                >
                    <i className="bi bi-whatsapp me-1" />
                    {t('birthdays.wish')}
                </button>
                <button type="button" className="btn btn-sm btn-outline-primary" onClick={onCopy}>
                    <i className={`bi ${copied ? 'bi-check2' : 'bi-clipboard'} me-1`} />
                    {copied ? t('birthdays.copied') : t('birthdays.copy')}
                </button>
            </td>
        </tr>
    )
}
