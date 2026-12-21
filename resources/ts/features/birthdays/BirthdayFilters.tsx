import { useTranslation } from 'react-i18next'
import SegmentedField from '@/shared/ui/SegmentedField'

interface BirthdayFiltersProps {
    /** The selected date (range start), the range end if any, and today's date. */
    dates: { date: string; to: string | null; today: string }
    rangeMode: boolean
    setRangeMode: (enabled: boolean) => void
    visit: (from: string, until: string | null) => void
}

/** The ISO date `days` after (or before) `iso`, computed in UTC so daylight-saving shifts cannot skip a day. */
function shiftDate(iso: string, days: number): string {
    const [year, month, day] = iso.split('-').map(Number)

    return new Date(Date.UTC(year, month - 1, day + days)).toISOString().slice(0, 10)
}

/** Day navigator (previous / next, a date picker, back to today) and the single-day / range switch. */
export function BirthdayFilters({ dates, rangeMode, setRangeMode, visit }: BirthdayFiltersProps) {
    const { t, i18n } = useTranslation('admin')
    const { date, to, today } = dates

    const format = (iso: string, options: Intl.DateTimeFormatOptions) => new Date(`${iso}T00:00:00`).toLocaleDateString(i18n.language, options)
    const heading =
        rangeMode && to
            ? `${format(date, { day: 'numeric', month: 'short', year: 'numeric' })} – ${format(to, { day: 'numeric', month: 'short', year: 'numeric' })}`
            : format(date, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })

    const goToDate = (newDate: string) => {
        // Keep the end of the range only while it is still after the new start.
        visit(newDate, rangeMode && to && to > newDate ? to : null)
    }

    const chooseMode = (mode: string) => {
        const enabled = mode === 'range'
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
        <section className="birthday-nav" aria-label={t('birthdays.title')}>
            <div className="birthday-nav-main">
                {!rangeMode && (
                    <button type="button" className="action-icon-btn" aria-label={t('birthdays.previousDay')} title={t('birthdays.previousDay')} onClick={() => goToDate(shiftDate(date, -1))}>
                        <i className="bi bi-chevron-left" aria-hidden="true" />
                    </button>
                )}
                <div className="min-w-0">
                    <div className="birthday-nav-date">{heading}</div>
                    <div className="d-flex flex-wrap align-items-center gap-2 mt-1">
                        <input
                            id="birthday-date-picker"
                            type="date"
                            className="form-control form-control-sm birthday-date-input"
                            aria-label={rangeMode ? t('birthdays.from') : t('birthdays.date')}
                            value={date}
                            onChange={(e) => e.target.value && goToDate(e.target.value)}
                        />
                        {rangeMode && (
                            <>
                                <i className="bi bi-arrow-right text-ava-muted rtl-flip" aria-hidden="true" />
                                <input
                                    id="birthday-to-picker"
                                    type="date"
                                    className="form-control form-control-sm birthday-date-input"
                                    aria-label={t('birthdays.to')}
                                    value={to ?? ''}
                                    min={date}
                                    onChange={(e) => visit(date, e.target.value && e.target.value > date ? e.target.value : null)}
                                />
                            </>
                        )}
                        {(date !== today || to !== null) && (
                            <button type="button" className="btn btn-sm btn-outline-primary" onClick={goToToday}>
                                {t('birthdays.today')}
                            </button>
                        )}
                    </div>
                </div>
                {!rangeMode && (
                    <button type="button" className="action-icon-btn" aria-label={t('birthdays.nextDay')} title={t('birthdays.nextDay')} onClick={() => goToDate(shiftDate(date, 1))}>
                        <i className="bi bi-chevron-right" aria-hidden="true" />
                    </button>
                )}
            </div>

            <SegmentedField
                legend={<span className="visually-hidden">{t('birthdays.range')}</span>}
                className="mb-0"
                value={rangeMode ? 'range' : 'day'}
                onChange={chooseMode}
                options={[
                    { value: 'day', label: t('birthdays.modeDay'), icon: 'bi-calendar-day' },
                    { value: 'range', label: t('birthdays.modeRange'), icon: 'bi-calendar-range' },
                ]}
            />
        </section>
    )
}
