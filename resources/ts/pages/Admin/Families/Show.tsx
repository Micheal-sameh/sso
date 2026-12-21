import { useTranslation } from 'react-i18next'
import { FamilyMemberPicker, ChildMembers, FamilyRoleCard, ParentMember, useFamilyMembers } from '@/features/families'
import SummaryCard from '@/shared/ui/SummaryCard'
import AdminLayout from '@/shared/layouts/AdminLayout'
import { familyCodeBase, familyMemberCount, type FamilyRole } from '@/lib/familyCode'
import type { Family, FamilyMemberOption } from '@/types'

interface ShowProps {
    family: Family
    users: FamilyMemberOption[]
}

export default function Show({ family, users }: ShowProps) {
    const { t } = useTranslation(['admin', 'common'])
    const { pickerFor, togglePicker, assign, remove, requireDataUpdate } = useFamilyMembers(family)

    const memberCount = familyMemberCount(family)
    const familyBase = familyCodeBase(family)

    const pickerSlot = (role: FamilyRole) =>
        pickerFor === role && (
            <FamilyMemberPicker users={users} familyBase={familyBase} onPick={(userId) => assign(userId, role)} />
        )

    const roleCardProps = (role: FamilyRole, title: string, buttonLabel: string) => ({
        title,
        pickerToggle: { label: buttonLabel, onClick: () => togglePicker(role) },
        picker: pickerSlot(role),
    })

    return (
        <AdminLayout
            title={t('families.manageMembers')}
            back={{ href: '/admin/families', label: t('familyShow.backToFamilies') }}
        >
            <SummaryCard bodyClassName="group-hero flex-wrap">
                <span className="icon-tile group-hero-icon" aria-hidden="true">
                    <i className="bi bi-house-heart" />
                </span>
                <div className="min-w-0 flex-grow-1">
                    <h3 className="mb-1">{family.display_name}</h3>
                    <span className="role-chip">{t('familyShow.memberCount', { count: memberCount })}</span>
                </div>
                {memberCount > 0 && (
                    <button type="button" className="btn btn-outline-danger btn-sm" onClick={requireDataUpdate}>
                        <i className="bi bi-exclamation-triangle me-1" />
                        {t('familyShow.requireDataUpdate')}
                    </button>
                )}
            </SummaryCard>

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
