import { useTranslation } from 'react-i18next'
import ActionMenu from '@/components/shared/ActionMenu'
import EmptyState from '@/components/shared/EmptyState'
import RecordCardRow from '@/components/shared/RecordCardRow'
import type { BirthdayTemplate } from './types'

interface TemplateListProps {
    templates: BirthdayTemplate[]
    onEdit: (template: BirthdayTemplate) => void
    onDelete: (template: BirthdayTemplate) => void
}

function TargetChips({ template }: { template: BirthdayTemplate }) {
    const { t } = useTranslation(['admin', 'common'])
    const list = [
        ...(template.stage ? [template.stage.name] : []),
        ...(template.group ? [template.group.name] : []),
        ...(template.gender ? [t(`users.gender.${template.gender}`)] : []),
    ]

    return list.length === 0 ? (
        <span className="text-ava-muted">{t('birthdayTemplates.everyone')}</span>
    ) : (
        <div className="d-flex flex-wrap gap-1">
            {list.map((label) => (
                <span key={label} className="code-chip">
                    {label}
                </span>
            ))}
        </div>
    )
}

function TemplateStatusBadge({ template }: { template: BirthdayTemplate }) {
    const { t } = useTranslation(['admin', 'common'])

    return (
        <span className={`badge ${template.is_active ? 'text-bg-success' : 'text-bg-secondary'}`}>
            {template.is_active ? t('birthdayTemplates.active') : t('birthdayTemplates.inactive')}
        </span>
    )
}

export function TemplateTable({ templates, onEdit, onDelete }: TemplateListProps) {
    const { t } = useTranslation(['admin', 'common'])

    return (
        <div className="ava-card d-none d-md-block">
            <div className="table-responsive">
                <table className="table mb-0">
                    <thead>
                        <tr>
                            <th>{t('birthdayTemplates.table.name')}</th>
                            <th>{t('birthdayTemplates.table.targets')}</th>
                            <th>{t('birthdayTemplates.table.priority')}</th>
                            <th>{t('birthdayTemplates.table.status')}</th>
                            <th />
                        </tr>
                    </thead>
                    <tbody>
                        {templates.map((template) => (
                            <tr key={template.id}>
                                <td>
                                    <div className="fw-semibold">{template.name}</div>
                                    <div className="text-ava-muted small text-truncate" style={{ maxWidth: 360 }}>
                                        {template.message}
                                    </div>
                                </td>
                                <td>
                                    <TargetChips template={template} />
                                </td>
                                <td className="text-ava-muted">{template.priority}</td>
                                <td>
                                    <TemplateStatusBadge template={template} />
                                </td>
                                <td className="text-end">
                                    <ActionMenu
                                        items={[
                                            { label: t('common:actions.edit'), icon: 'bi-pencil', onClick: () => onEdit(template) },
                                            { label: t('common:actions.delete'), icon: 'bi-trash', danger: true, onClick: () => onDelete(template) },
                                        ]}
                                    />
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
                {templates.length === 0 && <EmptyState icon="bi-chat-heart" message={t('birthdayTemplates.empty')} />}
            </div>
        </div>
    )
}

export function TemplateCards({ templates, onEdit, onDelete }: TemplateListProps) {
    const { t } = useTranslation(['admin', 'common'])

    return (
        <div className="d-md-none">
            {templates.map((template) => (
                <div key={template.id} className="record-card">
                    <div className="d-flex align-items-center justify-content-between mb-2">
                        <div className="fw-semibold">{template.name}</div>
                        <TemplateStatusBadge template={template} />
                    </div>
                    <div className="text-ava-muted small mb-2">{template.message}</div>
                    <RecordCardRow label={t('birthdayTemplates.table.targets')}>
                        <TargetChips template={template} />
                    </RecordCardRow>
                    <RecordCardRow label={t('birthdayTemplates.table.priority')}>
                        <span className="text-ava-muted">{template.priority}</span>
                    </RecordCardRow>
                    <div className="record-card-actions">
                        <button type="button" className="btn btn-sm btn-outline-primary" onClick={() => onEdit(template)}>
                            {t('common:actions.edit')}
                        </button>
                        <button type="button" className="btn btn-sm btn-outline-primary" onClick={() => onDelete(template)}>
                            {t('common:actions.delete')}
                        </button>
                    </div>
                </div>
            ))}
            {templates.length === 0 && (
                <div className="ava-card text-center text-ava-muted py-4">{t('birthdayTemplates.empty')}</div>
            )}
        </div>
    )
}
