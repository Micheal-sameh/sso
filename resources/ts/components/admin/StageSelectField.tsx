import { useTranslation } from 'react-i18next'
import FormField from '@/components/shared/FormField'
import type { Stage } from '@/types'

interface StageSelectFieldProps {
    stages: Stage[]
    value: string
    error?: string
    onChange: (value: string) => void
}

/** The stage picker on the admin create and edit user forms. */
export default function StageSelectField({ stages, value, error, onChange }: StageSelectFieldProps) {
    const { t } = useTranslation('admin')

    return (
        <FormField label={t('users.fields.stage')} htmlFor="stage_id" error={error}>
            <select id="stage_id" className="form-select" value={value} onChange={(e) => onChange(e.target.value)}>
                {stages.map((stage) => (
                    <option key={stage.id} value={stage.id}>
                        {stage.name}
                    </option>
                ))}
            </select>
        </FormField>
    )
}
