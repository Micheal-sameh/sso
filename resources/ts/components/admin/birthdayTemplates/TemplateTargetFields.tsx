import type { InertiaFormProps } from '@inertiajs/react'
import { useTranslation } from 'react-i18next'
import FormField from '@/components/shared/FormField'
import type { TemplateForm, TemplateTargets } from './types'

interface TemplateTargetFieldsProps {
    form: InertiaFormProps<TemplateForm>
    targets: TemplateTargets
}

/** Stage, group and gender selects that narrow who a template applies to. */
export default function TemplateTargetFields({ form, targets }: TemplateTargetFieldsProps) {
    const { t } = useTranslation(['admin', 'common'])
    const { stages, groups } = targets

    return (
        <div className="row g-3 mb-3">
            <FormField
                className="col-12 col-md-4"
                label={t('birthdayTemplates.modal.stage')}
                htmlFor="tpl-stage"
                error={form.errors.stage_id}
            >
                <select
                    id="tpl-stage"
                    className="form-select"
                    value={form.data.stage_id}
                    onChange={(e) => form.setData('stage_id', e.target.value)}
                >
                    <option value="">{t('birthdayTemplates.modal.anyStage')}</option>
                    {stages.map((stage) => (
                        <option key={stage.id} value={stage.id}>{stage.name}</option>
                    ))}
                </select>
            </FormField>
            <FormField
                className="col-12 col-md-4"
                label={t('birthdayTemplates.modal.group')}
                htmlFor="tpl-group"
                error={form.errors.group_id}
            >
                <select
                    id="tpl-group"
                    className="form-select"
                    value={form.data.group_id}
                    onChange={(e) => form.setData('group_id', e.target.value)}
                >
                    <option value="">{t('birthdayTemplates.modal.anyGroup')}</option>
                    {groups.map((group) => (
                        <option key={group.id} value={group.id}>{group.name}</option>
                    ))}
                </select>
            </FormField>
            <FormField
                className="col-12 col-md-4"
                label={t('birthdayTemplates.modal.gender')}
                htmlFor="tpl-gender"
                error={form.errors.gender}
            >
                <select
                    id="tpl-gender"
                    className="form-select"
                    value={form.data.gender}
                    onChange={(e) => form.setData('gender', e.target.value)}
                >
                    <option value="">{t('birthdayTemplates.modal.anyGender')}</option>
                    <option value="male">{t('users.gender.male')}</option>
                    <option value="female">{t('users.gender.female')}</option>
                </select>
            </FormField>
        </div>
    )
}
