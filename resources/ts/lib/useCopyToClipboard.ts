import { useState } from 'react'

/**
 * Copies text to the clipboard and remembers what was copied for two seconds, so a
 * button can show a "copied" state. `key` tells several copy buttons apart (e.g. a
 * row id); a single button can leave it out. Rejects when the clipboard is unavailable.
 */
export function useCopyToClipboard<TKey = boolean>() {
    const [copiedKey, setCopiedKey] = useState<TKey | null>(null)

    const copy = async (text: string, key: TKey = true as TKey) => {
        await navigator.clipboard.writeText(text)
        setCopiedKey(key)
        window.setTimeout(() => setCopiedKey((current) => (current === key ? null : current)), 2000)
    }

    const isCopied = (key: TKey = true as TKey) => copiedKey === key

    return { copy, isCopied }
}
