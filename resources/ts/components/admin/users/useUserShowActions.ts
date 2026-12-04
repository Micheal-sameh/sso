import { router, usePage } from '@inertiajs/react'
import { useTranslation } from 'react-i18next'
import { useConfirm } from '@/components/shared/ConfirmDialog'
import type { SharedProps, User } from '@/types'

/** Link fetching and activate/deactivate for the admin user detail page. */
export function useUserShowActions(user: User) {
    const { t } = useTranslation(['admin', 'common'])
    const { csrf_token } = usePage<SharedProps>().props
    const confirm = useConfirm()
    const activeToggleLabel = user.is_active ? t('actions.deactivate') : t('actions.activate')

    /** POSTs to an endpoint that returns a one-time link; null when the request fails. */
    const fetchLink = async (endpoint: string): Promise<string | null> => {
        const response = await fetch(endpoint, {
            method: 'POST',
            headers: { 'X-CSRF-TOKEN': csrf_token, Accept: 'application/json' },
        })

        if (!response.ok) {
            return null
        }

        const data = (await response.json()) as { link: string }

        return data.link
    }

    const toggleActive = async () => {
        const message = user.is_active
            ? t('users.confirmDeactivateUser', { name: user.name })
            : t('users.confirmActivateUser', { name: user.name })

        if (await confirm(message, { confirmLabel: activeToggleLabel })) {
            router.patch(`/admin/users/${user.id}/toggle`, {}, { preserveScroll: true })
        }
    }

    return { activeToggleLabel, fetchLink, toggleActive }
}
