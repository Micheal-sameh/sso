import type { ReactNode } from 'react'
import { AuthLogo } from '@/features/auth'
import AuthLayout from '@/shared/layouts/AuthLayout'
import AvatarInitials from '@/shared/ui/AvatarInitials'

/** A logo and a single status line: the expired-link and done screens. */
export function AvatarUploadMessage({ icon, tone, children }: { icon: string; tone: 'success' | 'danger'; children: ReactNode }) {
    return (
        <AuthLayout>
            <AuthLogo />
            <div className="text-center">
                <div className={`icon-tile notice-icon notice-icon-${tone} mx-auto mb-4`}>
                    <i className={`bi ${icon}`} aria-hidden="true" />
                </div>
                <p className="mb-0" role="status">
                    {children}
                </p>
            </div>
        </AuthLayout>
    )
}

/** The chosen or current photo, or the user's initials. */
export function AvatarPreview({ preview, userName }: { preview: string | null; userName?: string }) {
    return (
        <div className="text-center mb-4">
            <div className="avatar-ring">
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
        </div>
    )
}
