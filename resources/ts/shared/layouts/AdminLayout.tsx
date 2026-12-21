import type { ReactNode } from 'react'
import { Link } from '@inertiajs/react'
import { useTranslation } from 'react-i18next'
import LayoutShell from '@/shared/layouts/LayoutShell'
import type { SidebarGroup, SidebarLink } from '@/shared/layouts/Sidebar'

interface AdminLayoutProps {
    children: ReactNode
    title?: string
    action?: ReactNode
    /** A link back to the list this page came from, shown above the title. */
    back?: { href: string; label: string }
}

export default function AdminLayout({ children, title, action, back }: AdminLayoutProps) {
    const { t } = useTranslation('common')

    const navGroups: SidebarGroup[] = [
        {
            id: 'people',
            label: t('nav.groupPeople'),
            links: [
                { href: '/admin/users', label: t('nav.users'), icon: 'bi-people' },
                { href: '/admin/birthdays', label: t('nav.birthdays'), icon: 'bi-cake2' },
                { href: '/admin/birthday-templates', label: t('nav.birthdayTemplates'), icon: 'bi-chat-heart' },
                { href: '/admin/admins', label: t('nav.ssoAdmins'), icon: 'bi-shield-check' },
                { href: '/admin/groups', label: t('nav.groups'), icon: 'bi-collection' },
                { href: '/admin/services', label: t('nav.services'), icon: 'bi-journal-bookmark' },
                { href: '/admin/families', label: t('nav.families'), icon: 'bi-house-heart' },
            ],
        },
        {
            id: 'access-security',
            label: t('nav.groupAccessSecurity'),
            links: [
                { href: '/admin/clients', label: t('nav.oauthClients'), icon: 'bi-key' },
                { href: '/admin/tokens', label: t('nav.tokens'), icon: 'bi-ticket-perforated' },
                { href: '/admin/stages', label: t('nav.stages'), icon: 'bi-signpost-split' },
            ],
        },
    ]

    const accountLink: SidebarLink = { href: '/account', label: t('nav.backToAccount'), icon: 'bi-arrow-left' }

    const header = (title || action || back) && (
        <div className="page-header d-flex flex-wrap justify-content-between align-items-center gap-2 mb-4">
            {(title || back) && (
                <div>
                    {back && (
                        <Link href={back.href} className="back-link">
                            <i className="bi bi-arrow-left" />
                            {back.label}
                        </Link>
                    )}
                    {title && (
                        <>
                            <span className="eyebrow admin-eyebrow">{t('nav.adminConsole')}</span>
                            <h3 className="mb-0">{title}</h3>
                        </>
                    )}
                </div>
            )}
            {action && <div className="d-flex flex-wrap gap-2">{action}</div>}
        </div>
    )

    return (
        <LayoutShell sidebar={{ groups: navGroups, footerLinks: [accountLink] }} header={header}>
            {children}
        </LayoutShell>
    )
}
