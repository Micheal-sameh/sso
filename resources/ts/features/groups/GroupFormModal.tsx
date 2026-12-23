import { useTranslation } from 'react-i18next'
import NamedRecordFormModal from '@/shared/ui/NamedRecordFormModal'
import FormField from '@/shared/ui/FormField'
import type { CrudModal } from '@/lib/useCrudModal'
import type { Group } from '@/types'

export interface GroupForm {
    name: string
    abbreviation: string
    description: string
}

export default function GroupFormModal({ crud }: { crud: CrudModal<Group, GroupForm> }) {
    const { t } = useTranslation(['admin', 'common'])
    const { form } = crud

    return (
        <NamedRecordFormModal section="groups" createLabel={t('groups.addGroup')} crud={crud}>
            <FormField label={t('groups.modal.abbreviation')} htmlFor="abbreviation" error={form.errors.abbreviation}>
                <input
                    id="abbreviation"
                    className="form-control"
                    maxLength={20}
                    placeholder={t('groups.modal.abbreviationPlaceholder')}
                    value={form.data.abbreviation}
                    onChange={(e) => form.setData('abbreviation', e.target.value)}
                />
            </FormField>
            <FormField label={t('groups.modal.description')} htmlFor="description" error={form.errors.description}>
                <textarea
                    id="description"
                    className="form-control"
                    rows={3}
                    value={form.data.description}
                    onChange={(e) => form.setData('description', e.target.value)}
                />
            </FormField>
        </NamedRecordFormModal>
    )
}
