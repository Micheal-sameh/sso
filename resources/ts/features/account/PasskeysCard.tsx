import { router } from '@inertiajs/react'
import { usePasskeyRegister } from '@laravel/passkeys/react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useConfirmedDelete } from '@/lib/useConfirmedDelete'
import type { PasskeySummary } from '@/types'

/** A readable default so the list isn't full of identical "Passkey" rows. */
function defaultName(): string {
    const ua = navigator.userAgent
    if (/iPhone/.test(ua)) return 'iPhone'
    if (/iPad/.test(ua)) return 'iPad'
    if (/Android/.test(ua)) return 'Android'
    if (/Windows/.test(ua)) return 'Windows'
    if (/Macintosh/.test(ua)) return 'Mac'

    return 'My device'
}

export default function PasskeysCard({ passkeys }: { passkeys: PasskeySummary[] }) {
    const { t, i18n } = useTranslation('account')
    const [name, setName] = useState(defaultName)
    const { register, isLoading, error, isSupported } = usePasskeyRegister({
        onSuccess: () => router.reload({ only: ['passkeys'] }),
    })
    const remove = useConfirmedDelete<PasskeySummary>({
        url: (passkey) => `/user/passkeys/${passkey.id}`,
        message: (passkey) => t('passkeys.removeConfirm', { name: passkey.name }),
        confirmLabel: t('passkeys.remove'),
    })

    const formatDate = (iso: string | null) => (iso ? new Date(iso).toLocaleDateString(i18n.language) : null)

    return (
        <div className="ava-card mb-4">
            <div className="card-accent card-accent-secondary" />
            <div className="p-4">
                <h5 className="mb-2">
                    <i className="bi bi-fingerprint text-ava-secondary me-2" />
                    {t('passkeys.title')}
                </h5>
                <p className="text-ava-muted small mb-3">{t('passkeys.subtitle')}</p>

                {passkeys.length > 0 && (
                    <ul className="list-group list-group-flush mb-3">
                        {passkeys.map((passkey) => (
                            <li key={passkey.id} className="list-group-item d-flex justify-content-between align-items-center px-0 gap-2">
                                <div className="min-w-0">
                                    <div className="fw-semibold text-truncate">{passkey.name}</div>
                                    <div className="text-ava-muted text-tiny">
                                        {passkey.last_used_at
                                            ? t('passkeys.lastUsed', { date: formatDate(passkey.last_used_at) })
                                            : t('passkeys.neverUsed')}
                                    </div>
                                </div>
                                <button type="button" className="btn btn-sm btn-outline-danger" onClick={() => remove(passkey)}>
                                    {t('passkeys.remove')}
                                </button>
                            </li>
                        ))}
                    </ul>
                )}

                {isSupported ? (
                    <form
                        className="d-flex gap-2"
                        onSubmit={(e) => {
                            e.preventDefault()
                            register(name.trim())
                        }}
                    >
                        <input
                            className="form-control"
                            value={name}
                            maxLength={60}
                            aria-label={t('passkeys.nameLabel')}
                            placeholder={t('passkeys.nameLabel')}
                            onChange={(e) => setName(e.target.value)}
                        />
                        <button type="submit" className="btn btn-primary text-nowrap" disabled={isLoading || name.trim() === ''}>
                            {isLoading ? t('passkeys.adding') : t('passkeys.add')}
                        </button>
                    </form>
                ) : (
                    <p className="text-ava-muted small mb-0">{t('passkeys.unsupported')}</p>
                )}

                {error && <div className="text-danger small mt-2" role="alert">{t('passkeys.failed')}</div>}
            </div>
        </div>
    )
}
