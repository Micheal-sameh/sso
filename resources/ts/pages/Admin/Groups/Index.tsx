import { useTranslation } from 'react-i18next'
import GroupFormModal from '@/components/admin/groups/GroupFormModal'
import type { GroupForm } from '@/components/admin/groups/GroupFormModal'
import { GroupCards, GroupTable } from '@/components/admin/groups/GroupList'
import AdminLayout from '@/components/layouts/AdminLayout'
import AddButton from '@/components/shared/AddButton'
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
                <GroupFormModal form={crud.form} editing={crud.editing} onSubmit={crud.submit} onClose={crud.closeModal} />
            )}
        </AdminLayout>
    )
}
