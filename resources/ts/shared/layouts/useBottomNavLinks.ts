import { usePage } from '@inertiajs/react'
import { useTranslation } from 'react-i18next'
import type { SidebarLink } from '@/shared/layouts/Sidebar'
import type { SharedProps } from '@/types'

/**
 * The mobile tab bar: Identity on the left, Home in the middle, Security on the
 * right. Home is the apps list for dashboard roles and the welcome page for plain
 * "user" accounts. Empty when nobody is signed in.
 */
export function useBottomNavLinks(): SidebarLink[] {
    const { t } = useTranslation('common')
    const { auth } = usePage<SharedProps>().props

    if (auth.user == null) {
        return []
    }

    const canAccessDashboard = auth.user.role !== 'user'

    return [
        { href: '/account', label: t(canAccessDashboard ? 'nav.account' : 'nav.identity'), icon: 'bi-person' },
        { href: canAccessDashboard ? '/account/my-apps' : '/', label: t('nav.home'), icon: 'bi-house-door' },
        { href: '/account/mfa', label: t('nav.security'), icon: 'bi-shield-lock' },
    ]
}
