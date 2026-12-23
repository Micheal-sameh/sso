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

/** The logo picker: a row showing the current or chosen logo and what to press. */
export function LogoField({ preview, error, onChange }: LogoFieldProps) {
    const { t } = useTranslation(['admin', 'common'])

    return (
        <div className="mb-3">
            <span className="form-label d-block">{t('clients.modal.logo')}</span>
            <label htmlFor="app_logo" className="dropzone dropzone-row">
                <span className="logo-slot">
                    {preview ? <img src={preview} alt="" width={48} height={48} /> : <i className="bi bi-image" aria-hidden="true" />}
                </span>
                <span className="dropzone-title">{t('clients.modal.chooseLogo')}</span>
                <input id="app_logo" type="file" accept="image/*" className="visually-hidden" onChange={onChange} />
            </label>
            <FieldError error={error} />
        </div>
    )
}

interface SwitchFieldProps {
    form: ClientFormState
    field: SwitchFieldName
    label: string
}

/** A row with a title and help on one side and a switch bound to one of the form's boolean fields on the other. */
export function SwitchField({ form, field, label, help }: SwitchFieldProps & { help?: string }) {
    return (
        <div className="switch-row">
            <div className="min-w-0">
                <label className="switch-row-title" htmlFor={field}>{label}</label>
                {help && <div className="switch-row-help">{help}</div>}
            </div>
            <div className="form-check form-switch m-0">
                <input
                    id={field}
                    type="checkbox"
                    className="form-check-input"
                    checked={form.data[field]}
                    onChange={(e) => form.setData(field, e.target.checked)}
                />
            </div>
        </div>
    )
}

/** The internal-app switch, and the user-sync switch for those allowed to manage it. */
export function ClientSwitches({ form, canManageUserSync }: { form: ClientFormState; canManageUserSync: boolean }) {
    const { t } = useTranslation(['admin', 'common'])

    return (
        <div className="switch-list mb-3">
            <SwitchField form={form} field="is_internal" label={t('clients.modal.internalApp')} />
            {canManageUserSync && (
                <SwitchField form={form} field="allow_user_sync" label={t('clients.modal.allowUserSync')} help={t('clients.modal.allowUserSyncHelp')} />
            )}
        </div>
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
        <details className="disclosure mb-3">
            <summary>
                <span>{t('clients.modal.claimsSummary', { count: selected.length, total: options.length })}</span>
                <i className="bi bi-chevron-down" aria-hidden="true" />
            </summary>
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
            <div className="permission-list pick-grid">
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
        </details>
    )
}

type AppType = 'web' | 'native' | 'legacy'

const APP_TYPES: { value: AppType; icon: string }[] = [
    { value: 'web', icon: 'bi-hdd-network' },
    { value: 'native', icon: 'bi-phone' },
    { value: 'legacy', icon: 'bi-clock-history' },
]

/** What kind of app this is, which decides its grant type and whether it gets a client secret. */
function appTypeOf(form: ClientFormState): AppType {
    if (form.data.grant_type === 'implicit') return 'legacy'

    return form.data.is_public_client ? 'native' : 'web'
}

/** App type as three cards; only offered when registering a new client. */
export function GrantTypeFields({ form }: { form: ClientFormState }) {
    const { t } = useTranslation(['admin', 'common'])
    const current = appTypeOf(form)

    const choose = (type: AppType) =>
        form.setData((data) => ({
            ...data,
            grant_type: type === 'legacy' ? 'implicit' : 'authorization_code',
            is_public_client: type === 'native',
        }))

    return (
        <fieldset className="mb-3">
            <legend className="form-label">{t('clients.modal.appType')}</legend>
            <div className="choice-grid">
                {APP_TYPES.map(({ value, icon }) => (
                    <label key={value} className="choice-card">
                        <input type="radio" name="app_type" className="visually-hidden" checked={current === value} onChange={() => choose(value)} />
                        <span className="icon-tile icon-tile-sm" aria-hidden="true">
                            <i className={`bi ${icon}`} />
                        </span>
                        <span className="choice-card-title">{t(`clients.modal.type.${value}.title`)}</span>
                        <span className="choice-card-desc">{t(`clients.modal.type.${value}.description`)}</span>
                    </label>
                ))}
            </div>
            <div className="form-text">{t('clients.modal.typeLocked')}</div>
        </fieldset>
    )
}

