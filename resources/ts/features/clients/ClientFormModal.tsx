import type { InertiaFormProps } from '@inertiajs/react'
import { useTranslation } from 'react-i18next'
import {
    AccessModeSelect,
    AccessTargetPicker,
    ClaimsPicker,
    ClientSwitches,
    GrantTypeFields,
    LogoField,
    TextField,
} from './ClientFormFields'
import { useClientFormModal } from './useClientFormModal'
import FormModal from '@/shared/ui/FormModal'
import type { ClientMeta, Group, LiteUser, Service, Stage } from '@/types'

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
    /** 'selected' combines the stage, user, group and service lists: matching any one lets a user in. */
    access_mode: 'all' | 'selected' | 'all_except_users'
    /** The user fields the app is sent. Only used once `shared_claims_customized` is set; until then just the required ones are sent. */
    shared_claims: string[]
    shared_claims_customized: boolean
    stage_ids: number[]
    user_ids: number[]
    group_ids: number[]
    service_ids: number[]
    /** Limits 'service' access to one role; empty means either. */
    service_role: '' | 'servant' | 'student'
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
    shared_claims: [],
    shared_claims_customized: false,
    stage_ids: [],
    user_ids: [],
    group_ids: [],
    service_ids: [],
    service_role: '',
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
        // The older single-target modes are the same thing with one list filled in.
        access_mode: ['stage', 'specific', 'group', 'service'].includes(client.access_mode)
            ? 'selected'
            : (client.access_mode as ClientForm['access_mode']),
        shared_claims: client.shared_claims ?? [],
        shared_claims_customized: client.shared_claims != null,
        stage_ids: (client.stages ?? []).map((s) => s.id),
        user_ids: (client.allowed_users ?? []).map((u) => u.id),
        group_ids: (client.groups ?? []).map((g) => g.id),
        service_ids: (client.services ?? []).map((s) => s.id),
        service_role: client.service_role ?? '',
        excluded_user_ids: (client.excluded_users ?? []).map((u) => u.id),
    }
}

export interface ClaimOption {
    value: string
    required_internal: boolean
    required_external: boolean
}

/** What the form offers to pick from, and which optional fields it shows. */
export interface ClientFormOptions {
    stages: Stage[]
    users: LiteUser[]
    groups: Group[]
    services: Service[]
    /** Every user field an app can be sent, and whether an internal / an external app must always get it. */
    claimOptions: ClaimOption[]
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
            {!editingClient && <GrantTypeFields form={form} />}
            <ClientSwitches form={form} canManageUserSync={options.canManageUserSync} />

            <h6 className="modal-section-title">{t('clients.modal.sectionData')}</h6>
            <ClaimsPicker form={form} options={options.claimOptions} />

            <h6 className="modal-section-title">{t('clients.modal.sectionAccess')}</h6>
            <AccessModeSelect form={form} />
            <AccessTargetPicker form={form} stages={options.stages} users={options.users} groups={options.groups} services={options.services} />
        </FormModal>
    )
}
