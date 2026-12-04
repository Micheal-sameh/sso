import { useState } from 'react'
import { useDebouncedVisit } from './useDebouncedVisit'

/** Filter values for an admin list, reloading `url` (debounced) whenever one changes. */
export function useDebouncedFilters<TFilters extends { [K in keyof TFilters]: string }>(url: string, initial: TFilters) {
    const [values, setValues] = useState(initial)

    useDebouncedVisit(url, { ...values })

    const setFilter = (key: keyof TFilters, value: string) => setValues((current) => ({ ...current, [key]: value }))

    return { values, setFilter }
}
