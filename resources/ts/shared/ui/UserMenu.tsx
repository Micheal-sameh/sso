import { router, usePage } from '@inertiajs/react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import InstallAppDialog from '@/shared/ui/InstallAppDialog'
import UserAvatar from '@/shared/ui/UserAvatar'
import UserMenuAccounts from '@/shared/ui/userMenu/UserMenuAccounts'
import UserMenuProfile from '@/shared/ui/userMenu/UserMenuProfile'
import { useInstallPrompt } from '@/lib/installPrompt'
import { useDropdown } from '@/lib/useDropdown'
import type { SharedProps } from '@/types'

/**
 * Top-right account menu: profile summary, the accounts signed in on this
 * browser (switch between them), add another account, and sign out.
 */
export default function UserMenu() {
    const { t } = useTranslation('common')
    const { auth, other_accounts } = usePage<SharedProps>().props
    const user = auth.user

    // Plain React toggle instead of Bootstrap's dropdown JS: this is the only
    // dropdown in the app, and Bootstrap JS + Popper cost ~30 KB in the bundle.
    const { open, setOpen, rootRef, menuRef } = useDropdown()
    const installPrompt = useInstallPrompt()
    const [installOpen, setInstallOpen] = useState(false)

    if (!user) {
        return null
    }

    return (
        <div className="dropdown" ref={rootRef}>
            <button
                type="button"
                className="btn btn-link p-0 border-0 d-flex align-items-center gap-2 text-decoration-none"
                aria-expanded={open}
                aria-haspopup="menu"
                aria-label={t('userMenu.open')}
                onClick={() => setOpen((value) => !value)}
            >
                <UserAvatar name={user.name} src={user.avatar} size={36} />
                <span className="d-none d-sm-inline fw-semibold text-body">{user.name}</span>
                <i className="bi bi-chevron-down small text-ava-muted" />
            </button>

            {/* data-bs-popper="static" applies Bootstrap's CSS-only positioning
                (below the toggle, aligned to the end edge). Clicking an item
                closes the menu. */}
            <ul
                ref={menuRef}
                className={`dropdown-menu dropdown-menu-end user-menu shadow${open ? ' show' : ''}`}
                data-bs-popper="static"
                style={{ minWidth: 300 }}
            >
                <UserMenuProfile user={user} />

                <li><hr className="dropdown-divider" /></li>
                <UserMenuAccounts currentName={user.name} otherAccounts={other_accounts} />

                <li><hr className="dropdown-divider" /></li>
                {installPrompt.available && (
                    <li>
                        <button type="button" className="dropdown-item" onClick={() => setInstallOpen(true)}>
                            <span className="user-menu-icon">
                                <i className="bi bi-download" aria-hidden="true" />
                            </span>
                            {t('install.menu')}
                        </button>
                    </li>
                )}
                <li>
                    <button type="button" className="dropdown-item user-menu-signout" onClick={() => router.post('/logout')}>
                        <span className="user-menu-icon">
                            <i className="bi bi-box-arrow-right" aria-hidden="true" />
                        </span>
                        {t('userMenu.signOutAll')}
                    </button>
                </li>
            </ul>

            {installOpen && <InstallAppDialog onClose={() => setInstallOpen(false)} />}
        </div>
    )
}
