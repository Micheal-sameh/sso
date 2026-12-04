import type { ReactNode } from 'react'
import { usePage } from '@inertiajs/react'
import type { SharedProps } from '@/types'

interface PostFormProps {
    action: string
    /** Hidden inputs sent after the CSRF token, in this order. */
    fields?: Record<string, string | number>
    className?: string
    children: ReactNode
}

/**
 * A plain browser POST form (a full navigation, not Inertia/XHR) carrying the
 * CSRF token and the given hidden fields.
 */
export default function PostForm({ action, fields = {}, className, children }: PostFormProps) {
    const { csrf_token } = usePage<SharedProps>().props

    return (
        <form method="POST" action={action} className={className}>
            <input type="hidden" name="_token" value={csrf_token} />
            {Object.entries(fields).map(([name, value]) => (
                <input key={name} type="hidden" name={name} value={value} />
            ))}
            {children}
        </form>
    )
}
