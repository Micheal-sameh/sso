import { useState } from 'react'
import { router, useForm } from '@inertiajs/react'
import { useTranslation } from 'react-i18next'
import AdminLayout from '@/components/layouts/AdminLayout'
import ClientFormModal, { clientFormFrom, emptyClientForm } from '@/components/admin/ClientFormModal'
import type { ClientForm } from '@/components/admin/ClientFormModal'
import ClientList from '@/components/admin/ClientList'
import ClientSecretModal from '@/components/admin/ClientSecretModal'
import AddButton from '@/components/shared/AddButton'
import { useConfirm } from '@/components/shared/ConfirmDialog'
import Pagination from '@/components/shared/Pagination'
import StatTiles from '@/components/shared/StatTiles'
import type { ClientMeta, Group, LiteUser, PaginatedData, Stage } from '@/types'

interface IndexProps {
    clients: PaginatedData<ClientMeta>
    stages: Stage[]
    users: LiteUser[]
    groups: Group[]
    syncClientIds: string[]
    canManageUserSync: boolean
    newClientSecret: string | null
    newLogoutSecret: string | null
}

export default function Index({ clients, stages, users, groups, syncClientIds, canManageUserSync, newClientSecret, newLogoutSecret }: IndexProps) {
    const { t } = useTranslation(['admin', 'common'])
    const [showModal, setShowModal] = useState(false)
    const [editingClient, setEditingClient] = useState<ClientMeta | null>(null)
    const [revealedSecret, setRevealedSecret] = useState(newClientSecret)
    const [revealedLogoutSecret, setRevealedLogoutSecret] = useState(newLogoutSecret)
    const confirm = useConfirm()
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

    const internalCount = clients.data.filter((c) => c.is_internal).length
    const externalCount = clients.data.length - internalCount

    return (
        <AdminLayout
            title={t('clients.title')}
            action={<AddButton label={t('clients.registerNew')} onClick={openCreateModal} />}
        >
            <StatTiles
                colClassName="col-md-4"
                tiles={[
                    { label: t('clients.stats.total'), value: clients.total },
                    { label: t('clients.stats.internalPage'), value: internalCount },
                    { label: t('clients.stats.externalPage'), value: externalCount },
                ]}
            />

            <ClientList clients={clients.data} onEdit={openEditModal} onRevoke={revoke} />

            <div className="mt-3">
                <Pagination pagination={clients} />
            </div>

            {(revealedSecret || revealedLogoutSecret) && (
                <ClientSecretModal
                    clientSecret={revealedSecret}
                    logoutSecret={revealedLogoutSecret}
                    onDismiss={() => {
                        setRevealedSecret(null)
                        setRevealedLogoutSecret(null)
                    }}
                />
            )}

            {showModal && (
                <ClientFormModal
                    form={form}
                    editingClient={editingClient}
                    stages={stages}
                    users={users}
                    groups={groups}
                    canManageUserSync={canManageUserSync}
                    onClose={closeModal}
                />
            )}
        </AdminLayout>
    )
}
