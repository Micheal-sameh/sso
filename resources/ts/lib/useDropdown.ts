import { useEffect, useRef, useState } from 'react'

/**
 * Open/closed state for a dropdown that closes on a pointer down outside its
 * root element, on Escape, or when a link or button inside its menu is
 * activated (by mouse or keyboard). Attach `rootRef` to the element wrapping
 * the toggle and the menu, and `menuRef` to the menu.
 */
export function useDropdown() {
    const [open, setOpen] = useState(false)
    const rootRef = useRef<HTMLDivElement>(null)
    const menuRef = useRef<HTMLUListElement>(null)

    useEffect(() => {
        if (!open) return
        const menu = menuRef.current
        const onPointerDown = (event: PointerEvent) => {
            if (!rootRef.current?.contains(event.target as Node)) setOpen(false)
        }
        const onKeyDown = (event: KeyboardEvent) => {
            if (event.key === 'Escape') setOpen(false)
        }
        const onMenuClick = (event: MouseEvent) => {
            if ((event.target as HTMLElement).closest('a, button')) setOpen(false)
        }
        document.addEventListener('pointerdown', onPointerDown)
        document.addEventListener('keydown', onKeyDown)
        menu?.addEventListener('click', onMenuClick)
        return () => {
            document.removeEventListener('pointerdown', onPointerDown)
            document.removeEventListener('keydown', onKeyDown)
            menu?.removeEventListener('click', onMenuClick)
        }
    }, [open])

    return { open, setOpen, rootRef, menuRef }
}
