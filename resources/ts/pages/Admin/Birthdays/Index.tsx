import { useTranslation } from 'react-i18next'
import { BirthdayFilters, BirthdayRow, useBirthdays, type BirthdayUser, type BirthdayView } from '@/features/birthdays'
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
                                    copied={birthdays.isCopied(user.id)}
                                    onWish={() => birthdays.sendWhatsApp(user)}
                                    onCopy={() => birthdays.copyMessage(user)}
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
