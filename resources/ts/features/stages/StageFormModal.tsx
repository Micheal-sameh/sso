import { useTranslation } from 'react-i18next'
import NamedRecordFormModal from '@/shared/ui/NamedRecordFormModal'
import FormField from '@/shared/ui/FormField'
import type { CrudModal } from '@/lib/useCrudModal'
import type { Stage } from '@/types'

export interface StageForm {
    name: string
    code: string
}

export default function StageFormModal({ crud }: { crud: CrudModal<Stage, StageForm> }) {
    const { t } = useTranslation(['admin', 'common'])
    const { form } = crud

    return (
        <NamedRecordFormModal section="stages" createLabel={t('stages.addStage')} crud={crud}>
            <FormField label={t('stages.modal.code')} htmlFor="code" error={form.errors.code}>
                <input
                    id="code"
                    className="form-control font-monospace"
                    autoComplete="off"
                    spellCheck={false}
                    placeholder={t('stages.modal.codePlaceholder')}
                    value={form.data.code}
                    onChange={(e) => form.setData('code', e.target.value)}
                />
            </FormField>
        </NamedRecordFormModal>
    )
}
