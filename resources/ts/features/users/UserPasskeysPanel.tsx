import { useTranslation } from 'react-i18next'
import { useConfirmedDelete } from '@/lib/useConfirmedDelete'
import SectionHeader from '@/shared/ui/SectionHeader'
import type { PasskeySummary } from '@/types'

interface UserPasskeysPanelProps {
    userId: number
    passkeys: PasskeySummary[]
}

/** The user's passkeys, with a remove button for a lost or stolen phone. */
export default function UserPasskeysPanel({ userId, passkeys }: UserPasskeysPanelProps) {
    const { t, i18n } = useTranslation('admin')
    const remove = useConfirmedDelete<PasskeySummary>({
        url: (passkey) => `/admin/users/${userId}/passkeys/${passkey.id}`,
        message: (passkey) => t('users.passkeys.removeConfirm', { name: passkey.name }),
        confirmLabel: t('users.passkeys.remove'),
    })

    return (
        <section>
            <SectionHeader title={t('users.passkeys.title')} />
            <div className="ava-card">
                {passkeys.length === 0 ? (
                    <p className="empty-compact mb-0">
                        <i className="bi bi-fingerprint" />
                        {t('users.passkeys.none')}
                    </p>
                ) : (
                    <ul className="list-group list-group-flush">
                        {passkeys.map((passkey) => (
                            <li key={passkey.id} className="list-group-item list-row">
                                <div className="icon-tile icon-tile-sm flex-shrink-0">
                                    <i className="bi bi-fingerprint" aria-hidden="true" />
                                </div>
                                <div className="min-w-0 flex-grow-1">
                                    <div className="fw-semibold text-truncate">{passkey.name}</div>
                                    <div className="text-ava-muted text-tiny">
                                        {passkey.last_used_at
                                            ? t('users.passkeys.lastUsed', { date: new Date(passkey.last_used_at).toLocaleDateString(i18n.language) })
                                            : t('users.passkeys.neverUsed')}
                                    </div>
                                </div>
                                <button type="button" className="btn btn-sm btn-outline-danger" onClick={() => remove(passkey)}>
                                    {t('users.passkeys.remove')}
                                </button>
                            </li>
                        ))}
                    </ul>
                )}
            </div>
        </section>
    )
}
