import { useState } from 'react'
import type { ChangeEvent, FormEvent } from 'react'
import type { InertiaFormProps } from '@inertiajs/react'
import type { ClientForm } from '@/components/admin/ClientFormModal'
import type { ClientMeta } from '@/types'

/** The logo preview and change handler, plus submit, for the register / edit client dialog. */
export function useClientFormModal(form: InertiaFormProps<ClientForm>, editingClient: ClientMeta | null, onClose: () => void) {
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

    return { logoPreview, onLogoChange, submit }
}
