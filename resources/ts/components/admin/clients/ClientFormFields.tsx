import { useState } from 'react'
import type { ChangeEvent, ReactNode } from 'react'
import type { InertiaFormProps } from '@inertiajs/react'
import { useTranslation } from 'react-i18next'
import FormField from '@/components/shared/FormField'
import type { ClientForm } from '@/components/admin/ClientFormModal'
import type { Group, LiteUser, Stage } from '@/types'

type IdListField = 'stage_ids' | 'user_ids' | 'group_ids' | 'excluded_user_ids'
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
                { value: 'stage', label: t('targeting.stage') },
                { value: 'specific', label: t('targeting.specific') },
                { value: 'group', label: t('targeting.group') },
                { value: 'all_except_users', label: t('targeting.allExceptUsers') },
            ]}
        >
            <FieldError error={form.errors.access_mode} />
        </SelectField>
    )
}

interface AccessTargetPickerProps {
    form: ClientFormState
    stages: Stage[]
    users: LiteUser[]
    groups: Group[]
}

/** The stages, users or groups to pick for the chosen access mode; nothing for "all". */
export function AccessTargetPicker({ form, stages, users, groups }: AccessTargetPickerProps) {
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

    const pickers: Partial<Record<ClientForm['access_mode'], CheckboxPickerConfig>> = {
        stage: {
            field: 'stage_ids',
            label: t('clients.modal.allowedStages'),
            idPrefix: 'stage',
            items: stages.map((stage) => ({ id: stage.id, label: stage.name })),
        },
        specific: {
            field: 'user_ids',
            label: t('clients.modal.allowedUsers'),
            idPrefix: 'user',
            items: userItems,
            search: userSearchBox,
            emptyMessage: t('search.noUsersMatch'),
        },
        group: {
            field: 'group_ids',
            label: t('clients.modal.allowedGroups'),
            idPrefix: 'group',
            items: groups.map((group) => ({ id: group.id, label: group.name })),
            emptyMessage: t('search.noGroupsCreateFirst'),
        },
        all_except_users: {
            field: 'excluded_user_ids',
            label: t('clients.modal.excludedUsers'),
            idPrefix: 'excluded-user',
            items: userItems,
            search: userSearchBox,
            emptyMessage: t('search.noUsersMatch'),
        },
    }

    const picker = pickers[form.data.access_mode]

    return picker ? <CheckboxPicker form={form} config={picker} /> : null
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