/** The "who can authenticate" choice, as a segmented control. */
export function AccessModeSelect({ form }: { form: ClientFormState }) {
    const { t } = useTranslation(['admin', 'common'])
    const modes: { value: ClientForm['access_mode']; label: string; icon: string }[] = [
        { value: 'all', label: t('targeting.all'), icon: 'bi-people' },
        { value: 'selected', label: t('targeting.selected'), icon: 'bi-person-check' },
        { value: 'all_except_users', label: t('targeting.allExceptUsers'), icon: 'bi-person-dash' },
    ]

    return (
        <fieldset className="mb-3">
            <legend className="form-label">{t('clients.modal.whoCanAuthenticate')}</legend>
            <div className="segmented">
                {modes.map((mode) => (
                    <label key={mode.value} className="segmented-option">
                        <input
                            type="radio"
                            name="access_mode"
                            className="visually-hidden"
                            checked={form.data.access_mode === mode.value}
                            onChange={() => form.setData((data) => ({ ...data, access_mode: mode.value }))}
                        />
                        <i className={`bi ${mode.icon}`} aria-hidden="true" />
                        <span>{mode.label}</span>
                    </label>
                ))}
            </div>
            <FieldError error={form.errors.access_mode} />
            {form.data.access_mode === 'selected' && <div className="form-text">{t('clients.modal.selectedHelp')}</div>}
        </fieldset>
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
    const [groupSearch, setGroupSearch] = useState('')
    const [serviceSearch, setServiceSearch] = useState('')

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

    const named = (list: { id: number; name: string; abbreviation: string | null; description: string | null }[], term: string) => {
        const needle = term.trim().toLowerCase()
        const matches = list.filter((item) => [item.name, item.abbreviation, item.description].some((field) => (field ?? '').toLowerCase().includes(needle)))

        return matches.map((item) => ({
            id: item.id,
            label: (
                <>
                    {item.name}
                    {item.abbreviation && <span className="role-chip ms-1">{item.abbreviation}</span>}
                </>
            ),
        }))
    }
    // A short list reads fine as a grid; a long one needs a search box and its own scroll.
    const SEARCH_FROM = 8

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
        items: named(groups, groupSearch),
        search: groups.length > SEARCH_FROM ? { value: groupSearch, onChange: setGroupSearch, placeholder: t('search.groups') } : undefined,
        emptyMessage: groups.length === 0 ? t('search.noGroupsCreateFirst') : t('search.noGroupsMatch'),
    }
    const servicePicker: CheckboxPickerConfig = {
        field: 'service_ids',
        label: t('clients.modal.allowedServices'),
        idPrefix: 'service',
        items: named(services, serviceSearch),
        search: services.length > SEARCH_FROM ? { value: serviceSearch, onChange: setServiceSearch, placeholder: t('search.services') } : undefined,
        emptyMessage: services.length === 0 ? t('search.noServicesCreateFirst') : t('search.noServicesMatch'),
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
    const { t } = useTranslation(['admin', 'common'])
    const { field, label, idPrefix, items, search, emptyMessage } = config
    const selected = form.data[field]

    /** Adds the id to the list, or removes it if already there. */
    const onToggle = (id: number) => {
        form.setData(field, selected.includes(id) ? selected.filter((x) => x !== id) : [...selected, id])
    }

    return (
        <div className="mb-3">
            <div className="d-flex justify-content-between align-items-baseline">
                <span className="form-label">{label}</span>
                {selected.length > 0 && <span className="role-chip">{t('clients.modal.selectedCount', { count: selected.length })}</span>}
            </div>
            {search && (
                <input
                    type="text"
                    className="form-control mb-2"
                    placeholder={search.placeholder}
                    value={search.value}
                    onChange={(e) => search.onChange(e.target.value)}
                />
            )}
            <div className={search ? 'permission-list scroll-picker' : 'permission-list pick-grid'}>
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
