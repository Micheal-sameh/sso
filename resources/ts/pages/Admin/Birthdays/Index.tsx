import { useTranslation } from 'react-i18next'
import {
    BirthdayCard,
    BirthdayFilters,
    BirthdayRow,
    useBirthdays,
    type BirthdayUser,
    type BirthdayView,
} from '@/features/birthdays'
import AdminLayout from '@/shared/layouts/AdminLayout'
import DataTable from '@/shared/ui/DataTable'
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

    const rowProps = (user: BirthdayUser) => ({
        user,
        view,
        copied: birthdays.isCopied(user.id),
        onWish: () => birthdays.sendWhatsApp(user),
        onCopy: () => birthdays.copyMessage(user),
    })
    const empty = users.length === 0 && <EmptyState icon="bi-cake2" message={t('birthdays.empty')} />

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

            {/* Table view (md and up) */}
            <DataTable
                columns={[
                    t('table.name'),
                    t('table.stage'),
                    ...(isRange ? [t('birthdays.table.birthday')] : []),
                    t('birthdays.table.dob'),
                    t('birthdays.table.age'),
                ]}
                footer={empty}
            >
                {users.map((user) => (
                    <BirthdayRow key={user.id} {...rowProps(user)} />
                ))}
            </DataTable>

            {/* Card view (below md) */}
            <div className="d-md-none">
                {users.map((user) => (
                    <BirthdayCard key={user.id} {...rowProps(user)} />
                ))}
                {empty}
            </div>
        </AdminLayout>
    )
}
