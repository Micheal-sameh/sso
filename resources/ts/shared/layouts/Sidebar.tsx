import { Link, usePage } from '@inertiajs/react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { applySidebarCollapsed, isSidebarCollapsed } from '@/lib/sidebarState'
import AvaLogo from '@/shared/ui/AvaLogo'
import { useDrawerDismiss } from './useDrawerDismiss'
import { useSidebarGroups } from './useSidebarGroups'

export interface SidebarLink {
    href: string
    label: string
    icon: string
}

export interface SidebarGroup {
    id: string
    label: string
    links: SidebarLink[]
}

interface SidebarProps {
    groups: SidebarGroup[]
    footerLinks?: SidebarLink[]
    open: boolean
    onClose: () => void
}

export default function Sidebar({ groups, footerLinks, open, onClose }: SidebarProps) {
    const { t } = useTranslation('common')
    const { url } = usePage()
    const { isCollapsed: isGroupCollapsed, toggleGroup } = useSidebarGroups()
    const [railOnly, setRailOnly] = useState(isSidebarCollapsed)
    const toggleRail = () => {
        applySidebarCollapsed(!railOnly)
        setRailOnly(!railOnly)
    }
    useDrawerDismiss(url, open, onClose)

    // Only the most specific matching link is active, so /account doesn't light up on /account/my-apps.
    const path = url.split('?')[0]
    const matches = (href: string) => path === href || (href !== '/' && path.startsWith(`${href}/`))
    const activeHref = [...groups.flatMap((group) => group.links), ...(footerLinks ?? [])]
        .map((link) => link.href)
        .filter(matches)
        .sort((a, b) => b.length - a.length)[0]

    return (
        <>
            {/* Mouse/touch shortcut only: keyboard users have the close button and Escape. */}
            {open && <button type="button" className="sidebar-overlay d-lg-none" tabIndex={-1} aria-hidden="true" onClick={onClose} />}
            <aside className={`sidebar-main d-flex flex-column pb-4 ${open ? 'sidebar-open' : ''}`}>
                <div className="sidebar-logo-row px-3 mb-4 d-flex align-items-center justify-content-between">
                    <Link href="/" className="text-decoration-none">
                        <AvaLogo size={36} />
                    </Link>
                    <button
                        type="button"
                        className="btn-close d-lg-none"
                        aria-label={t('sidebar.closeMenu')}
                        onClick={onClose}
                    />
                </div>
                <nav className="flex-grow-1">
                    {groups.map((group) => {
                        const isCollapsed = isGroupCollapsed(group.id)
                        const items = group.links.map((link) => (
                            <Link
                                key={link.href}
                                href={link.href}
                                title={link.label}
                                className={`sidebar-link ${link.href === activeHref ? 'active' : ''}`}
                            >
                                <i className={`bi ${link.icon}`} />
                                <span className="sidebar-link-label">{link.label}</span>
                            </Link>
                        ))

                        if (!group.label) {
                            return <div key={group.id}>{items}</div>
                        }

                        return (
                            <div key={group.id} className={`sidebar-group ${isCollapsed ? 'collapsed' : ''}`}>
                                <button
                                    type="button"
                                    className="sidebar-group-header"
                                    onClick={() => toggleGroup(group.id)}
                                    aria-expanded={!isCollapsed}
                                >
                                    <span className="sidebar-group-label">{group.label}</span>
                                    <i className={`bi bi-chevron-down sidebar-group-chevron`} />
                                </button>
                                <div className="sidebar-group-items">{items}</div>
                            </div>
                        )
                    })}
                </nav>
                {footerLinks && footerLinks.length > 0 && (
                    <div className="border-top pt-2 mt-2">
                        {footerLinks.map((link) => (
                            <Link key={link.href} href={link.href} className="sidebar-link" title={link.label}>
                                <i className={`bi ${link.icon}`} />
                                <span className="sidebar-link-label">{link.label}</span>
                            </Link>
                        ))}
                    </div>
                )}
            </aside>
            {/* Outside the aside (which clips its contents) so it can straddle the sidebar's edge. */}
            <button
                type="button"
                className="sidebar-collapse-btn"
                aria-expanded={!railOnly}
                aria-label={railOnly ? t('sidebar.expand') : t('sidebar.collapse')}
                title={railOnly ? t('sidebar.expand') : t('sidebar.collapse')}
                onClick={toggleRail}
            >
                <i className="bi bi-chevron-left" />
            </button>
        </>
    )
}
