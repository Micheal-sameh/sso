import type { ReactNode } from 'react'
import { Link, usePage } from '@inertiajs/react'
import { useTranslation } from 'react-i18next'
import BottomNav from '@/shared/layouts/BottomNav'
import { useBottomNavLinks } from '@/shared/layouts/useBottomNavLinks'
import AvaLogo from '@/shared/ui/AvaLogo'
import PasskeyPrompt from '@/shared/ui/PasskeyPrompt'
import UserMenu from '@/shared/ui/UserMenu'
import type { SharedProps } from '@/types'

/** Header and footer for the pages anyone can open (Welcome, About). */
export default function PublicLayout({ children }: { children: ReactNode }) {
    const { t } = useTranslation('common')
    const { url } = usePage()
    const user = usePage<SharedProps>().props.auth.user
    const bottomNavLinks = useBottomNavLinks()

    return (
        <div className={`welcome-page${user ? ' has-bottom-nav' : ''}`}>
            <header className="welcome-header d-flex align-items-center justify-content-between px-4 pb-3">
                <Link href="/" className="text-decoration-none" aria-label={t('nav.home')}>
                    <AvaLogo size={36} />
                </Link>
                <div className="d-flex align-items-center gap-3">
                    {url.startsWith('/about') ? (
                        <Link href="/" className="text-reset text-decoration-none fw-medium">
                            {t('nav.home')}
                        </Link>
                    ) : (
                        <Link href="/about" className="text-reset text-decoration-none fw-medium">
                            {t('nav.about')}
                        </Link>
                    )}
                    {user ? (
                        <UserMenu />
                    ) : (
                        <Link href="/login" className="btn btn-primary btn-sm">
                            {t('welcome.signIn')}
                        </Link>
                    )}
                </div>
            </header>

            <PasskeyPrompt />

            {children}

            <footer className="text-center text-ava-muted text-tiny py-4 border-top">
                {t('welcome.footer', { year: new Date().getFullYear() })}
                <span className="mx-2">·</span>
                <Link href="/about" className="text-reset">
                    {t('nav.about')}
                </Link>
            </footer>

            {user && <BottomNav links={bottomNavLinks} />}
        </div>
    )
}
