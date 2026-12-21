import type { InertiaFormProps } from '@inertiajs/react'
import { useTranslation } from 'react-i18next'
import {
    AccessModeSelect,
    AccessTargetPicker,
    ClientSwitches,
    GrantTypeFields,
    LogoField,
    TextField,
} from './ClientFormFields'
import { useClientFormModal } from './useClientFormModal'
import FormModal from '@/shared/ui/FormModal'
import type { ClientMeta, Group, LiteUser, Stage } from '@/types'

export interface ClientForm {
    name: string
    redirect: string
    homepage_url: string
    logout_uri: string
    app_logo: File | null
    is_internal: boolean
    allow_user_sync: boolean
    is_public_client: boolean
    grant_type: 'authorization_code' | 'implicit'
    access_mode: 'all' | 'stage' | 'specific' | 'group' | 'all_except_users'
    stage_ids: number[]
    user_ids: number[]
    group_ids: number[]
    excluded_user_ids: number[]
}

export const emptyClientForm: ClientForm = {
    name: '',
    redirect: '',
    homepage_url: '',
    logout_uri: '',
    app_logo: null,
    is_internal: false,
    allow_user_sync: false,
    is_public_client: false,
    grant_type: 'authorization_code',
    access_mode: 'all',
    stage_ids: [],
    user_ids: [],
    group_ids: [],
    excluded_user_ids: [],
}

/** The form's values for an existing client, ready to edit. */
export function clientFormFrom(client: ClientMeta, syncClientIds: string[]): ClientForm {
    return {
        name: client.app_name,
        redirect: client.oauth_client.redirect_uris[0] ?? '',
        homepage_url: client.homepage_url ?? '',
        logout_uri: client.logout_uri ?? '',
        app_logo: null,
        is_internal: client.is_internal,
        allow_user_sync: syncClientIds.includes(client.oauth_client_id),
        is_public_client: false,
        grant_type: client.oauth_client.grant_types?.includes('implicit') ? 'implicit' : 'authorization_code',
        access_mode: client.access_mode,
        stage_ids: (client.stages ?? []).map((s) => s.id),
        user_ids: (client.allowed_users ?? []).map((u) => u.id),
        group_ids: (client.groups ?? []).map((g) => g.id),
        excluded_user_ids: (client.excluded_users ?? []).map((u) => u.id),
    }
}

/** What the form offers to pick from, and which optional fields it shows. */
export interface ClientFormOptions {
    stages: Stage[]
    users: LiteUser[]
    groups: Group[]
    canManageUserSync: boolean
}

interface ClientFormModalProps {
    form: InertiaFormProps<ClientForm>
    /** The client being edited, or null when registering a new one. */
    editingClient: ClientMeta | null
    options: ClientFormOptions
    onClose: () => void
}

/** The register / edit client dialog. */
export default function ClientFormModal({ form, editingClient, options, onClose }: ClientFormModalProps) {
    const { t } = useTranslation(['admin', 'common'])
    const { logoPreview, onLogoChange, submit } = useClientFormModal(form, editingClient, onClose)

    return (
        <FormModal
            title={editingClient ? t('clients.modal.editTitle', { name: editingClient.app_name }) : t('clients.modal.createTitle')}
            submit={{
                label: editingClient ? t('actions.saveChanges') : t('actions.register'),
                processing: form.processing,
                onSubmit: submit,
            }}
            onClose={onClose}
            dialogClassName="modal-lg"
        >
            <h6 className="modal-section-title">{t('clients.modal.sectionApp')}</h6>
            <div className="form-grid">
                <TextField form={form} field="name" label={t('clients.modal.appName')} />
                <TextField form={form} field="homepage_url" label={t('clients.modal.homepageUrl')} />
                <div className="form-span">
                    <TextField form={form} field="redirect" label={t('clients.modal.redirectUri')} />
                </div>
                <div className="form-span">
                    <TextField form={form} field="logout_uri" label={t('clients.modal.logoutUri')} help={t('clients.modal.logoutUriHelp')} />
                </div>
                <div className="form-span">
                    <LogoField preview={logoPreview} error={form.errors.app_logo} onChange={onLogoChange} />
                </div>
            </div>

            <h6 className="modal-section-title">{t('clients.modal.sectionBehaviour')}</h6>
            <ClientSwitches form={form} canManageUserSync={options.canManageUserSync} />
            {!editingClient && <GrantTypeFields form={form} />}

            <h6 className="modal-section-title">{t('clients.modal.sectionAccess')}</h6>
            <AccessModeSelect form={form} />
            <AccessTargetPicker form={form} stages={options.stages} users={options.users} groups={options.groups} />
        </FormModal>
    )
}
