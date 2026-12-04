import { useEffect } from 'react'
import { router } from '@inertiajs/react'

/**
 * Reloads `url` with `params` as the query string 300 ms after they stop changing,
 * keeping page state. Used for search boxes and filter selects on admin lists.
 */
export function useDebouncedVisit(url: string, params: Record<string, string>) {
    const key = JSON.stringify(params)

    useEffect(() => {
        const timer = setTimeout(() => {
            router.get(url, params, { preserveState: true, replace: true })
        }, 300)

        return () => clearTimeout(timer)
        // `key` stands in for `params`, which is a new object on every render.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [url, key])
}
