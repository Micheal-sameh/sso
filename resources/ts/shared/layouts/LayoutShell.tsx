import { useState } from 'react'
import type { ReactNode } from 'react'
import FlashMessage from '@/shared/ui/FlashMessage'
import PasskeyPrompt from '@/shared/ui/PasskeyPrompt'
import Sidebar, { type SidebarGroup, type SidebarLink } from '@/shared/layouts/Sidebar'
import TopBar from '@/shared/layouts/TopBar'

interface LayoutShellProps {
    children: ReactNode
    sidebar: LayoutSidebar
    /** Page header rendered under the flash message, above the page body. */
    header?: ReactNode
    /** Rendered before the sidebar (e.g. pull-to-refresh). */
    leading?: ReactNode
    /** Mobile bottom navigation; reserves space for it under the content. */
    bottomNav?: ReactNode
}

/** The links the sidebar shows. */
export interface LayoutSidebar {
    groups: SidebarGroup[]
    footerLinks?: SidebarLink[]
}

/** Sidebar + top bar + content frame shared by the signed-in layouts. */
export default function LayoutShell({ children, sidebar, header, leading, bottomNav }: LayoutShellProps) {
    const [sidebarOpen, setSidebarOpen] = useState(false)

    return (
        <div className="d-flex">
            {leading}
            <Sidebar groups={sidebar.groups} footerLinks={sidebar.footerLinks} open={sidebarOpen} onClose={() => setSidebarOpen(false)} />

            <main className={`flex-grow-1 main-content-area${bottomNav ? ' has-bottom-nav' : ''}`}>
                <TopBar onToggleSidebar={() => setSidebarOpen((o) => !o)} />
                <div className="p-3 p-md-4 page-content">
                    <FlashMessage />
                    <PasskeyPrompt />
                    {header}
                    {children}
                </div>
            </main>

            {bottomNav}
        </div>
    )
}
