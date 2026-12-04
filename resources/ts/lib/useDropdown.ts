import { useEffect, useRef, useState } from 'react'

/**
 * Open/closed state for a dropdown that closes on a pointer down outside its
 * root element or on Escape. Attach `rootRef` to the element wrapping the
 * toggle and the menu.
 */
export function useDropdown() {
    const [open, setOpen] = useState(false)
    const rootRef = useRef<HTMLDivElement>(null)

    useEffect(() => {
        if (!open) return
        const onPointerDown = (event: PointerEvent) => {
            if (!rootRef.current?.contains(event.target as Node)) setOpen(false)
        }
        const onKeyDown = (event: KeyboardEvent) => {
            if (event.key === 'Escape') setOpen(false)
        }
        document.addEventListener('pointerdown', onPointerDown)
        document.addEventListener('keydown', onKeyDown)
        return () => {
            document.removeEventListener('pointerdown', onPointerDown)
            document.removeEventListener('keydown', onKeyDown)
        }
    }, [open])

    return { open, setOpen, rootRef }
}
