import { useState } from 'react'
import { router } from '@inertiajs/react'
import { useTranslation } from 'react-i18next'
import FamilyMemberPicker from '@/components/admin/families/FamilyMemberPicker'
import { ChildMembers, FamilyRoleCard, ParentMember } from '@/components/admin/families/FamilyRoleCard'
import AdminLayout from '@/components/layouts/AdminLayout'
import { useConfirm } from '@/components/shared/ConfirmDialog'
import { familyCodeBase, familyMemberCount, type FamilyRole } from '@/lib/familyCode'
import type { Family, FamilyMemberOption } from '@/types'

interface ShowProps {
    family: Family
    users: FamilyMemberOption[]
}

export default function Show({ family, users }: ShowProps) {
    const { t } = useTranslation(['admin', 'common'])
    const confirm = useConfirm()
    const [pickerFor, setPickerFor] = useState<FamilyRole | null>(null)

    const memberCount = familyMemberCount(family)
    const familyBase = familyCodeBase(family)

    const requireDataUpdate = async () => {
        if (await confirm(t('familyShow.confirmRequireDataUpdate'), { confirmLabel: t('familyShow.requireDataUpdate') })) {
            router.post(`/admin/families/${family.id}/require-data-update`, {}, { preserveScroll: true })
        }
    }

    const assign = (userId: number, role: FamilyRole) => {
        router.post(
            `/admin/families/${family.id}/members`,
            { user_id: userId, role },
            {
                preserveScroll: true,
                preserveState: true,
                only: ['family', 'users', 'flash'],
                onSuccess: () => setPickerFor(null),
            },
        )
    }

    const remove = (userId: number) => {
        router.delete(`/admin/families/${family.id}/members/${userId}`, {
            preserveScroll: true,
            preserveState: true,
            only: ['family', 'users', 'flash'],
        })
    }

    const togglePicker = (role: FamilyRole) => setPickerFor(pickerFor === role ? null : role)

    const pickerSlot = (role: FamilyRole) =>
        pickerFor === role && (
            <FamilyMemberPicker users={users} familyBase={familyBase} onPick={(userId) => assign(userId, role)} />
        )

    const roleCardProps = (role: FamilyRole, title: string, buttonLabel: string) => ({
        title,
        buttonLabel,
        onTogglePickerClick: () => togglePicker(role),
        picker: pickerSlot(role),
    })

    return (
        <AdminLayout
            title={t('families.manageMembers')}
            action={
                <button type="button" className="btn btn-outline-primary btn-sm" onClick={() => router.visit('/admin/families')}>
                    <i className="bi bi-arrow-left me-1" />
                    {t('familyShow.backToFamilies')}
                </button>
            }
        >
            <div className="ava-card mb-4">
                <div className="card-accent card-accent-primary" />
                <div className="p-4 d-flex flex-wrap justify-content-between align-items-center gap-2">
                    <div>
                        <h3 className="mb-1">{family.display_name}</h3>
                        <span className="role-chip">{t('familyShow.memberCount', { count: memberCount })}</span>
                    </div>
                    {memberCount > 0 && (
                        <button type="button" className="btn btn-outline-danger btn-sm" onClick={requireDataUpdate}>
                            <i className="bi bi-exclamation-triangle me-1" />
                            {t('familyShow.requireDataUpdate')}
                        </button>
                    )}
                </div>
            </div>

            <div className="row g-3">
                <div className="col-md-6">
                    <FamilyRoleCard className="h-100" {...roleCardProps('father', t('familyShow.father'), t('familyShow.change'))}>
                        <ParentMember member={family.father} onRemove={remove} />
                    </FamilyRoleCard>
                </div>

                <div className="col-md-6">
                    <FamilyRoleCard className="h-100" {...roleCardProps('mother', t('familyShow.mother'), t('familyShow.change'))}>
                        <ParentMember member={family.mother} onRemove={remove} />
                    </FamilyRoleCard>
                </div>

                <div className="col-12">
                    <FamilyRoleCard {...roleCardProps('child', t('familyShow.children'), t('actions.add'))}>
                        <ChildMembers members={family.children ?? []} onRemove={remove} />
                    </FamilyRoleCard>
                </div>
            </div>
        </AdminLayout>
    )
}
