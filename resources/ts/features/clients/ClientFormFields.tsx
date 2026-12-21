import { useState } from 'react'
import type { ChangeEvent, ReactNode } from 'react'
import type { InertiaFormProps } from '@inertiajs/react'
import { useTranslation } from 'react-i18next'
import FormField from '@/shared/ui/FormField'
import type { ClaimOption, ClientForm } from './ClientFormModal'
import type { Group, LiteUser, Service, Stage } from '@/types'

type IdListField = 'stage_ids' | 'user_ids' | 'group_ids' | 'service_ids' | 'excluded_user_ids'
type SwitchFieldName = 'is_internal' | 'allow_user_sync' | 'is_public_client'
export type ClientFormState = InertiaFormProps<ClientForm>

interface TextFieldProps {
    form: ClientFormState
    field: 'name' | 'redirect' | 'homepage_url' | 'logout_uri'
    label: string
    help?: string
}

export function TextField({ form, field, label, help }: TextFieldProps) {
    return (
        <FormField label={label} htmlFor={field} help={help} error={form.errors[field]}>
            <input id={field} className="form-control" value={form.data[field]} onChange={(e) => form.setData(field, e.target.value)} />
        </FormField>
    )
}

interface LogoFieldProps {
    preview: string | null
    error?: string
    onChange: (e: ChangeEvent<HTMLInputElement>) => void
}

/** The logo file input with a preview of the current or chosen logo. */
export function LogoField({ preview, error, onChange }: LogoFieldProps) {
    const { t } = useTranslation(['admin', 'common'])

    return (
        <div className="mb-3">
            <label className="form-label" htmlFor="app_logo">{t('clients.modal.logo')}</label>
            <div className="d-flex align-items-center gap-3">
                {preview ? (
                    <img src={preview} alt="Logo preview" width={48} height={48} className="rounded object-fit-cover" />
                ) : (
                    <div className="icon-tile text-ava-muted">
                        <i className="bi bi-image" />
                    </div>
                )}
                <input id="app_logo" type="file" accept="image/*" className="form-control" onChange={onChange} />
            </div>
            <FieldError error={error} />
        </div>
    )
}

interface SwitchFieldProps {
    form: ClientFormState
    field: SwitchFieldName
    label: string
}

/** A checkbox switch bound to one of the form's boolean fields. */
export function SwitchField({ form, field, label }: SwitchFieldProps) {
    return (
        <>
            <input
                id={field}
                type="checkbox"
                className="form-check-input"
                checked={form.data[field]}
                onChange={(e) => form.setData(field, e.target.checked)}
            />
            <label className="form-check-label" htmlFor={field}>{label}</label>
        </>
    )
}

/** The internal-app switch, and the user-sync switch for those allowed to manage it. */
export function ClientSwitches({ form, canManageUserSync }: { form: ClientFormState; canManageUserSync: boolean }) {
    const { t } = useTranslation(['admin', 'common'])

    return (
        <>
            <div className="form-check form-switch mb-3">
                <SwitchField form={form} field="is_internal" label={t('clients.modal.internalApp')} />
            </div>
            {canManageUserSync && (
                <div className="mb-3">
                    <div className="form-check form-switch">
                        <SwitchField form={form} field="allow_user_sync" label={t('clients.modal.allowUserSync')} />
                    </div>
                    <div className="form-text">{t('clients.modal.allowUserSyncHelp')}</div>
                </div>
            )}
        </>
    )
}

interface ClaimsPickerProps {
    form: ClientFormState
    options: ClaimOption[]
}

/**
 * The user fields this app is sent. The ones it must always get (the name, and
 * for an internal app the phone number and membership code) are locked on.
 */
