import { useTranslation } from 'react-i18next'
import AvatarInitials from '@/shared/ui/AvatarInitials'
import type { Stage } from '@/types'
import type { CreateForm } from './useUserCreateForm'

/** A live card of the user being created, so the admin sees roughly what the new account will look like. */
export default function UserCreatePreview({ data, stages }: { data: CreateForm; stages: Stage[] }) {
    const { t } = useTranslation('admin')
    const stage = stages.find((s) => String(s.id) === data.stage_id)

    return (
        <aside className="ava-card create-preview" aria-label={t('users.preview.title')}>
            <p className="create-preview-label">{t('users.preview.title')}</p>
            <div className="d-flex justify-content-center mb-3">
                <AvatarInitials name={data.name.trim() || '?'} size={72} />
            </div>
            <p className="create-preview-name">{data.name.trim() || t('users.preview.noName')}</p>
            {data.email && <p className="create-preview-email" dir="ltr">{data.email}</p>}
            <div className="d-flex flex-wrap justify-content-center gap-2 mt-3">
                <span className="role-chip">{t(`roles.${data.role}`)}</span>
                {stage && <span className="role-chip">{stage.name}</span>}
                {data.membership_code && <span className="code-chip text-uppercase">{data.membership_code}</span>}
            </div>
        </aside>
    )
}
