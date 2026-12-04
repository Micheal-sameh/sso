import type { ReactNode } from 'react'
import AvaLogo from '@/components/shared/AvaLogo'

/** The centred logo at the top of every auth card. */
export function AuthLogo({ className = 'mb-4' }: { className?: string }) {
    return (
        <div className={`text-center ${className}`}>
            <AvaLogo size={56} />
        </div>
    )
}

interface AuthHeadingProps {
    title: ReactNode
    subtitle: ReactNode
}

/** The title and subtitle of an auth form. */
export function AuthHeading({ title, subtitle }: AuthHeadingProps) {
    return (
        <div className="auth-heading">
            <h1>{title}</h1>
            <p>{subtitle}</p>
        </div>
    )
}
