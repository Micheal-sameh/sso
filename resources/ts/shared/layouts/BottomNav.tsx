import { Link, usePage } from '@inertiajs/react'

export interface BottomNavLink {
    href: string
    label: string
    icon: string
}

interface BottomNavProps {
    links: BottomNavLink[]
}

export default function BottomNav({ links }: BottomNavProps) {
    const { url } = usePage()

    const path = url.split('?')[0]
    const matches = (href: string) => path === href || (href !== '/' && path.startsWith(`${href}/`))
    // Only the most specific matching tab is active, so /account doesn't light up on /account/mfa.
    const activeHref = links
        .map((link) => link.href)
        .filter(matches)
        .sort((a, b) => b.length - a.length)[0]
    const isActive = (href: string) => href === activeHref

    return (
        <nav className="bottom-nav d-lg-none">
            {links.map((link) => (
                <Link key={link.href} href={link.href} className={`bottom-nav-link ${isActive(link.href) ? 'active' : ''}`}>
                    <i className={`bi ${link.icon}`} />
                    <span>{link.label}</span>
                </Link>
            ))}
        </nav>
    )
}
