import { useState } from 'react'
import type { ReactNode } from 'react'
import FlashMessage from '@/components/shared/FlashMessage'
import Sidebar, { type SidebarGroup, type SidebarLink } from '@/components/layouts/Sidebar'
import TopBar from '@/components/layouts/TopBar'

interface LayoutShellProps {
    children: ReactNode
    groups: SidebarGroup[]
    footerLinks?: SidebarLink[]
    /** Page header rendered under the flash message, above the page body. */
    header?: ReactNode
    /** Rendered before the sidebar (e.g. pull-to-refresh). */
    leading?: ReactNode
    /** Mobile bottom navigation; reserves space for it under the content. */
    bottomNav?: ReactNode
}

/** Sidebar + top bar + content frame shared by the signed-in layouts. */
export default function LayoutShell({ children, groups, footerLinks, header, leading, bottomNav }: LayoutShellProps) {
    const [sidebarOpen, setSidebarOpen] = useState(false)

    return (
        <div className="d-flex">
            {leading}
            <Sidebar groups={groups} footerLinks={footerLinks} open={sidebarOpen} onClose={() => setSidebarOpen(false)} />

            <main className={`flex-grow-1 main-content-area${bottomNav ? ' has-bottom-nav' : ''}`}>
                <TopBar onToggleSidebar={() => setSidebarOpen((o) => !o)} />
                <div className="p-3 p-md-4 page-content">
                    <FlashMessage />
                    {header}
                    {children}
                </div>
            </main>

            {bottomNav}
        </div>
    )
}
