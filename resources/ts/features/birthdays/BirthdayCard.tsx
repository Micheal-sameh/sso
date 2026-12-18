import { useTranslation } from 'react-i18next'
import { calculateAge, formatDateDMY } from '@/lib/date'
import { rowLinkHost } from '@/lib/rowLink'
import RecordCardRow from '@/shared/ui/RecordCardRow'
import UserCardHeader from '@/shared/ui/UserCardHeader'
import { birthdayInRange } from './BirthdayRow'
import type { BirthdayUser, BirthdayView } from './types'

interface BirthdayCardProps {
    user: BirthdayUser
    view: BirthdayView
    copied: boolean
    onWish: () => void
    onCopy: () => void
}

/** The mobile (below md) counterpart of BirthdayRow: long names and emails wrap or truncate instead of widening the page. */
export function BirthdayCard({ user, view, copied, onWish, onCopy }: BirthdayCardProps) {
    const { t } = useTranslation('admin')
    const { date, isRange, isToday } = view
    const nextBirthday = birthdayInRange(user.date_of_birth, date)

    return (
        <div className="record-card" {...rowLinkHost}>
            <UserCardHeader user={user} href={`/admin/users/${user.id}`} />
            {isToday && <div className="mb-1">🎉</div>}

            <RecordCardRow label={t('table.stage')}>
                <span className="text-end text-break ms-3">{user.stage.name}</span>
            </RecordCardRow>
            {isRange && (
                <RecordCardRow label={t('birthdays.table.birthday')}>
                    <span>{formatDateDMY(nextBirthday)}</span>
                </RecordCardRow>
            )}
            <RecordCardRow label={t('birthdays.table.dob')}>
                <span>{formatDateDMY(user.date_of_birth)}</span>
            </RecordCardRow>
            <RecordCardRow label={t('birthdays.table.age')}>
                <span>{calculateAge(user.date_of_birth, nextBirthday ?? date)}</span>
            </RecordCardRow>

            <div className="record-card-actions">
                <button
                    type="button"
                    className="btn btn-outline-primary"
                    onClick={onWish}
                    title={user.phone ? undefined : t('birthdays.noPhone')}
                >
                    <i className="bi bi-whatsapp me-1" />
                    {t('birthdays.wish')}
                </button>
                <button type="button" className="btn btn-outline-primary" onClick={onCopy}>
                    <i className={`bi ${copied ? 'bi-check2' : 'bi-clipboard'} me-1`} />
                    {copied ? t('birthdays.copied') : t('birthdays.copy')}
                </button>
            </div>
        </div>
    )
}
