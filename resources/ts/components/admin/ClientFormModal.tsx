import { useState } from 'react'
import type { ChangeEvent, FormEvent, ReactNode } from 'react'
import type { InertiaFormProps } from '@inertiajs/react'
import { useTranslation } from 'react-i18next'
import FormField from '@/components/shared/FormField'
import FormModal from '@/components/shared/FormModal'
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

type IdListField = 'stage_ids' | 'user_ids' | 'group_ids' | 'excluded_user_ids'
type ClientFormState = InertiaFormProps<ClientForm>

interface ClientFormModalProps {
    form: ClientFormState
    /** The client being edited, or null when registering a new one. */
    editingClient: ClientMeta | null
    stages: Stage[]
    users: LiteUser[]
    groups: Group[]
    canManageUserSync: boolean
    onClose: () => void
}

/** The register / edit client dialog. */
export default function ClientFormModal({ form, editingClient, stages, users, groups, canManageUserSync, onClose }: ClientFormModalProps) {
    const { t } = useTranslation(['admin', 'common'])
    const [logoPreview, setLogoPreview] = useState<string | null>(editingClient?.app_logo_url ?? null)

    const onLogoChange = (e: ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0] ?? null
        form.setData('app_logo', file)

        if (file) {
            const reader = new FileReader()
            reader.onload = () => setLogoPreview(reader.result as string)
            reader.readAsDataURL(file)
        }
    }

    const submit = (e: FormEvent) => {
        e.preventDefault()
        if (editingClient) {
            // PHP never parses multipart bodies on a genuine PUT request (only POST), and
            // Inertia's usual auto-fix for this only triggers when a File is actually present
            // in the payload. Since the logo is optional here, force POST + _method spoofing
            // ourselves so the request parses correctly whether or not a new logo was chosen.
            form.transform((data) => ({ ...data, _method: 'put' }))
            form.post(`/admin/clients/${editingClient.oauth_client_id}`, { forceFormData: true, onSuccess: onClose })
        } else {
            form.transform((data) => data)
            form.post('/admin/clients', { forceFormData: true, onSuccess: onClose })
        }
    }

    return (
        <FormModal
            title={editingClient ? t('clients.modal.editTitle', { name: editingClient.app_name }) : t('clients.modal.createTitle')}
            submitLabel={editingClient ? t('actions.saveChanges') : t('actions.register')}
            processing={form.processing}
            onSubmit={submit}
            onClose={onClose}
        >
            <TextField form={form} field="name" label={t('clients.modal.appName')} />
            <TextField form={form} field="redirect" label={t('clients.modal.redirectUri')} />
            <TextField form={form} field="homepage_url" label={t('clients.modal.homepageUrl')} />
            <TextField form={form} field="logout_uri" label={t('clients.modal.logoutUri')} help={t('clients.modal.logoutUriHelp')} />
            <div className="mb-3">
                <label className="form-label" htmlFor="app_logo">{t('clients.modal.logo')}</label>
                <div className="d-flex align-items-center gap-3">
                    {logoPreview ? (
                        <img src={logoPreview} alt="Logo preview" width={48} height={48} className="rounded object-fit-cover" />
                    ) : (
                        <div className="icon-tile text-ava-muted">
                            <i className="bi bi-image" />
                        </div>
                    )}
                    <input id="app_logo" type="file" accept="image/*" className="form-control" onChange={onLogoChange} />
                </div>
                <FieldError error={form.errors.app_logo} />
            </div>
            <div className="form-check form-switch mb-3">
                <input
                    id="is_internal"
                    type="checkbox"
                    className="form-check-input"
                    checked={form.data.is_internal}
                    onChange={(e) => form.setData('is_internal', e.target.checked)}
                />
                <label className="form-check-label" htmlFor="is_internal">{t('clients.modal.internalApp')}</label>
            </div>
            {canManageUserSync && (
                <div className="mb-3">
                    <div className="form-check form-switch">
                        <input
                            id="allow_user_sync"
                            type="checkbox"
                            className="form-check-input"
                            checked={form.data.allow_user_sync}
                            onChange={(e) => form.setData('allow_user_sync', e.target.checked)}
                        />
                        <label className="form-check-label" htmlFor="allow_user_sync">{t('clients.modal.allowUserSync')}</label>
                    </div>
                    <div className="form-text">{t('clients.modal.allowUserSyncHelp')}</div>
                </div>
            )}

            {!editingClient && <GrantTypeFields form={form} />}

            <div className="mb-3">
                <label className="form-label" htmlFor="access_mode">{t('clients.modal.whoCanAuthenticate')}</label>
                <select
                    id="access_mode"
                    className="form-select"
                    value={form.data.access_mode}
                    onChange={(e) => form.setData('access_mode', e.target.value as ClientForm['access_mode'])}
                >
                    <option value="all">{t('targeting.all')}</option>
                    <option value="stage">{t('targeting.stage')}</option>
                    <option value="specific">{t('targeting.specific')}</option>
                    <option value="group">{t('targeting.group')}</option>
                    <option value="all_except_users">{t('targeting.allExceptUsers')}</option>
                </select>
                <FieldError error={form.errors.access_mode} />
            </div>

            <AccessTargetPicker form={form} stages={stages} users={users} groups={groups} />
        </FormModal>
    )
}

