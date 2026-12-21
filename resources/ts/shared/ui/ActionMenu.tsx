import { useEffect, useRef, useState } from 'react'
import type { CSSProperties } from 'react'
import { useTranslation } from 'react-i18next'
import { useDropdown } from '@/lib/useDropdown'

export interface ActionMenuItem {
    label: string
    icon?: string
    onClick: () => void
    disabled?: boolean
    title?: string
    danger?: boolean
}

interface ActionMenuProps {
    items: ActionMenuItem[]
    /**
     * Show the first item as a labelled button and put the rest in a "more" menu
     * with their names written out, instead of a row of unlabelled icons.
     */
    collapse?: boolean
}

/** Row actions for the admin tables: inline icon buttons (label as tooltip), or a primary button plus a "more" menu. */
export default function ActionMenu({ items, collapse = false }: ActionMenuProps) {
    if (collapse && items.length > 1) {
        return <PrimaryWithMenu primary={items[0]} more={items.slice(1)} />
    }

    return (
        <div className="action-icons" role="group">
            {items.map((item) => (
                <button
                    key={item.label}
                    type="button"
                    className={`action-icon-btn ${item.danger ? 'is-danger' : ''}`}
                    disabled={item.disabled}
                    title={item.title ?? item.label}
                    aria-label={item.label}
                    onClick={item.onClick}
                >
                    <i className={`bi ${item.icon ?? 'bi-circle'}`} />
                </button>
            ))}
        </div>
    )
}

function PrimaryWithMenu({ primary, more }: { primary: ActionMenuItem; more: ActionMenuItem[] }) {
    const { t } = useTranslation('common')
    const { open, setOpen, rootRef, menuRef } = useDropdown()
    const toggleRef = useRef<HTMLButtonElement>(null)
    const [position, setPosition] = useState<CSSProperties>({})

    // The tables scroll sideways inside a clipping box, so the menu is placed against the viewport instead of inside it.
    const toggle = () => {
        if (!open && toggleRef.current) {
            const rect = toggleRef.current.getBoundingClientRect()
            // Open upwards when there is no room below (about 48px per item).
            const flip = window.innerHeight - rect.bottom < more.length * 48 + 24
            const rtl = document.documentElement.dir === 'rtl'
            setPosition({
                position: 'fixed',
                ...(flip ? { bottom: window.innerHeight - rect.top + 6 } : { top: rect.bottom + 6 }),
                ...(rtl ? { left: rect.left, right: 'auto' } : { right: window.innerWidth - rect.right, left: 'auto' }),
            })
        }
        setOpen((value) => !value)
    }

    useEffect(() => {
        if (!open) return undefined
        const close = () => setOpen(false)
        window.addEventListener('scroll', close, true)
        window.addEventListener('resize', close)

        return () => {
            window.removeEventListener('scroll', close, true)
            window.removeEventListener('resize', close)
        }
    }, [open, setOpen])

    return (
        <div className="action-split" ref={rootRef}>
            <button type="button" className="btn btn-sm btn-outline-primary action-primary" disabled={primary.disabled} title={primary.title} onClick={primary.onClick}>
                {primary.icon && <i className={`bi ${primary.icon}`} aria-hidden="true" />}
                {primary.label}
            </button>
            <button
                ref={toggleRef}
                type="button"
                className="action-icon-btn"
                aria-haspopup="menu"
                aria-expanded={open}
                aria-label={t('actions.more')}
                title={t('actions.more')}
                onClick={toggle}
            >
                <i className="bi bi-three-dots" aria-hidden="true" />
            </button>
            <ul ref={menuRef} role="menu" className={`dropdown-menu action-menu shadow${open ? ' show' : ''}`} style={position}>
                {more.map((item) => (
                    <li key={item.label} role="none">
                        <button
                            type="button"
                            role="menuitem"
                            className={`dropdown-item${item.danger ? ' text-danger' : ''}`}
                            disabled={item.disabled}
                            title={item.title}
                            onClick={item.onClick}
                        >
                            <i className={`bi ${item.icon ?? 'bi-circle'}`} aria-hidden="true" />
                            {item.label}
                        </button>
                    </li>
                ))}
            </ul>
        </div>
    )
}
