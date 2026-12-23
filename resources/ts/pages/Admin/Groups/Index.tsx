import { useTranslation } from 'react-i18next'
import { GroupFormModal, GroupTiles, type GroupForm } from '@/features/groups'
import AdminLayout from '@/shared/layouts/AdminLayout'
import AddButton from '@/shared/ui/AddButton'
import StatTiles from '@/shared/ui/StatTiles'
import { useCrudModal } from '@/lib/useCrudModal'
import type { Group } from '@/types'

interface IndexProps {
    groups: Group[]
}

const emptyForm: GroupForm = { name: '', abbreviation: '', description: '' }

export default function Index({ groups }: IndexProps) {
    const { t } = useTranslation(['admin', 'common'])
    const crud = useCrudModal<Group, GroupForm>({
        url: '/admin/groups',
        initialData: emptyForm,
        toFormData: (group) => ({ name: group.name, abbreviation: group.abbreviation ?? '', description: group.description ?? '' }),
        confirmDeleteKey: 'groups.confirmDelete',
    })

    return (
        <AdminLayout
            title={t('groups.title')}
            action={<AddButton label={t('groups.addGroup')} onClick={crud.openCreateModal} />}
        >
            <p className="text-ava-muted mb-3">{t('groups.description')}</p>

            <StatTiles
                compact
                tiles={[
                    { label: t('groups.title'), value: groups.length },
                    { label: t('table.users'), value: groups.reduce((sum, group) => sum + (group.users_count ?? 0), 0) },
                ]}
            />

            <GroupTiles groups={groups} onEdit={crud.openEditModal} onDelete={crud.remove} />

            {crud.showModal && (
                <GroupFormModal crud={crud} />
            )}
        </AdminLayout>
    )
}