interface TextFieldProps {
    form: ClientFormState
    field: 'name' | 'redirect' | 'homepage_url' | 'logout_uri'
    label: string
    help?: string
}

function TextField({ form, field, label, help }: TextFieldProps) {
    return (
        <FormField label={label} htmlFor={field} help={help} error={form.errors[field]}>
            <input id={field} className="form-control" value={form.data[field]} onChange={(e) => form.setData(field, e.target.value)} />
        </FormField>
    )
}

/** Grant type and public-client choices; only offered when registering a new client. */
function GrantTypeFields({ form }: { form: ClientFormState }) {
    const { t } = useTranslation(['admin', 'common'])

    return (
        <>
            <div className="mb-3">
                <label className="form-label" htmlFor="grant_type">{t('clients.modal.grantType')}</label>
                <select
                    id="grant_type"
                    className="form-select"
                    value={form.data.grant_type}
                    onChange={(e) => form.setData('grant_type', e.target.value as ClientForm['grant_type'])}
                >
                    <option value="authorization_code">{t('clients.modal.grantTypeAuthCode')}</option>
                    <option value="implicit">{t('clients.modal.grantTypeImplicit')}</option>
                </select>
                <p className="text-ava-muted text-tiny mt-1 mb-0">{t('clients.modal.grantTypeHelp')}</p>
            </div>

            {form.data.grant_type === 'authorization_code' && (
                <div className="form-check form-switch mb-3">
                    <input
                        id="is_public_client"
                        type="checkbox"
                        className="form-check-input"
                        checked={form.data.is_public_client}
                        onChange={(e) => form.setData('is_public_client', e.target.checked)}
                    />
                    <label className="form-check-label" htmlFor="is_public_client">
                        {t('clients.modal.publicClient')}
                    </label>
                    <p className="text-ava-muted text-tiny mt-1 mb-0">{t('clients.modal.publicClientHelp')}</p>
                </div>
            )}
        </>
    )
}

interface AccessTargetPickerProps {
    form: ClientFormState
    stages: Stage[]
    users: LiteUser[]
    groups: Group[]
}

