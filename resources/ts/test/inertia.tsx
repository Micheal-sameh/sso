import { useState } from 'react'
import { vi } from 'vitest'

/**
 * Stand-ins for the parts of @inertiajs/react the components use. Tests wire
 * them up with:
 *
 *   vi.mock('@inertiajs/react', async () => (await import('@/test/inertia')).inertiaMock)
 *
 * and set `pageProps` / inspect `router` and `formPost` per test.
 */
export const pageProps: { current: Record<string, unknown> } = { current: {} }

export const router = {
    get: vi.fn(),
    visit: vi.fn(),
    post: vi.fn(),
    reload: vi.fn(),
    delete: vi.fn(),
}

export const formPost = vi.fn()

function useForm<T extends Record<string, unknown>>(initial: T) {
    const [data, setDataState] = useState<T>(initial)

    return {
        data,
        errors: (pageProps.current.errors ?? {}) as Partial<Record<keyof T, string>>,
        processing: false,
        // Mirrors Inertia's overloads: setData(key, value), setData(data) and setData((prev) => data).
        setData: (keyOrData: keyof T | T | ((prev: T) => T), value?: unknown) =>
            setDataState((prev) => {
                if (typeof keyOrData === 'function') return keyOrData(prev)
                if (typeof keyOrData === 'object') return keyOrData
                return { ...prev, [keyOrData]: value }
            }),
        post: (url: string, options?: unknown) => formPost(url, data, options),
        reset: vi.fn(),
        clearErrors: vi.fn(),
    }
}

export const inertiaMock = {
    router,
    useForm,
    usePage: () => ({ props: pageProps.current }),
    Link: ({ href, children, ...rest }: { href: string; children?: React.ReactNode }) => (
        <a href={href} {...rest}>{children}</a>
    ),
    Head: () => null,
}
