import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import FlashMessage from '@/shared/ui/FlashMessage'
import LanguageSwitcher from '@/shared/ui/LanguageSwitcher'
import PasskeyPrompt from '@/shared/ui/PasskeyPrompt'
import ThemeToggle from '@/shared/ui/ThemeToggle'

interface AuthLayoutProps {
    children: ReactNode
    wide?: boolean
}

export default function AuthLayout({ children, wide = false }: AuthLayoutProps) {
    const { t } = useTranslation('common')

    return (
        <div className="auth-wrapper">
            <aside className="auth-brand" aria-hidden="true">
                <div className="auth-brand-inner">
                    <img src="/images/logo-240.webp" alt="" width={64} height={52} className="auth-brand-logo" />
                    <h2 className="auth-brand-title">{t('brand.tagline')}</h2>
                    <p className="auth-brand-sub">{t('brand.taglineSub')}</p>
                    <ul className="auth-brand-points">
                        <li><i className="bi bi-fingerprint" />{t('brand.point1')}</li>
                        <li><i className="bi bi-shield-lock" />{t('brand.point2')}</li>
                    </ul>
                </div>
            </aside>
            <main className="auth-main">
                <div className={`${wide ? 'auth-card-wide' : 'auth-card'} page-content`}>
                    <div className="d-flex justify-content-end gap-2 mb-2">
                        <ThemeToggle />
                        <LanguageSwitcher />
                    </div>
                    <FlashMessage />
                    <PasskeyPrompt />
                    <div className="ava-card">
                        <div className="p-4 p-md-5">{children}</div>
                    </div>
                    <div className="trust-note">
                        <i className="bi bi-shield-check" />
                        {t('brand.securedBy')}
                    </div>
                </div>
            </main>
        </div>
    )
}