export function ClaimsPicker({ form, options }: ClaimsPickerProps) {
    const { t } = useTranslation(['admin', 'common'])
    const isRequired = (o: ClaimOption) => (form.data.is_internal ? o.required_internal : o.required_external)
    const required = options.filter(isRequired).map((o) => o.value)
    // Until an admin changes anything the app gets just the required fields.
    const chosen = form.data.shared_claims_customized ? form.data.shared_claims : []
    const selected = [...new Set([...required, ...chosen])]

    const choose = (claims: string[]) =>
        form.setData((data) => ({ ...data, shared_claims: [...new Set([...required, ...claims])], shared_claims_customized: true }))
    const toggle = (value: string) => choose(selected.includes(value) ? selected.filter((c) => c !== value) : [...selected, value])
    const resetToDefaults = () => form.setData((data) => ({ ...data, shared_claims: [], shared_claims_customized: false }))

    return (
        <div className="mb-3">
            <p className="text-ava-muted text-tiny mb-2">{t('clients.modal.sectionDataHelp')}</p>
            <div className="d-flex flex-wrap gap-2 mb-2">
                <button type="button" className="btn btn-sm btn-outline-primary" onClick={() => choose(options.map((o) => o.value))}>
                    {t('clients.modal.claimsAll')}
                </button>
                <button type="button" className="btn btn-sm btn-outline-primary" onClick={() => choose([])}>
                    {t('clients.modal.claimsNone')}
                </button>
                <button type="button" className="btn btn-sm btn-outline-primary" onClick={resetToDefaults}>
                    {t('clients.modal.claimsDefaults')}
                </button>
            </div>
            <div className="permission-list">
                {options.map((option) => {
                    const locked = isRequired(option)

                    return (
                        <div key={option.value} className="form-check">
                            <input
                                id={`claim-${option.value}`}
                                type="checkbox"
                                className="form-check-input"
                                checked={selected.includes(option.value)}
                                disabled={locked}
                                onChange={() => toggle(option.value)}
                            />
                            <label className="form-check-label" htmlFor={`claim-${option.value}`}>
                                {t(`clients.claims.${option.value}`)}
                                {locked && <span className="text-ava-muted text-tiny ms-2">{t('clients.modal.claimRequired')}</span>}
                            </label>
                        </div>
                    )
                })}
            </div>
            <FieldError error={form.errors.shared_claims} />
        </div>
    )
}

type SelectFieldName = 'grant_type' | 'access_mode'

interface SelectFieldProps<F extends SelectFieldName> {
    form: ClientFormState
    field: F
    label: string
    options: { value: ClientForm[F]; label: string }[]
    children?: ReactNode
}

/** A labelled select bound to one of the form's choice fields; children render below it. */
function SelectField<F extends SelectFieldName>({ form, field, label, options, children }: SelectFieldProps<F>) {
    return (
        <div className="mb-3">
            <label className="form-label" htmlFor={field}>{label}</label>
            <select
                id={field}
                className="form-select"
                value={form.data[field]}
                onChange={(e) => form.setData((data) => ({ ...data, [field]: e.target.value as ClientForm[F] }))}
            >
                {options.map((option) => (
                    <option key={option.value} value={option.value}>{option.label}</option>
                ))}
            </select>
            {children}
        </div>
    )
}

/** Grant type and public-client choices; only offered when registering a new client. */
export function GrantTypeFields({ form }: { form: ClientFormState }) {
    const { t } = useTranslation(['admin', 'common'])

    return (
        <>
            <SelectField
                form={form}
                field="grant_type"
                label={t('clients.modal.grantType')}
                options={[
                    { value: 'authorization_code', label: t('clients.modal.grantTypeAuthCode') },
                    { value: 'implicit', label: t('clients.modal.grantTypeImplicit') },
                ]}
            >
                <p className="text-ava-muted text-tiny mt-1 mb-0">{t('clients.modal.grantTypeHelp')}</p>
            </SelectField>

            {form.data.grant_type === 'authorization_code' && (
                <div className="form-check form-switch mb-3">
                    <SwitchField form={form} field="is_public_client" label={t('clients.modal.publicClient')} />
                    <p className="text-ava-muted text-tiny mt-1 mb-0">{t('clients.modal.publicClientHelp')}</p>
                </div>
            )}
        </>
    )
}

/** The "who can authenticate" select. */
export function AccessModeSelect({ form }: { form: ClientFormState }) {
    const { t } = useTranslation(['admin', 'common'])

    return (
        <SelectField
            form={form}
            field="access_mode"
            label={t('clients.modal.whoCanAuthenticate')}
            options={[
                { value: 'all', label: t('targeting.all') },
                { value: 'selected', label: t('targeting.selected') },
                { value: 'all_except_users', label: t('targeting.allExceptUsers') },
            ]}
        >
            <FieldError error={form.errors.access_mode} />
            {form.data.access_mode === 'selected' && <div className="form-text">{t('clients.modal.selectedHelp')}</div>}
        </SelectField>
    )
}

