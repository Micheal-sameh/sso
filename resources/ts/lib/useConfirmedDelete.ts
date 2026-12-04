import { router } from '@inertiajs/react'
import { useConfirm } from '@/shared/ui/ConfirmDialog'

interface ConfirmedDeleteOptions<T> {
    /** The URL to send the DELETE request to. */
    url: (item: T) => string
    /** The question shown in the confirm dialog. */
    message: (item: T) => string
    confirmLabel: string
}

/** Asks for confirmation, then sends an Inertia DELETE for the item. */
export function useConfirmedDelete<T>({ url, message, confirmLabel }: ConfirmedDeleteOptions<T>) {
    const confirm = useConfirm()

    return async (item: T) => {
        if (await confirm(message(item), { confirmLabel })) {
            router.delete(url(item))
        }
    }
}
