import type { FormEvent } from 'react'
import { router, useForm, usePage } from '@inertiajs/react'
import { useTranslation } from 'react-i18next'
import StageSelectField from '@/components/admin/StageSelectField'
import UserProfileFields from '@/components/admin/UserProfileFields'
import UserRoleField from '@/components/admin/users/UserRoleField'
import AdminLayout from '@/components/layouts/AdminLayout'
import FormActions from '@/components/shared/FormActions'
import FormField from '@/components/shared/FormField'
import type { SharedProps, Stage } from '@/types'

interface CreateProps {
    stages: Stage[]
}

interface CreateForm {
    name: string
    email: string
    phone: string
    date_of_birth: string
    gender: string
    membership_code: string
    password: string
    password_confirmation: string
    role: string
    stage_id: string
}

export default function Create({ stages }: CreateProps) {
    const { t } = useTranslation(['admin', 'common'])
    const { auth } = usePage<SharedProps>().props
    const form = useForm<CreateForm>({
        name: '',
        email: '',
        phone: '',
        date_of_birth: '',
        gender: '',
        membership_code: '',
        password: '',
        password_confirmation: '',
        role: 'user',
        stage_id: stages[0] ? String(stages[0].id) : '',
    })

    const submit = (e: FormEvent) => {
        e.preventDefault()
        form.post('/admin/users')
    }

    return (
        <AdminLayout title={t('users.createTitle')}>
            <div className="ava-card p-4 max-w-560">
                <form onSubmit={submit}>
                    <UserProfileFields data={form.data} errors={form.errors} setData={(key, value) => form.setData(key, value)} />

                    <FormField label={t('users.fields.membershipCode')} htmlFor="membership_code" error={form.errors.membership_code}>
                        <input
                            id="membership_code"
                            className="form-control text-uppercase"
                            value={form.data.membership_code}
                            onChange={(e) => form.setData('membership_code', e.target.value)}
                        />
                    </FormField>

                    <FormField label={t('users.fields.password')} htmlFor="password" error={form.errors.password}>
                        <input
                            id="password"
                            type="password"
                            className="form-control"
                            value={form.data.password}
                            onChange={(e) => form.setData('password', e.target.value)}
                        />
                    </FormField>

                    <FormField label={t('users.fields.confirmPassword')} htmlFor="password_confirmation">
                        <input
                            id="password_confirmation"
                            type="password"
                            className="form-control"
                            value={form.data.password_confirmation}
                            onChange={(e) => form.setData('password_confirmation', e.target.value)}
                        />
                    </FormField>

                    <StageSelectField
                        stages={stages}
                        value={form.data.stage_id}
                        error={form.errors.stage_id}
                        onChange={(value) => form.setData('stage_id', value)}
                    />

                    <UserRoleField
                        value={form.data.role}
                        canManageAdminAccess={auth.user?.can_manage_admin_access ?? false}
                        error={form.errors.role}
                        onChange={(value) => form.setData('role', value)}
                    />

                    <FormActions
                        submitLabel={t('users.createUser')}
                        processing={form.processing}
                        onCancel={() => router.visit('/admin/users')}
                    />
                </form>
            </div>
        </AdminLayout>
    )
}