interface AccessTargetPickerProps {
    form: ClientFormState
    stages: Stage[]
    users: LiteUser[]
    groups: Group[]
    services: Service[]
}

/** The stages, users, groups or services to pick for the chosen access mode; nothing for "all". */
export function AccessTargetPicker({ form, stages, users, groups, services }: AccessTargetPickerProps) {
    const { t } = useTranslation(['admin', 'common'])
    const [userSearch, setUserSearch] = useState('')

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

    const stagePicker: CheckboxPickerConfig = {
        field: 'stage_ids',
        label: t('clients.modal.allowedStages'),
        idPrefix: 'stage',
        items: stages.map((stage) => ({ id: stage.id, label: stage.name })),
    }
    const userPicker: CheckboxPickerConfig = {
        field: 'user_ids',
        label: t('clients.modal.allowedUsers'),
        idPrefix: 'user',
        items: userItems,
        search: userSearchBox,
        emptyMessage: t('search.noUsersMatch'),
    }
    const groupPicker: CheckboxPickerConfig = {
        field: 'group_ids',
        label: t('clients.modal.allowedGroups'),
        idPrefix: 'group',
        items: groups.map((group) => ({ id: group.id, label: group.name })),
        emptyMessage: t('search.noGroupsCreateFirst'),
    }
    const servicePicker: CheckboxPickerConfig = {
        field: 'service_ids',
        label: t('clients.modal.allowedServices'),
        idPrefix: 'service',
        items: services.map((service) => ({ id: service.id, label: service.name })),
        emptyMessage: t('search.noServicesCreateFirst'),
    }

    if (form.data.access_mode === 'all_except_users') {
        return (
            <CheckboxPicker
                form={form}
                config={{ ...userPicker, field: 'excluded_user_ids', label: t('clients.modal.excludedUsers'), idPrefix: 'excluded-user' }}
            />
        )
    }

    if (form.data.access_mode !== 'selected') return null

    return (
        <>
            <CheckboxPicker form={form} config={stagePicker} />
            <CheckboxPicker form={form} config={groupPicker} />
            <CheckboxPicker form={form} config={servicePicker} />
            <div className="mb-3">
                <label className="form-label" htmlFor="service_role">{t('clients.modal.serviceRole')}</label>
                <select
                    id="service_role"
                    className="form-select"
                    value={form.data.service_role}
                    onChange={(e) => form.setData('service_role', e.target.value as ClientForm['service_role'])}
                >
                    <option value="">{t('clients.modal.serviceRoleAny')}</option>
                    <option value="servant">{t('clients.modal.serviceRoleServant')}</option>
                    <option value="student">{t('clients.modal.serviceRoleStudent')}</option>
                </select>
                <div className="form-text">{t('clients.modal.serviceRoleHelp')}</div>
                <FieldError error={form.errors.service_role} />
            </div>
            <CheckboxPicker form={form} config={userPicker} />
        </>
    )
}

interface CheckboxPickerConfig {
    /** The form's id list the checkboxes edit; its errors show under the list. */
    field: IdListField
    label: string
    /** Prefix for each checkbox's id. */
    idPrefix: string
    items: { id: number; label: ReactNode }[]
    /** A search box above the list; the list then scrolls. */
    search?: { value: string; onChange: (value: string) => void; placeholder: string }
    /** Shown in the list when there are no items. */
    emptyMessage?: string
}

/** A labelled list of checkboxes picking ids into one of the form's id lists. */
function CheckboxPicker({ form, config }: { form: ClientFormState; config: CheckboxPickerConfig }) {
    const { field, label, idPrefix, items, search, emptyMessage } = config
    const selected = form.data[field]

    /** Adds the id to the list, or removes it if already there. */
    const onToggle = (id: number) => {
        form.setData(field, selected.includes(id) ? selected.filter((x) => x !== id) : [...selected, id])
    }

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
            <FieldError error={form.errors[field]} />
        </div>
    )
}

function FieldError({ error }: { error?: string }) {
    return error ? <div className="text-danger small mt-1">{error}</div> : null
}
