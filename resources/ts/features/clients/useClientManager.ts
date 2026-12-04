import { useState } from 'react'
import { router, useForm } from '@inertiajs/react'
import { useTranslation } from 'react-i18next'
import { clientFormFrom, emptyClientForm, type ClientForm } from './ClientFormModal'
import { useConfirm } from '@/shared/ui/ConfirmDialog'
import type { ClientMeta } from '@/types'

interface ClientManagerOptions {
    syncClientIds: string[]
    /** Secrets the server just made, shown once. */
    newClientSecret: string | null
    newLogoutSecret: string | null
}

/** The client list page's state: the register / edit dialog, revoking, and secrets to reveal. */
export function useClientManager({ syncClientIds, newClientSecret, newLogoutSecret }: ClientManagerOptions) {
    const { t } = useTranslation(['admin', 'common'])
    const confirm = useConfirm()
    const [showModal, setShowModal] = useState(false)
    const [editingClient, setEditingClient] = useState<ClientMeta | null>(null)
    const [revealedSecret, setRevealedSecret] = useState(newClientSecret)
    const [revealedLogoutSecret, setRevealedLogoutSecret] = useState(newLogoutSecret)
    const form = useForm<ClientForm>(emptyClientForm)

    const openCreateModal = () => {
        setEditingClient(null)
        // Not form.reset(): Inertia v2 moves the form's defaults to the last
        // successfully submitted data, so reset() would prefill the last edit.
        form.setData(emptyClientForm)
        form.clearErrors()
        setRevealedLogoutSecret(null)
        setShowModal(true)
    }

    const openEditModal = (client: ClientMeta) => {
        setEditingClient(client)
        form.setData(clientFormFrom(client, syncClientIds))
        form.clearErrors()
        setShowModal(true)
    }

    const closeModal = () => {
        setShowModal(false)
        setEditingClient(null)
    }

    const revoke = async (client: ClientMeta) => {
        if (await confirm(t('clients.confirmRevoke', { name: client.app_name }), { confirmLabel: t('actions.revoke') })) {
            router.delete(`/admin/clients/${client.oauth_client_id}`)
        }
    }

    const dismissSecrets = () => {
        setRevealedSecret(null)
        setRevealedLogoutSecret(null)
    }

    return {
        form,
        showModal,
        editingClient,
        openCreateModal,
        openEditModal,
        closeModal,
        revoke,
        secrets: { client: revealedSecret, logout: revealedLogoutSecret },
        dismissSecrets,
    }
}
