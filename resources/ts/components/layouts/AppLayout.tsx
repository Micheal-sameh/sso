import { useState } from 'react'
import type { ReactNode } from 'react'
import { usePage } from '@inertiajs/react'
import { useTranslation } from 'react-i18next'
import type { SharedProps } from '@/types'
import BottomNav from '@/components/layouts/BottomNav'
import FlashMessage from '@/components/shared/FlashMessage'
import PullToRefresh from '@/components/shared/PullToRefresh'
import Sidebar, { type SidebarLink } from '@/components/layouts/Sidebar'
import TopBar from '@/components/layouts/TopBar'

interface AppLayoutProps {
    children: ReactNode
    title?: string
}

export default function AppLayout({ children, title }: AppLayoutProps) {
    const { t } = useTranslation('common')
    const { auth } = usePage<SharedProps>().props
    const [sidebarOpen, setSidebarOpen] = useState(false)

    // Plain "user" accounts only reach this layout to set up MFA (often in the middle of an
    // OAuth sign-in). The dashboard pages would sign them out, so they get Security and About only.
    const canAccessDashboard = auth.user != null && auth.user.role !== 'user'

    const navLinks: SidebarLink[] = canAccessDashboard
        ? [
              { href: '/account', label: t('nav.identity'), icon: 'bi-person' },
              { href: '/account/mfa', label: t('nav.security'), icon: 'bi-shield-lock' },
              { href: '/account/my-apps', label: t('nav.myApps'), icon: 'bi-box-arrow-up-right' },
              { href: '/account/apps', label: t('nav.connectedApps'), icon: 'bi-grid' },
              { href: '/about', label: t('nav.about'), icon: 'bi-info-circle' },
          ]
        : [
              { href: '/account/mfa', label: t('nav.security'), icon: 'bi-shield-lock' },
              { href: '/about', label: t('nav.about'), icon: 'bi-info-circle' },
          ]

    const adminLink: SidebarLink = { href: '/admin/users', label: t('nav.manageSso'), icon: 'bi-speedometer2' }

    // Mobile tabs, with Home in the middle. Admins reach the console from the sidebar.
    const bottomNavLinks: SidebarLink[] = canAccessDashboard
        ? [
              { href: '/account', label: t('nav.account'), icon: 'bi-person' },
              { href: '/account/my-apps', label: t('nav.home'), icon: 'bi-house-door' },
              { href: '/account/mfa', label: t('nav.security'), icon: 'bi-shield-lock' },
          ]
        : [
              { href: '/account/mfa', label: t('nav.security'), icon: 'bi-shield-lock' },
              { href: '/', label: t('nav.home'), icon: 'bi-house-door' },
              { href: '/about', label: t('nav.about'), icon: 'bi-info-circle' },
          ]

    const footerLinks = auth.user?.is_admin ? [adminLink] : undefined

    return (
        <div className="d-flex">
            <PullToRefresh />
            <Sidebar
                groups={[{ id: 'main', label: '', links: navLinks }]}
                footerLinks={footerLinks}
                open={sidebarOpen}
                onClose={() => setSidebarOpen(false)}
            />

            <main className="flex-grow-1 main-content-area has-bottom-nav">
                <TopBar onToggleSidebar={() => setSidebarOpen((o) => !o)} />
                <div className="p-3 p-md-4 page-content">
                    <FlashMessage />
                    {title && <h3 className="mb-4">{title}</h3>}
                    {children}
                </div>
            </main>

            <BottomNav links={bottomNavLinks} />
        </div>
    )
}
