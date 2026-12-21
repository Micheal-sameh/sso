import { useTranslation } from 'react-i18next'
import FormField from '@/shared/ui/FormField'
import SegmentedField from '@/shared/ui/SegmentedField'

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
                    dir="ltr"
                    className="form-control text-start"
                    value={data.email}
                    onChange={(e) => setData('email', e.target.value)}
                />
            </FormField>

            <FormField label={t('users.fields.phone')} htmlFor="phone" error={errors.phone}>
                <input
                    id="phone"
                    type="tel"
                    dir="ltr"
                    className="form-control text-start"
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

            <SegmentedField
                className="form-span mb-3"
                legend={t('users.fields.gender')}
                options={[
                    { value: '', label: t('users.gender.unspecified') },
                    { value: 'male', label: t('users.gender.male'), icon: 'bi-gender-male' },
                    { value: 'female', label: t('users.gender.female'), icon: 'bi-gender-female' },
                ]}
                value={data.gender}
                error={errors.gender}
                onChange={(value) => setData('gender', value)}
            />
        </>
    )
}
