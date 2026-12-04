import { useEffect } from 'react'
import { router } from '@inertiajs/react'

/**
 * Reloads `url` with `params` as the query string 300 ms after they stop changing,
 * keeping page state. Used for search boxes and filter selects on admin lists.
 */
export function useDebouncedVisit(url: string, params: Record<string, string>) {
    const key = JSON.stringify(params)

    useEffect(() => {
        // Rebuild params from `key`: the `params` argument is a new object on every render.
        const query: Record<string, string> = JSON.parse(key)
        const timer = setTimeout(() => {
            router.get(url, query, { preserveState: true, replace: true })
        }, 300)

        return () => clearTimeout(timer)
    }, [url, key])
}
