import { useTranslation } from 'react-i18next'
import {
    BirthdayFilters,
    BirthdayTile,
    useBirthdays,
    type BirthdayUser,
    type BirthdayView,
} from '@/features/birthdays'
import AdminLayout from '@/shared/layouts/AdminLayout'
import EmptyState from '@/shared/ui/EmptyState'

interface IndexProps {
    users: BirthdayUser[]
    date: string
    to: string | null
    today: string
}

export default function Index({ users, date, to, today }: IndexProps) {
    const { t } = useTranslation('admin')
    const birthdays = useBirthdays({ to, today })
    const isRange = to !== null
    const isToday = !isRange && date === today
    const view: BirthdayView = { date, isRange, isToday }

    const description = isRange
        ? t('birthdays.rangeDescription', { from: date, to })
        : isToday
          ? t('birthdays.todayDescription')
          : t('birthdays.onDateDescription', { date })

    return (
        <AdminLayout title={t('birthdays.title')}>
            <BirthdayFilters
                dates={{ date, to, today }}
                rangeMode={birthdays.rangeMode}
                setRangeMode={birthdays.setRangeMode}
                visit={birthdays.visit}
            />

            <p className="text-ava-muted mb-3 d-flex flex-wrap align-items-center gap-2">
                {description}
                {users.length > 0 && <span className="role-chip">{t('birthdays.count', { count: users.length })}</span>}
            </p>

            {users.length === 0 ? (
                <EmptyState icon="bi-cake2" message={t('birthdays.empty')} />
            ) : (
                <div className="birthday-grid">
                    {users.map((user) => (
                        <BirthdayTile
                            key={user.id}
                            user={user}
                            view={view}
                            copied={birthdays.isCopied(user.id)}
                            onWish={() => birthdays.sendWhatsApp(user)}
                            onCopy={() => birthdays.copyMessage(user)}
                        />
                    ))}
                </div>
            )}
        </AdminLayout>
    )
}
