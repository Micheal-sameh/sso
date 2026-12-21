import { useTranslation } from 'react-i18next'

type Status = 'active' | 'revoked' | 'enabled' | 'disabled' | 'internal' | 'external' | 'warning'

interface StatusBadgeProps {
    status: Status
    /** Grey instead of red/green, for a normal "off" state that is not a problem (e.g. no admin access). */
    neutral?: boolean
}

export default function StatusBadge({ status, neutral = false }: StatusBadgeProps) {
    const { t } = useTranslation('common')

    return (
        <span className={`status-pill status-pill-${status}${neutral ? ' status-pill-neutral' : ''}`}>
            <span className="status-pill-dot" />
            {t(`statusBadge.${status}`)}
        </span>
    )
}
