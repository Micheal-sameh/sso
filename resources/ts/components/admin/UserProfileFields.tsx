import { useTranslation } from 'react-i18next'
import FormField from '@/components/shared/FormField'

export interface UserProfileData {
    name: string
    email: string
    phone: string
    date_of_birth: string
    gender: string
}

interface UserProfileFieldsProps {
    data: UserProfileData
    errors: Partial<Record<keyof UserProfileData, string>>
    setData: (key: keyof UserProfileData, value: string) => void
}

/** Name, email, phone, date of birth and gender inputs shared by the admin create and edit user forms. */
export default function UserProfileFields({ data, errors, setData }: UserProfileFieldsProps) {
    const { t } = useTranslation('admin')

    return (
        <>
            <FormField label={t('users.fields.name')} htmlFor="name" error={errors.name}>
                <input id="name" className="form-control" value={data.name} onChange={(e) => setData('name', e.target.value)} />
            </FormField>

            <FormField label={t('users.fields.email')} htmlFor="email" error={errors.email}>
                <input
                    id="email"
                    type="email"
                    className="form-control"
                    value={data.email}
                    onChange={(e) => setData('email', e.target.value)}
                />
            </FormField>

            <FormField label={t('users.fields.phone')} htmlFor="phone" error={errors.phone}>
                <input
                    id="phone"
                    type="tel"
                    className="form-control"
                    value={data.phone}
                    onChange={(e) => setData('phone', e.target.value)}
                />
            </FormField>

            <FormField label={t('users.fields.dob')} htmlFor="date_of_birth" error={errors.date_of_birth}>
                <input
                    id="date_of_birth"
                    type="date"
                    className="form-control"
                    value={data.date_of_birth}
                    onChange={(e) => setData('date_of_birth', e.target.value)}
                />
            </FormField>

            <FormField label={t('users.fields.gender')} htmlFor="gender" error={errors.gender}>
                <select id="gender" className="form-select" value={data.gender} onChange={(e) => setData('gender', e.target.value)}>
                    <option value="">{t('users.gender.unspecified')}</option>
                    <option value="male">{t('users.gender.male')}</option>
                    <option value="female">{t('users.gender.female')}</option>
                </select>
            </FormField>
        </>
    )
}
