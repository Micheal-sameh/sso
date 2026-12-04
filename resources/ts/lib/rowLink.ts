/**
 * Clickable list rows and cards without a fake button around them.
 *
 * Mark the row (a `<tr>` or a record card) with `data-row-link-host` and its
 * primary control (a real link or button inside it) with `data-row-link`.
 * Keyboard and screen-reader users reach that control directly; a mouse click
 * anywhere else on the row is forwarded to it. Clicks on the row's other
 * controls, or inside an element marked `data-row-ignore`, are left alone.
 */

/** Spread on a clickable row or card. */
export const rowLinkHost = { 'data-row-link-host': '' } as const

/** Spread on the row's primary link or button. */
export const rowLink = { 'data-row-link': '' } as const

/** Spread on a part of the row whose empty space should not open the row, such as its actions. */
export const rowIgnore = { 'data-row-ignore': '' } as const

const CONTROLS = 'a, button, input, select, textarea, label, summary, [role="button"], [data-row-ignore]'

export function forwardRowClick(event: MouseEvent) {
    if (event.defaultPrevented || event.button !== 0 || !(event.target instanceof Element)) return

    const row = event.target.closest('[data-row-link-host]')
    if (!row) return

    const control = event.target.closest(CONTROLS)
    if (control && row.contains(control)) return

    // Selecting text in a row should not open it.
    if (window.getSelection()?.toString()) return

    const link = row.querySelector<HTMLElement>('[data-row-link]')
    if (!link) return

    link.dispatchEvent(
        new MouseEvent('click', {
            bubbles: true,
            cancelable: true,
            ctrlKey: event.ctrlKey,
            metaKey: event.metaKey,
            shiftKey: event.shiftKey,
            altKey: event.altKey,
        }),
    )
}

/** Installs the forwarding once for the whole app. */
export function initRowLinks() {
    document.addEventListener('click', forwardRowClick)
}
