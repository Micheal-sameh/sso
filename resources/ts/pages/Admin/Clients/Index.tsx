import { useTranslation } from 'react-i18next'
import AdminLayout from '@/shared/layouts/AdminLayout'
import { ClientFormModal, ClientList, ClientSecretModal, useClientManager, type ClientFormOptions } from '@/features/clients'
import AddButton from '@/shared/ui/AddButton'
import Pagination from '@/shared/ui/Pagination'
import StatTiles from '@/shared/ui/StatTiles'
import type { ClientMeta, PaginatedData } from '@/types'

/** The page's props: the client list and secrets to reveal, plus the client form's options. */
interface IndexProps extends ClientFormOptions {
    clients: PaginatedData<ClientMeta>
    syncClientIds: string[]
    newClientSecret: string | null
    newLogoutSecret: string | null
}

export default function Index({ clients, syncClientIds, newClientSecret, newLogoutSecret, ...formOptions }: IndexProps) {
    const { t } = useTranslation(['admin', 'common'])
    const manager = useClientManager({ syncClientIds, newClientSecret, newLogoutSecret })

    const internalCount = clients.data.filter((c) => c.is_internal).length
    const externalCount = clients.data.length - internalCount

    return (
        <AdminLayout
            title={t('clients.title')}
            action={<AddButton label={t('clients.registerNew')} onClick={manager.openCreateModal} />}
        >
            <StatTiles
                colClassName="col-md-4"
                tiles={[
                    { label: t('clients.stats.total'), value: clients.total },
                    { label: t('clients.stats.internalPage'), value: internalCount },
                    { label: t('clients.stats.externalPage'), value: externalCount },
                ]}
            />

            <ClientList clients={clients.data} onEdit={manager.openEditModal} onRevoke={manager.revoke} />

            <div className="mt-3">
                <Pagination pagination={clients} />
            </div>

            {(manager.secrets.client || manager.secrets.logout) && (
                <ClientSecretModal
                    clientSecret={manager.secrets.client}
                    logoutSecret={manager.secrets.logout}
                    onDismiss={manager.dismissSecrets}
                />
            )}

            {manager.showModal && (
                <ClientFormModal
                    form={manager.form}
                    editingClient={manager.editingClient}
                    options={formOptions}
                    onClose={manager.closeModal}
                />
            )}
        </AdminLayout>
    )
}
