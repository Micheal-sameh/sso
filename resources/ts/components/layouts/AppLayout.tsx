import type { ReactNode } from 'react'
import { usePage } from '@inertiajs/react'
import { useTranslation } from 'react-i18next'
import type { SharedProps } from '@/types'
import BottomNav from '@/components/layouts/BottomNav'
import LayoutShell from '@/components/layouts/LayoutShell'
import PullToRefresh from '@/components/shared/PullToRefresh'
import type { SidebarLink } from '@/components/layouts/Sidebar'

interface AppLayoutProps {
    children: ReactNode
    title?: string
}

export default function AppLayout({ children, title }: AppLayoutProps) {
    const { t } = useTranslation('common')
    const { auth } = usePage<SharedProps>().props

    // Plain "user" accounts only reach this layout to set up MFA (often in the middle of an
    // OAuth sign-in). The dashboard pages would sign them out, so they get Security and About only.
    const canAccessDashboard = auth.user != null && auth.user.role !== 'user'

    const securityLink: SidebarLink = { href: '/account/mfa', label: t('nav.security'), icon: 'bi-shield-lock' }
    const aboutLink: SidebarLink = { href: '/about', label: t('nav.about'), icon: 'bi-info-circle' }

    const navLinks: SidebarLink[] = canAccessDashboard
        ? [
              { href: '/account', label: t('nav.identity'), icon: 'bi-person' },
              securityLink,
              { href: '/account/my-apps', label: t('nav.myApps'), icon: 'bi-box-arrow-up-right' },
              { href: '/account/apps', label: t('nav.connectedApps'), icon: 'bi-grid' },
              aboutLink,
          ]
        : [securityLink, aboutLink]

    const adminLink: SidebarLink = { href: '/admin/users', label: t('nav.manageSso'), icon: 'bi-speedometer2' }

    // Mobile tabs, with Home in the middle. Admins reach the console from the sidebar.
    const bottomNavLinks: SidebarLink[] = canAccessDashboard
        ? [
              { href: '/account', label: t('nav.account'), icon: 'bi-person' },
              { href: '/account/my-apps', label: t('nav.home'), icon: 'bi-house-door' },
              securityLink,
          ]
        : [securityLink, { href: '/', label: t('nav.home'), icon: 'bi-house-door' }, aboutLink]

    const footerLinks = auth.user?.is_admin ? [adminLink] : undefined

    return (
        <LayoutShell
            sidebar={{ groups: [{ id: 'main', label: '', links: navLinks }], footerLinks }}
            header={title && <h3 className="mb-4">{title}</h3>}
            leading={<PullToRefresh />}
            bottomNav={<BottomNav links={bottomNavLinks} />}
        >
            {children}
        </LayoutShell>
    )
}
