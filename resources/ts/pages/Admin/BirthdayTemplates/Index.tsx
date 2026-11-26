import { useState } from 'react'
import type { FormEvent } from 'react'
import { router, useForm } from '@inertiajs/react'
import { useTranslation } from 'react-i18next'
import AdminLayout from '@/components/layouts/AdminLayout'
import ActionMenu from '@/components/shared/ActionMenu'
import { useConfirm } from '@/components/shared/ConfirmDialog'
import EmptyState from '@/components/shared/EmptyState'

interface Option {
    id: number
    name: string
}

interface BirthdayTemplate {
    id: number
    name: string
    message: string
    stage_id: number | null
    group_id: number | null
    gender: 'male' | 'female' | null
    priority: number
    is_active: boolean
    stage: Option | null
    group: Option | null
}

interface IndexProps {
    templates: BirthdayTemplate[]
    stages: Option[]
    groups: Option[]
}

interface TemplateForm {
    name: string
    message: string
    stage_id: string
    group_id: string
    gender: string
    priority: number
    is_active: boolean
}

const emptyForm: TemplateForm = {
    name: '',
    message: '',
    stage_id: '',
    group_id: '',
    gender: '',
    priority: 0,
    is_active: true,
}

export default function Index({ templates, stages, groups }: IndexProps) {
    const { t } = useTranslation(['admin', 'common'])
    const [showModal, setShowModal] = useState(false)
    const [editing, setEditing] = useState<BirthdayTemplate | null>(null)
    const form = useForm<TemplateForm>(emptyForm)
    const confirm = useConfirm()

    const openCreateModal = () => {
        setEditing(null)
        form.setData(emptyForm)
        form.clearErrors()
        setShowModal(true)
    }

    const openEditModal = (template: BirthdayTemplate) => {
        setEditing(template)
        form.setData({
            name: template.name,
            message: template.message,
            stage_id: template.stage_id ? String(template.stage_id) : '',
            group_id: template.group_id ? String(template.group_id) : '',
            gender: template.gender ?? '',
            priority: template.priority,
            is_active: template.is_active,
        })
        form.clearErrors()
        setShowModal(true)
    }

    const closeModal = () => {
        setShowModal(false)
        setEditing(null)
    }

    const submit = (e: FormEvent) => {
        e.preventDefault()

        if (editing) {
            form.put(`/admin/birthday-templates/${editing.id}`, { onSuccess: closeModal })
        } else {
            form.post('/admin/birthday-templates', { onSuccess: closeModal })
        }
    }

    const remove = async (template: BirthdayTemplate) => {
        if (await confirm(t('birthdayTemplates.confirmDelete', { name: template.name }), { confirmLabel: t('common:actions.delete') })) {
            router.delete(`/admin/birthday-templates/${template.id}`)
        }
    }

    const targets = (template: BirthdayTemplate): string[] => [
        ...(template.stage ? [template.stage.name] : []),
        ...(template.group ? [template.group.name] : []),
        ...(template.gender ? [t(`users.gender.${template.gender}`)] : []),
    ]

    const TargetChips = ({ template }: { template: BirthdayTemplate }) => {
        const list = targets(template)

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

    const StatusBadge = ({ template }: { template: BirthdayTemplate }) => (
        <span className={`badge ${template.is_active ? 'text-bg-success' : 'text-bg-secondary'}`}>
            {template.is_active ? t('birthdayTemplates.active') : t('birthdayTemplates.inactive')}
        </span>
    )

    return (
        <AdminLayout
            title={t('birthdayTemplates.title')}
            action={
                <button type="button" className="btn btn-primary btn-sm" onClick={openCreateModal}>
                    <i className="bi bi-plus-lg" />
                    <span className="d-none d-sm-inline ms-1">{t('birthdayTemplates.add')}</span>
                </button>
            }
        >
            <p className="text-ava-muted mb-4">{t('birthdayTemplates.description')}</p>

            {/* Table view (md and up) */}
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
                                        <StatusBadge template={template} />
                                    </td>
                                    <td className="text-end">
                                        <ActionMenu
                                            items={[
                                                { label: t('common:actions.edit'), icon: 'bi-pencil', onClick: () => openEditModal(template) },
                                                { label: t('common:actions.delete'), icon: 'bi-trash', danger: true, onClick: () => remove(template) },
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

            {/* Card view (below md) */}
            <div className="d-md-none">
                {templates.map((template) => (
                    <div key={template.id} className="record-card">
                        <div className="d-flex align-items-center justify-content-between mb-2">
                            <div className="fw-semibold">{template.name}</div>
                            <StatusBadge template={template} />
                        </div>
                        <div className="text-ava-muted small mb-2">{template.message}</div>
                        <div className="record-card-row">
                            <span className="record-card-label">{t('birthdayTemplates.table.targets')}</span>
                            <TargetChips template={template} />
                        </div>
                        <div className="record-card-row">
                            <span className="record-card-label">{t('birthdayTemplates.table.priority')}</span>
                            <span className="text-ava-muted">{template.priority}</span>
                        </div>
                        <div className="record-card-actions">
                            <button type="button" className="btn btn-sm btn-outline-primary" onClick={() => openEditModal(template)}>
                                {t('common:actions.edit')}
                            </button>
                            <button type="button" className="btn btn-sm btn-outline-primary" onClick={() => remove(template)}>
                                {t('common:actions.delete')}
                            </button>
                        </div>
                    </div>
                ))}
                {templates.length === 0 && (
                    <div className="ava-card text-center text-ava-muted py-4">{t('birthdayTemplates.empty')}</div>
                )}
            </div>

            {showModal && (
                <div className="modal d-block modal-backdrop-custom" tabIndex={-1}>
                    <div className="modal-dialog modal-lg">
                        <div className="modal-content">
                            <div className="modal-header">
                                <h5 className="modal-title">
                                    {editing
                                        ? t('birthdayTemplates.modal.editTitle', { name: editing.name })
                                        : t('birthdayTemplates.modal.createTitle')}
                                </h5>
                                <button type="button" className="btn-close" onClick={closeModal} />
                            </div>
                            <form onSubmit={submit}>
                                <div className="modal-body">
                                    <div className="mb-3">
                                        <label className="form-label" htmlFor="tpl-name">{t('birthdayTemplates.modal.name')}</label>
                                        <input
                                            id="tpl-name"
                                            className="form-control"
                                            value={form.data.name}
                                            onChange={(e) => form.setData('name', e.target.value)}
                                        />
                                        {form.errors.name && <div className="text-danger small mt-1">{form.errors.name}</div>}
                                    </div>

                                    <div className="mb-3">
                                        <label className="form-label" htmlFor="tpl-message">{t('birthdayTemplates.modal.message')}</label>
                                        <textarea
                                            id="tpl-message"
                                            className="form-control"
                                            rows={4}
                                            value={form.data.message}
                                            onChange={(e) => form.setData('message', e.target.value)}
                                        />
                                        <div className="form-text">{t('birthdayTemplates.placeholders')}</div>
                                        {form.errors.message && <div className="text-danger small mt-1">{form.errors.message}</div>}
                                    </div>

                                    <div className="row g-3 mb-3">
                                        <div className="col-12 col-md-4">
                                            <label className="form-label" htmlFor="tpl-stage">{t('birthdayTemplates.modal.stage')}</label>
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
                                            {form.errors.stage_id && <div className="text-danger small mt-1">{form.errors.stage_id}</div>}
                                        </div>
                                        <div className="col-12 col-md-4">
                                            <label className="form-label" htmlFor="tpl-group">{t('birthdayTemplates.modal.group')}</label>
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
                                            {form.errors.group_id && <div className="text-danger small mt-1">{form.errors.group_id}</div>}
                                        </div>
                                        <div className="col-12 col-md-4">
                                            <label className="form-label" htmlFor="tpl-gender">{t('birthdayTemplates.modal.gender')}</label>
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
                                            {form.errors.gender && <div className="text-danger small mt-1">{form.errors.gender}</div>}
                                        </div>
                                    </div>

                                    <div className="row g-3 align-items-end">
                                        <div className="col-12 col-md-4">
                                            <label className="form-label" htmlFor="tpl-priority">{t('birthdayTemplates.modal.priority')}</label>
                                            <input
                                                id="tpl-priority"
                                                type="number"
                                                min={0}
                                                max={1000}
                                                className="form-control"
                                                value={form.data.priority}
                                                onChange={(e) => form.setData('priority', Number(e.target.value))}
                                            />
                                            <div className="form-text">{t('birthdayTemplates.modal.priorityHelp')}</div>
                                            {form.errors.priority && <div className="text-danger small mt-1">{form.errors.priority}</div>}
                                        </div>
                                        <div className="col-12 col-md-4">
                                            <div className="form-check form-switch mb-2">
                                                <input
                                                    id="tpl-active"
                                                    type="checkbox"
                                                    className="form-check-input"
                                                    checked={form.data.is_active}
                                                    onChange={(e) => form.setData('is_active', e.target.checked)}
                                                />
                                                <label className="form-check-label" htmlFor="tpl-active">
                                                    {t('birthdayTemplates.modal.isActive')}
                                                </label>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                                <div className="modal-footer">
                                    <button type="button" className="btn btn-outline-primary" onClick={closeModal}>
                                        {t('common:actions.cancel')}
                                    </button>
                                    <button type="submit" className="btn btn-primary" disabled={form.processing}>
                                        {editing ? t('actions.saveChanges') : t('birthdayTemplates.add')}
                                    </button>
                                </div>
                            </form>
                        </div>
                    </div>
                </div>
            )}
        </AdminLayout>
    )
}
