import { router, usePage } from '@inertiajs/react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { defaultPasskeyName } from '@/lib/passkeys'
import { sendJson } from '@/lib/sendJson'
import { useConfirmedDelete } from '@/lib/useConfirmedDelete'
import { usePasskeySetup } from '@/lib/usePasskeySetup'
import type { PasskeySummary, SharedProps } from '@/types'
import PasskeyPasswordConfirm from './PasskeyPasswordConfirm'

export default function PasskeysCard({ passkeys }: { passkeys: PasskeySummary[] }) {
    const { t, i18n } = useTranslation('account')
    const { csrf_token } = usePage<SharedProps>().props
    const [name, setName] = useState(defaultPasskeyName)
    const [renaming, setRenaming] = useState<{ id: number; name: string } | null>(null)
    const setup = usePasskeySetup(() => router.reload({ only: ['passkeys'] }))
    const remove = useConfirmedDelete<PasskeySummary>({
        url: (passkey) => `/user/passkeys/${passkey.id}`,
        message: (passkey) => t('passkeys.removeConfirm', { name: passkey.name }),
        confirmLabel: t('passkeys.remove'),
    })

    const formatDate = (iso: string | null) => (iso ? new Date(iso).toLocaleDateString(i18n.language) : null)

    const saveRename = async () => {
        if (renaming === null || renaming.name.trim() === '') return
        const result = await sendJson('PATCH', `/account/passkeys/${renaming.id}`, csrf_token, { name: renaming.name.trim() })
        if (result.ok) {
            setRenaming(null)
            router.reload({ only: ['passkeys'] })
        }
    }

    return (
        <div className="ava-card">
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
                                {renaming?.id === passkey.id ? (
                                    <form
                                        className="d-flex gap-2 flex-grow-1"
                                        onSubmit={(e) => {
                                            e.preventDefault()
                                            void saveRename()
                                        }}
                                    >
                                        <input
                                            className="form-control"
                                            value={renaming.name}
                                            maxLength={60}
                                            aria-label={t('passkeys.nameLabel')}
                                            onChange={(e) => setRenaming({ id: passkey.id, name: e.target.value })}
                                        />
                                        <button type="submit" className="btn btn-sm btn-primary">{t('passkeys.save')}</button>
                                        <button type="button" className="btn btn-sm btn-outline-primary" onClick={() => setRenaming(null)}>
                                            {t('passkeyPrompt.notNow')}
                                        </button>
                                    </form>
                                ) : (
                                    <>
                                        <div className="d-flex align-items-center gap-3 min-w-0">
                                            <div className="icon-tile flex-shrink-0" aria-hidden="true">
                                                <i className="bi bi-key" />
                                            </div>
                                            <div className="min-w-0">
                                                <div className="fw-semibold text-truncate">{passkey.name}</div>
                                                <div className="text-ava-muted text-tiny">
                                                    {passkey.last_used_at
                                                        ? t('passkeys.lastUsed', { date: formatDate(passkey.last_used_at) })
                                                        : t('passkeys.neverUsed')}
                                                </div>
                                            </div>
                                        </div>
                                        <div className="d-flex gap-2">
                                            <button
                                                type="button"
                                                className="btn btn-sm btn-outline-primary"
                                                onClick={() => setRenaming({ id: passkey.id, name: passkey.name })}
                                            >
                                                {t('passkeys.rename')}
                                            </button>
                                            <button type="button" className="btn btn-sm btn-outline-danger" onClick={() => remove(passkey)}>
                                                {t('passkeys.remove')}
                                            </button>
                                        </div>
                                    </>
                                )}
                            </li>
                        ))}
                    </ul>
                )}

                {!setup.isSupported ? (
                    <p className="text-ava-muted small mb-0">{t('passkeys.unsupported')}</p>
                ) : setup.needsPassword ? (
                    <PasskeyPasswordConfirm busy={setup.busy} onConfirm={setup.confirmPassword} onCancel={setup.cancelPasswordStep} />
                ) : (
                    <form
                        className="d-flex gap-2"
                        onSubmit={(e) => {
                            e.preventDefault()
                            setup.start(name.trim())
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
                        <button type="submit" className="btn btn-primary text-nowrap" disabled={setup.busy || name.trim() === ''}>
                            {setup.busy ? t('passkeys.adding') : t('passkeys.add')}
                        </button>
                    </form>
                )}

                {setup.failure && <div className="text-danger small mt-2" role="alert">{t(`passkeys.${setup.failure}`)}</div>}
            </div>
        </div>
    )
}
