import { useState } from 'react'

/** Open/closed state for a modal, panel or similar toggleable element. */
export function useDisclosure(initial = false) {
    const [isOpen, setIsOpen] = useState(initial)

    return {
        isOpen,
        open: () => setIsOpen(true),
        close: () => setIsOpen(false),
    }
}
