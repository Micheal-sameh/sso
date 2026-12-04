import { router } from '@inertiajs/react'
import { useTranslation } from 'react-i18next'
import { useConfirm } from '@/components/shared/ConfirmDialog'
import type { Family } from '@/types'

/** Open, create, delete, and require-data-update-for-all actions for the families list. */
export function useFamilyListActions() {
    const { t } = useTranslation(['admin', 'common'])
    const confirm = useConfirm()

    const open = (family: Family) => {
        router.visit(`/admin/families/${family.id}`)
    }

    const create = () => {
        router.post('/admin/families')
    }

    const remove = async (family: Family) => {
        if (await confirm(t('families.confirmDelete'), { confirmLabel: t('common:actions.delete') })) {
            router.delete(`/admin/families/${family.id}`)
        }
    }

    const requireDataUpdateAll = async () => {
        if (await confirm(t('families.confirmRequireDataUpdateAll'), { confirmLabel: t('families.requireDataUpdateAll') })) {
            router.post('/admin/families/require-data-update', {}, { preserveScroll: true })
        }
    }

    return { open, create, remove, requireDataUpdateAll }
}
