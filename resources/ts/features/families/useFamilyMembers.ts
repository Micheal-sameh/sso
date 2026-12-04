import { useState } from 'react'
import { router } from '@inertiajs/react'
import { useTranslation } from 'react-i18next'
import { useConfirm } from '@/shared/ui/ConfirmDialog'
import type { FamilyRole } from '@/lib/familyCode'
import type { Family } from '@/types'

const partialReload = { preserveScroll: true, preserveState: true, only: ['family', 'users', 'flash'] }

/** The family page's member picker and its assign, remove and require-data-update actions. */
export function useFamilyMembers(family: Family) {
    const { t } = useTranslation(['admin', 'common'])
    const confirm = useConfirm()
    const [pickerFor, setPickerFor] = useState<FamilyRole | null>(null)

    const togglePicker = (role: FamilyRole) => setPickerFor((current) => (current === role ? null : role))

    const assign = (userId: number, role: FamilyRole) => {
        router.post(
            `/admin/families/${family.id}/members`,
            { user_id: userId, role },
            { ...partialReload, onSuccess: () => setPickerFor(null) },
        )
    }

    const remove = (userId: number) => {
        router.delete(`/admin/families/${family.id}/members/${userId}`, partialReload)
    }

    const requireDataUpdate = async () => {
        if (await confirm(t('familyShow.confirmRequireDataUpdate'), { confirmLabel: t('familyShow.requireDataUpdate') })) {
            router.post(`/admin/families/${family.id}/require-data-update`, {}, { preserveScroll: true })
        }
    }

    return { pickerFor, togglePicker, assign, remove, requireDataUpdate }
}
