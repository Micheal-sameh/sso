import OAuthNotice from '@/components/auth/OAuthNotice'

interface AccessDeniedProps {
    client: { name: string }
}

export default function AccessDenied({ client }: AccessDeniedProps) {
    return <OAuthNotice section="accessDenied" icon="bi-shield-lock" clientName={client.name} />
}
