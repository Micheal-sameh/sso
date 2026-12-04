import type { ReactNode } from 'react'
import { AuthLogo } from '@/components/auth/AuthHeader'
import AuthLayout from '@/components/layouts/AuthLayout'
import AvatarInitials from '@/components/shared/AvatarInitials'

/** A logo and a single status line: the expired-link and done screens. */
export function AvatarUploadMessage({ icon, children }: { icon: string; children: ReactNode }) {
    return (
        <AuthLayout>
            <AuthLogo />
            <p className="text-center text-ava-muted mb-0">
                <i className={`bi ${icon} me-1`} />
                {children}
            </p>
        </AuthLayout>
    )
}

/** The chosen or current photo, or the user's initials. */
export function AvatarPreview({ preview, userName }: { preview: string | null; userName?: string }) {
    return (
        <div className="text-center mb-4">
            {preview ? (
                <img
                    src={preview}
                    alt={userName}
                    width={96}
                    height={96}
                    className="rounded-circle object-fit-cover"
                />
            ) : (
                <div className="d-inline-flex">
                    <AvatarInitials name={userName ?? '?'} size={96} />
                </div>
            )}
        </div>
    )
}
