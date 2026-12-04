import { useTranslation } from 'react-i18next'
import { GroupFormModal, GroupCards, GroupTable, type GroupForm } from '@/features/groups'
import AdminLayout from '@/shared/layouts/AdminLayout'
import AddButton from '@/shared/ui/AddButton'
import { useCrudModal } from '@/lib/useCrudModal'
import type { Group } from '@/types'

interface IndexProps {
    groups: Group[]
}

const emptyForm: GroupForm = { name: '', description: '' }

export default function Index({ groups }: IndexProps) {
    const { t } = useTranslation(['admin', 'common'])
    const crud = useCrudModal<Group, GroupForm>({
        url: '/admin/groups',
        initialData: emptyForm,
        toFormData: (group) => ({ name: group.name, description: group.description ?? '' }),
        confirmDeleteKey: 'groups.confirmDelete',
    })

    return (
        <AdminLayout
            title={t('groups.title')}
            action={<AddButton label={t('groups.addGroup')} onClick={crud.openCreateModal} />}
        >
            <p className="text-ava-muted mb-4">{t('groups.description')}</p>

            <GroupTable groups={groups} onEdit={crud.openEditModal} onDelete={crud.remove} />
            <GroupCards groups={groups} onEdit={crud.openEditModal} onDelete={crud.remove} />

            {crud.showModal && (
                <GroupFormModal crud={crud} />
            )}
        </AdminLayout>
    )
}
