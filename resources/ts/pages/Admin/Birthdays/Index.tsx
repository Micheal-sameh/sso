import { Link, router } from '@inertiajs/react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import AdminLayout from '@/components/layouts/AdminLayout'
import EmptyState from '@/components/shared/EmptyState'
import UserCell from '@/components/shared/UserCell'
import { calculateAge, formatDateDMY } from '@/lib/date'
import { rowIgnore, rowLink, rowLinkHost } from '@/lib/rowLink'
import { whatsAppUrl } from '@/lib/whatsapp'
import type { User } from '@/types'

type BirthdayUser = User & { wish_message: string | null }

interface IndexProps {
    users: BirthdayUser[]
    date: string
    to: string | null
    today: string
}

/** The next occurrence of a birthday on or after the range start `from`. */
function birthdayInRange(dob: string | null, from: string): string | null {
    if (!dob) {
        return null
    }

    const [, month, day] = dob.split('-')
    const startYear = Number(from.split('-')[0])
    const candidate = `${startYear}-${month}-${day}`

    return candidate >= from ? candidate : `${startYear + 1}-${month}-${day}`
}

export default function Index({ users, date, to, today }: IndexProps) {
    const { t } = useTranslation('admin')
    const [rangeMode, setRangeMode] = useState(to !== null)
    const [copiedId, setCopiedId] = useState<number | null>(null)
    const isRange = to !== null
    const isToday = !isRange && date === today
    const view: BirthdayView = { date, isRange, isToday }

    const visit = (from: string, until: string | null) => {
        const params: Record<string, string> = {}

        if (from !== today || until) {
            params.date = from
        }

        if (until) {
            params.to = until
        }

        router.get('/admin/birthdays', params, { preserveState: true, preserveScroll: true })
    }

    const messageFor = (user: BirthdayUser) => user.wish_message ?? t('birthdays.wishWhatsAppMessage', { name: user.name })

    // Opens the user's WhatsApp chat with the message prefilled; without a saved phone,
    // WhatsApp opens with the message and lets the admin pick the contact.
    const sendWhatsApp = (user: BirthdayUser) => {
        window.open(whatsAppUrl(user.phone, messageFor(user)), '_blank', 'noopener,noreferrer')
    }

    const copyMessage = (user: BirthdayUser) => {
        const message = messageFor(user)

        navigator.clipboard
            ?.writeText(message)
            .then(() => {
                setCopiedId(user.id)
                window.setTimeout(() => setCopiedId((current) => (current === user.id ? null : current)), 2000)
            })
            .catch(() => window.prompt(t('birthdays.copyPrompt'), message))
    }

    const description = isRange
        ? t('birthdays.rangeDescription', { from: date, to })
        : isToday
          ? t('birthdays.todayDescription')
          : t('birthdays.onDateDescription', { date })

    return (
        <AdminLayout title={t('birthdays.title')}>
            <BirthdayFilters dates={{ date, to, today }} rangeMode={rangeMode} setRangeMode={setRangeMode} visit={visit} />

            <p className="text-ava-muted mb-3">{description}</p>

            <div className="ava-card">
                <div className="table-responsive">
                    <table className="table mb-0">
                        <thead>
                            <tr>
                                <th>{t('table.name')}</th>
                                <th>{t('table.stage')}</th>
                                {isRange && <th>{t('birthdays.table.birthday')}</th>}
                                <th>{t('birthdays.table.dob')}</th>
                                <th>{t('birthdays.table.age')}</th>
                                <th />
                            </tr>
                        </thead>
                        <tbody>
                            {users.map((user) => (
                                <BirthdayRow
                                    key={user.id}
                                    user={user}
                                    view={view}
                                    copied={copiedId === user.id}
                                    onWish={() => sendWhatsApp(user)}
                                    onCopy={() => copyMessage(user)}
                                />
                            ))}
                        </tbody>
                    </table>
                    {users.length === 0 && <EmptyState icon="bi-cake2" message={t('birthdays.empty')} />}
                </div>
            </div>
        </AdminLayout>
    )
}

interface BirthdayFiltersProps {
    /** The selected date (range start), the range end if any, and today's date. */
    dates: { date: string; to: string | null; today: string }
    rangeMode: boolean
    setRangeMode: (enabled: boolean) => void
    visit: (from: string, until: string | null) => void
}

/** Date (or date range) pickers, the range switch and the back-to-today button. */
function BirthdayFilters({ dates, rangeMode, setRangeMode, visit }: BirthdayFiltersProps) {
    const { t } = useTranslation('admin')
    const { date, to, today } = dates

    const goToDate = (newDate: string) => {
        // Keep the end of the range only while it is still after the new start.
        visit(newDate, rangeMode && to && to > newDate ? to : null)
    }

    const toggleRange = (enabled: boolean) => {
        setRangeMode(enabled)

        if (!enabled && to) {
            visit(date, null)
        }
    }

    const goToToday = () => {
        setRangeMode(false)
        visit(today, null)
    }

    return (
        <div className="ava-card p-3 mb-4">
            <div className="row g-3 align-items-end">
                <div className="col-12 col-sm-4">
                    <label className="form-label text-ava-muted text-tiny mb-1" htmlFor="birthday-date-picker">
                        {rangeMode ? t('birthdays.from') : t('birthdays.date')}
                    </label>
                    <input
                        id="birthday-date-picker"
                        type="date"
                        className="form-control"
                        value={date}
                        onChange={(e) => e.target.value && goToDate(e.target.value)}
                    />
                </div>
                {rangeMode && (
                    <div className="col-12 col-sm-4">
                        <label className="form-label text-ava-muted text-tiny mb-1" htmlFor="birthday-to-picker">
                            {t('birthdays.to')}
                        </label>
                        <input
                            id="birthday-to-picker"
                            type="date"
                            className="form-control"
                            value={to ?? ''}
                            min={date}
                            onChange={(e) => visit(date, e.target.value && e.target.value > date ? e.target.value : null)}
                        />
                    </div>
                )}
                <div className="col-12 col-sm-auto">
                    <div className="form-check form-switch mb-2">
                        <input
                            id="birthday-range-toggle"
                            type="checkbox"
                            className="form-check-input"
                            checked={rangeMode}
                            onChange={(e) => toggleRange(e.target.checked)}
                        />
                        <label className="form-check-label" htmlFor="birthday-range-toggle">
                            {t('birthdays.range')}
                        </label>
                    </div>
                </div>
                <div className="col-12 col-sm-auto">
                    {(date !== today || to !== null) && (
                        <button type="button" className="btn btn-outline-primary" onClick={goToToday}>
                            {t('birthdays.today')}
                        </button>
                    )}
                </div>
            </div>
        </div>
    )
}

/** What the list is showing: the selected date (range start), and whether it is a range or today. */
interface BirthdayView {
    date: string
    isRange: boolean
    isToday: boolean
}

interface BirthdayRowProps {
    user: BirthdayUser
    view: BirthdayView
    copied: boolean
    onWish: () => void
    onCopy: () => void
}

function BirthdayRow({ user, view, copied, onWish, onCopy }: BirthdayRowProps) {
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
            <td>{user.stage.name}</td>
            {isRange && <td>{formatDateDMY(nextBirthday)}</td>}
            <td className="text-ava-muted">{formatDateDMY(user.date_of_birth)}</td>
            <td className="text-ava-muted">{calculateAge(user.date_of_birth, nextBirthday ?? date)}</td>
            <td className="text-nowrap" {...rowIgnore}>
                <button
                    type="button"
                    className="btn btn-sm btn-outline-primary me-1"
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
