import { useTranslation } from 'react-i18next'
import { FamilyMemberPicker, ChildMembers, FamilyRoleCard, ParentMember, useFamilyMembers } from '@/features/families'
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

    return (
        <AdminLayout
            title={t('families.manageMembers')}
            back={{ href: '/admin/families', label: t('familyShow.backToFamilies') }}
        >
            <section className="family-hero" aria-labelledby="family-title">
                <span className="family-hero-icon" aria-hidden="true">
                    <i className="bi bi-house-heart" />
                </span>
                <div className="min-w-0 flex-grow-1">
                    <h2 id="family-title" className="family-hero-title">
                        {family.display_name}
                    </h2>
                    <div className="d-flex flex-wrap gap-2">
                        <span className="family-hero-chip">
                            <i className="bi bi-people" aria-hidden="true" />
                            {t('familyShow.memberCount', { count: memberCount })}
                        </span>
                        {familyBase !== undefined && (
                            <span className="family-hero-chip" dir="ltr">
                                <i className="bi bi-hash" aria-hidden="true" />
                                {familyBase}
                            </span>
                        )}
                    </div>
                </div>
                {memberCount > 0 && (
                    <button type="button" className="btn btn-light btn-sm" onClick={requireDataUpdate}>
                        <i className="bi bi-exclamation-triangle me-1" aria-hidden="true" />
                        {t('familyShow.requireDataUpdate')}
                    </button>
                )}
            </section>

            <div className="row g-4">
                <div className="col-md-6">
                    <FamilyRoleCard
                        className="h-100"
                        picker={pickerSlot('father')}
                        {...(family.father ? { pickerToggle: { label: t('familyShow.change'), onClick: () => togglePicker('father') } } : {})}
                        title={t('familyShow.father')}
                    >
                        <ParentMember member={family.father} onRemove={remove} icon="bi-person" onAssign={() => togglePicker('father')} />
                    </FamilyRoleCard>
                </div>

                <div className="col-md-6">
                    <FamilyRoleCard
                        className="h-100"
                        picker={pickerSlot('mother')}
                        {...(family.mother ? { pickerToggle: { label: t('familyShow.change'), onClick: () => togglePicker('mother') } } : {})}
                        title={t('familyShow.mother')}
                    >
                        <ParentMember member={family.mother} onRemove={remove} icon="bi-person-heart" onAssign={() => togglePicker('mother')} />
                    </FamilyRoleCard>
                </div>

                <div className="col-12">
                    <FamilyRoleCard
                        picker={pickerSlot('child')}
                        {...((family.children ?? []).length > 0 ? { pickerToggle: { label: t('actions.add'), onClick: () => togglePicker('child') } } : {})}
                        title={t('familyShow.children')}
                        count={(family.children ?? []).length}
                    >
                        <ChildMembers members={family.children ?? []} onRemove={remove} onAdd={() => togglePicker('child')} />
                    </FamilyRoleCard>
                </div>
            </div>
        </AdminLayout>
    )
}
