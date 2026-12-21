import { useTranslation } from 'react-i18next'
import ActionMenu from '@/shared/ui/ActionMenu'
import EmptyState from '@/shared/ui/EmptyState'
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
        <span className={`status-pill ${template.is_active ? 'status-pill-active' : 'status-pill-disabled status-pill-neutral'}`}>
            <span className="status-pill-dot" />
            {template.is_active ? t('birthdayTemplates.active') : t('birthdayTemplates.inactive')}
        </span>
    )
}

/** The message with its {placeholders} shown as little chips, so it is clear what gets filled in. */
function MessagePreview({ message }: { message: string }) {
    const parts = message.split(/(\{[a-z_]+\})/g)

    return (
        <div className="template-bubble" dir="auto">
            {parts.map((part, index) =>
                /^\{[a-z_]+\}$/.test(part) ? (
                    <span key={index} className="template-token" dir="ltr">
                        {part}
                    </span>
                ) : (
                    <span key={index}>{part}</span>
                ),
            )}
        </div>
    )
}

/** The templates as cards: name and status, the message as a chat bubble, who it applies to, and edit / delete. */
export function TemplateGrid({ templates, onEdit, onDelete }: TemplateListProps) {
    const { t } = useTranslation(['admin', 'common'])

    if (templates.length === 0) {
        return <EmptyState icon="bi-chat-heart" message={t('birthdayTemplates.empty')} />
    }

    return (
        <div className="template-grid">
            {templates.map((template) => (
                <article key={template.id} className={`template-tile${template.is_active ? '' : ' is-inactive'}`}>
                    <header className="template-tile-head">
                        <h3 className="template-tile-name text-truncate">{template.name}</h3>
                        <TemplateStatusBadge template={template} />
                    </header>

                    <MessagePreview message={template.message} />

                    <div className="template-tile-meta">
                        <span className="template-meta-label">{t('birthdayTemplates.table.targets')}</span>
                        <TargetChips template={template} />
                    </div>

                    <footer className="template-tile-foot">
                        <span className="role-chip">
                            <i className="bi bi-sort-numeric-down me-1" aria-hidden="true" />
                            {t('birthdayTemplates.table.priority')}: {template.priority}
                        </span>
                        <ActionMenu
                            items={[
                                { label: t('common:actions.edit'), icon: 'bi-pencil', onClick: () => onEdit(template) },
                                { label: t('common:actions.delete'), icon: 'bi-trash', danger: true, onClick: () => onDelete(template) },
                            ]}
                        />
                    </footer>
                </article>
            ))}
        </div>
    )
}
