import { router } from '@inertiajs/react'
import { useTranslation } from 'react-i18next'
import type { PaginatedData } from '@/types'

interface PaginationProps {
    pagination: Pick<PaginatedData<unknown>, 'links' | 'current_page' | 'last_page'>
}

const FIRST_BLOCK_SIZE = 4
const SIBLING_COUNT = 3

function urlForPage(links: PaginatedData<unknown>['links'], page: number): string | null {
    const sample = links.find((link) => link.url !== null)
    if (!sample?.url) {
        return null
    }

    const url = new URL(sample.url, window.location.origin)
    url.searchParams.set('page', String(page))
    return url.toString()
}

/**
 * Laravel's prev/next labels carry HTML entities (`&laquo; Previous`). Decode
 * them to plain text so React escapes the result instead of injecting HTML.
 * DOMParser documents are inert: scripts and event handlers never run.
 */
function labelText(label: string): string {
    return new DOMParser().parseFromString(label, 'text/html').body.textContent ?? ''
}

/** Previous/next button content: a chevron, plus the word from sm up (the button keeps its name through aria-label). */
function ArrowLabel({ direction }: { direction: 'previous' | 'next' }) {
    const { t } = useTranslation('common')
    const text = t(`pagination.${direction}`)
    const icon = <i className={`bi bi-chevron-${direction === 'previous' ? 'left' : 'right'} page-arrow`} aria-hidden="true" />

    return direction === 'previous' ? (
        <>
            {icon}
            <span className="d-none d-sm-inline ms-1">{text}</span>
        </>
    ) : (
        <>
            <span className="d-none d-sm-inline me-1">{text}</span>
            {icon}
        </>
    )
}

function visit(url: string | null) {
    if (!url) {
        return
    }

    router.visit(url, { preserveState: true, preserveScroll: true })
}

/**
 * Laravel labels are unique per page (prev, next, page numbers) except the
 * "..." gaps, which can appear twice; key those by the label they follow.
 */
function linkKeys(links: PaginatedData<unknown>['links']): string[] {
    return links.map((link, i) => (link.label === '...' ? `gap-after-${links[i - 1]?.label}` : link.label))
}

/** Full link list straight from Laravel's own paginator windowing. */
function DesktopPagination({ links }: { links: PaginatedData<unknown>['links'] }) {
    const { t } = useTranslation('common')
    const keyed = linkKeys(links).map((key, i) => ({ key, link: links[i] }))

    return (
        <nav aria-label={t('pagination.ariaLabel')} className="pagination-scroll d-none d-lg-block">
            <ul className="pagination flex-nowrap mb-0">
                {keyed.map(({ key, link }, i) => {
                    const arrow = i === 0 ? 'previous' : i === keyed.length - 1 ? 'next' : null

                    return (
                        <li key={key} className={`page-item ${link.active ? 'active' : ''} ${!link.url ? 'disabled' : ''}`}>
                            <button
                                type="button"
                                className="page-link"
                                disabled={!link.url}
                                aria-label={arrow ? t(`pagination.${arrow}`) : undefined}
                                aria-current={link.active ? 'page' : undefined}
                                onClick={() => visit(link.url)}
                            >
                                {arrow ? <ArrowLabel direction={arrow} /> : labelText(link.label)}
                            </button>
                        </li>
                    )
                })}
            </ul>
        </nav>
    )
}

/** Condensed 1-4 … current±3 window, sized to fit small screens. */
function MobilePagination({
    links,
    currentPage,
    lastPage,
}: {
    links: PaginatedData<unknown>['links']
    currentPage: number
    lastPage: number
}) {
    const { t } = useTranslation('common')

    const previous = links[0]
    const next = links[links.length - 1]

    const firstBlock: number[] = []
    for (let page = 1; page <= Math.min(FIRST_BLOCK_SIZE, lastPage); page++) {
        firstBlock.push(page)
    }

    const windowStart = Math.max(1, currentPage - SIBLING_COUNT)
    const windowEnd = Math.min(lastPage, currentPage + SIBLING_COUNT)
    const currentBlock: number[] = []
    for (let page = windowStart; page <= windowEnd; page++) {
        if (!firstBlock.includes(page)) {
            currentBlock.push(page)
        }
    }

    const hasGap = currentBlock.length > 0 && currentBlock[0] > firstBlock[firstBlock.length - 1] + 1
    const pages: (number | 'gap')[] = [...firstBlock, ...(hasGap ? (['gap'] as const) : []), ...currentBlock]

    return (
        <nav aria-label={t('pagination.ariaLabel')} className="pagination-scroll d-lg-none">
            <ul className="pagination flex-nowrap mb-0">
                <li className={`page-item ${!previous.url ? 'disabled' : ''}`}>
                    <button
                        type="button"
                        className="page-link"
                        disabled={!previous.url}
                        aria-label={t('pagination.previous')}
                        onClick={() => visit(previous.url)}
                    >
                        <ArrowLabel direction="previous" />
                    </button>
                </li>
                {pages.map((page) =>
                    page === 'gap' ? (
                        <li key="gap" className="page-item disabled">
                            <span className="page-link">…</span>
                        </li>
                    ) : (
                        <li key={page} className={`page-item ${page === currentPage ? 'active' : ''}`}>
                            <button type="button" className="page-link" aria-current={page === currentPage ? 'page' : undefined} onClick={() => visit(urlForPage(links, page))}>
                                {page}
                            </button>
                        </li>
                    ),
                )}
                <li className={`page-item ${!next.url ? 'disabled' : ''}`}>
                    <button
                        type="button"
                        className="page-link"
                        disabled={!next.url}
                        aria-label={t('pagination.next')}
                        onClick={() => visit(next.url)}
                    >
                        <ArrowLabel direction="next" />
                    </button>
                </li>
            </ul>
        </nav>
    )
}

export default function Pagination({ pagination }: PaginationProps) {
    const { links, current_page: currentPage, last_page: lastPage } = pagination

    if (lastPage <= 1) {
        return null
    }

    return (
        <>
            <MobilePagination links={links} currentPage={currentPage} lastPage={lastPage} />
            <DesktopPagination links={links} />
        </>
    )
}
