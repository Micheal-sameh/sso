import { useTranslation } from 'react-i18next'

interface UserBulkBarProps {
    count: number
    onSetActive: (active: boolean) => void
    onClear: () => void
}

export default function UserBulkBar({ count, onSetActive, onClear }: UserBulkBarProps) {
    const { t } = useTranslation('admin')

    if (count === 0) {
        return null
    }

    return (
        <div className="bulk-bar mb-3">
            <span className="fw-semibold">{t('users.bulk.selected', { count })}</span>
            <div className="d-flex flex-wrap gap-2 ms-auto">
                <button type="button" className="btn btn-sm btn-outline-primary" onClick={() => onSetActive(true)}>
                    <i className="bi bi-check-circle me-1" />
                    {t('users.bulk.activate')}
                </button>
                <button type="button" className="btn btn-sm btn-outline-primary" onClick={() => onSetActive(false)}>
                    <i className="bi bi-slash-circle me-1" />
                    {t('users.bulk.deactivate')}
                </button>
                <button type="button" className="btn btn-sm btn-link text-ava-muted" onClick={onClear}>
                    {t('users.bulk.clear')}
                </button>
            </div>
        </div>
    )
}
