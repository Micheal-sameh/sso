import { useTranslation } from 'react-i18next'

interface BirthdayFiltersProps {
    /** The selected date (range start), the range end if any, and today's date. */
    dates: { date: string; to: string | null; today: string }
    rangeMode: boolean
    setRangeMode: (enabled: boolean) => void
    visit: (from: string, until: string | null) => void
}

/** Date (or date range) pickers, the range switch and the back-to-today button. */
export function BirthdayFilters({ dates, rangeMode, setRangeMode, visit }: BirthdayFiltersProps) {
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
                    <div className="form-check form-switch range-switch">
                        <input
                            id="birthday-range-toggle"
                            type="checkbox"
                            className="form-check-input"
                            checked={rangeMode}
                            onChange={(e) => toggleRange(e.target.checked)}
                        />
                        <label className="form-check-label mb-0" htmlFor="birthday-range-toggle">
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
