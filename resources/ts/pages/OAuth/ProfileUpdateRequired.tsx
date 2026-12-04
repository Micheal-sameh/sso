import OAuthNotice from '@/components/auth/OAuthNotice'

interface ProfileUpdateRequiredProps {
    client: { name: string }
}

export default function ProfileUpdateRequired({ client }: ProfileUpdateRequiredProps) {
    return <OAuthNotice section="profileUpdateRequired" icon="bi-person-gear" clientName={client.name} />
}