/** The stages, users or groups to pick for the chosen access mode; nothing for "all". */
function AccessTargetPicker({ form, stages, users, groups }: AccessTargetPickerProps) {
    const { t } = useTranslation(['admin', 'common'])
    const [userSearch, setUserSearch] = useState('')

    /** Adds the id to one of the form's id lists, or removes it if already there. */
    const toggleId = (field: IdListField, id: number) => {
        const ids = form.data[field]
        form.setData(field, ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id])
    }

    const search = userSearch.toLowerCase()
    const userItems = users
        .filter((u) => u.name.toLowerCase().includes(search) || (u.email ?? '').toLowerCase().includes(search))
        .map((u) => ({
            id: u.id,
            label: (
                <>
                    {u.name}
                    <span className="text-ava-muted text-tiny ms-1">{u.email}</span>
                </>
            ),
        }))
    const userSearchBox = { value: userSearch, onChange: setUserSearch, placeholder: t('search.users') }

    const pickers: Partial<Record<ClientForm['access_mode'], CheckboxPickerProps>> = {
        stage: {
            label: t('clients.modal.allowedStages'),
            idPrefix: 'stage',
            items: stages.map((stage) => ({ id: stage.id, label: stage.name })),
            selected: form.data.stage_ids,
            onToggle: (id) => toggleId('stage_ids', id),
            error: form.errors.stage_ids,
        },
        specific: {
            label: t('clients.modal.allowedUsers'),
            idPrefix: 'user',
            items: userItems,
            selected: form.data.user_ids,
            onToggle: (id) => toggleId('user_ids', id),
            error: form.errors.user_ids,
            search: userSearchBox,
            emptyMessage: t('search.noUsersMatch'),
        },
        group: {
            label: t('clients.modal.allowedGroups'),
            idPrefix: 'group',
            items: groups.map((group) => ({ id: group.id, label: group.name })),
            selected: form.data.group_ids,
            onToggle: (id) => toggleId('group_ids', id),
            error: form.errors.group_ids,
            emptyMessage: t('search.noGroupsCreateFirst'),
        },
        all_except_users: {
            label: t('clients.modal.excludedUsers'),
            idPrefix: 'excluded-user',
            items: userItems,
            selected: form.data.excluded_user_ids,
            onToggle: (id) => toggleId('excluded_user_ids', id),
            error: form.errors.excluded_user_ids,
            search: userSearchBox,
            emptyMessage: t('search.noUsersMatch'),
        },
    }

    const picker = pickers[form.data.access_mode]

    return picker ? <CheckboxPicker {...picker} /> : null
}

interface CheckboxPickerProps {
    label: string
    /** Prefix for each checkbox's id. */
    idPrefix: string
    items: { id: number; label: ReactNode }[]
    selected: number[]
    onToggle: (id: number) => void
    error?: string
    /** A search box above the list; the list then scrolls. */
    search?: { value: string; onChange: (value: string) => void; placeholder: string }
    /** Shown in the list when there are no items. */
    emptyMessage?: string
}

/** A labelled list of checkboxes picking ids. */
function CheckboxPicker({ label, idPrefix, items, selected, onToggle, error, search, emptyMessage }: CheckboxPickerProps) {
    return (
        <div className="mb-3">
            <label className="form-label">{label}</label>
            {search && (
                <input
                    type="text"
                    className="form-control mb-2"
                    placeholder={search.placeholder}
                    value={search.value}
                    onChange={(e) => search.onChange(e.target.value)}
                />
            )}
            <div className={search ? 'permission-list scroll-picker' : 'permission-list'}>
                {items.map((item) => (
                    <div key={item.id} className="form-check">
                        <input
                            id={`${idPrefix}-${item.id}`}
                            type="checkbox"
                            className="form-check-input"
                            checked={selected.includes(item.id)}
                            onChange={() => onToggle(item.id)}
                        />
                        <label className="form-check-label" htmlFor={`${idPrefix}-${item.id}`}>
                            {item.label}
                        </label>
                    </div>
                ))}
                {emptyMessage && items.length === 0 && <p className="text-ava-muted text-tiny mb-0">{emptyMessage}</p>}
            </div>
            <FieldError error={error} />
        </div>
    )
}

function FieldError({ error }: { error?: string }) {
    return error ? <div className="text-danger small mt-1">{error}</div> : null
}
