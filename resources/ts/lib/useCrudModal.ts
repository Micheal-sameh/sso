import { useState } from 'react'
import type { FormEvent } from 'react'
import { router, useForm } from '@inertiajs/react'
import type { FormDataType } from '@inertiajs/core'
import { useTranslation } from 'react-i18next'
import { useConfirm } from '@/components/shared/ConfirmDialog'

interface CrudRecord {
    id: number
    name: string
}

interface CrudModalOptions<TRecord extends CrudRecord, TForm> {
    /** Collection URL, e.g. /admin/stages; records live at `${url}/${id}`. */
    url: string
    initialData: TForm
    toFormData: (record: TRecord) => TForm
    /** admin translation key for the delete confirmation; receives `name`. */
    confirmDeleteKey: string
    /** Data for the create modal; when omitted the form is reset to its defaults. */
    createData?: TForm
}

/** Create/edit modal state, submit and confirmed delete for a simple admin resource list. */
export function useCrudModal<TRecord extends CrudRecord, TForm extends FormDataType<TForm>>({
    url,
    initialData,
    toFormData,
    confirmDeleteKey,
    createData,
}: CrudModalOptions<TRecord, TForm>) {
    const { t } = useTranslation(['admin', 'common'])
    const [showModal, setShowModal] = useState(false)
    const [editing, setEditing] = useState<TRecord | null>(null)
    const form = useForm<TForm>(initialData)
    const confirm = useConfirm()

    const openCreateModal = () => {
        setEditing(null)
        if (createData) {
            form.setData(createData)
        } else {
            form.reset()
        }
        form.clearErrors()
        setShowModal(true)
    }

    const openEditModal = (record: TRecord) => {
        setEditing(record)
        form.setData(toFormData(record))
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
            form.put(`${url}/${editing.id}`, { onSuccess: closeModal })
        } else {
            form.post(url, { onSuccess: closeModal })
        }
    }

    const remove = async (record: TRecord) => {
        if (await confirm(t(confirmDeleteKey, { name: record.name }), { confirmLabel: t('common:actions.delete') })) {
            router.delete(`${url}/${record.id}`)
        }
    }

    return { form, showModal, editing, openCreateModal, openEditModal, closeModal, submit, remove }
}
