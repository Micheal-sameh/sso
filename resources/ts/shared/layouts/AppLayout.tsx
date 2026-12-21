import type { ReactNode } from 'react'
import { usePage } from '@inertiajs/react'
import { useTranslation } from 'react-i18next'
import type { SharedProps } from '@/types'
import BottomNav from '@/shared/layouts/BottomNav'
import LayoutShell from '@/shared/layouts/LayoutShell'
import { useBottomNavLinks } from '@/shared/layouts/useBottomNavLinks'
import PullToRefresh from '@/shared/ui/PullToRefresh'
import type { SidebarGroup, SidebarLink } from '@/shared/layouts/Sidebar'

interface AppLayoutProps {
    children: ReactNode
    title?: string
}

export default function AppLayout({ children, title }: AppLayoutProps) {
    const { t } = useTranslation('common')
    const { auth } = usePage<SharedProps>().props

    // Plain "user" accounts only reach this layout to set up MFA (often in the middle of an
    // OAuth sign-in). The dashboard pages would sign them out, so they get Identity, Security and About only.
    const canAccessDashboard = auth.user != null && auth.user.role !== 'user'

    const identityLink: SidebarLink = { href: '/account', label: t('nav.identity'), icon: 'bi-person' }
    const securityLink: SidebarLink = { href: '/account/mfa', label: t('nav.security'), icon: 'bi-shield-lock' }
    const aboutLink: SidebarLink = { href: '/about', label: t('nav.about'), icon: 'bi-info-circle' }

    const navGroups: SidebarGroup[] = canAccessDashboard
        ? [
              { id: 'account', label: t('nav.groupAccount'), links: [identityLink, securityLink] },
              {
                  id: 'apps',
                  label: t('nav.groupApps'),
                  links: [
                      { href: '/account/my-apps', label: t('nav.myApps'), icon: 'bi-box-arrow-up-right' },
                      { href: '/account/apps', label: t('nav.connectedApps'), icon: 'bi-grid' },
                  ],
              },
              { id: 'about', label: '', links: [aboutLink] },
          ]
        : [{ id: 'main', label: '', links: [identityLink, securityLink, aboutLink] }]

    const adminLink: SidebarLink = { href: '/admin/users', label: t('nav.manageSso'), icon: 'bi-speedometer2' }

    // Mobile tabs (Identity, Home, Security). Admins reach the console from the sidebar.
    const bottomNavLinks = useBottomNavLinks()

    const footerLinks = auth.user?.is_admin ? [adminLink] : undefined

    return (
        <LayoutShell
            sidebar={{ groups: navGroups, footerLinks }}
            header={title && <h3 className="mb-4">{title}</h3>}
            leading={<PullToRefresh />}
            bottomNav={<BottomNav links={bottomNavLinks} />}
        >
            {children}
        </LayoutShell>
    )
}
