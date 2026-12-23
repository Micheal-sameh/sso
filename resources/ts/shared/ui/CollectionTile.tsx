import type { ReactNode } from 'react'
import ActionMenu, { type ActionMenuItem } from '@/shared/ui/ActionMenu'
import { rowIgnore, rowLink, rowLinkHost } from '@/lib/rowLink'

interface CollectionTileProps {
    icon: string
    name: string
    /** Short form of the name, shown as a chip beside the counters. */
    abbreviation?: string | null
    description: string | null
    /** Counters or chips shown in the footer, beside the open button. */
    facts: ReactNode
    openLabel: string
    onOpen: () => void
    menu: ActionMenuItem[]
}

/** A named collection (group, service) as a card: icon, name, description, counters and the way in. The whole card opens it. */
export default function CollectionTile({ icon, name, abbreviation, description, facts, openLabel, onOpen, menu }: CollectionTileProps) {

    return (
        <article className="collection-tile cursor-pointer" {...rowLinkHost}>
            <header className="collection-tile-head">
                <span className="icon-tile icon-tile-sm" aria-hidden="true">
                    <i className={`bi ${icon}`} />
                </span>
                <h3 className="collection-tile-name text-truncate">{name}</h3>
                <span {...rowIgnore}>
                    <ActionMenu items={menu} />
                </span>
            </header>

            {description && <p className="collection-tile-desc">{description}</p>}
            <div className="collection-tile-facts">
                {abbreviation && (
                    <span className="role-chip fw-bold" dir="auto">
                        {abbreviation}
                    </span>
                )}
                {facts}
            </div>

            <footer className="collection-tile-foot">
                <button type="button" className="btn btn-sm btn-primary" onClick={onOpen} {...rowLink}>
                    {openLabel}
                    <i className="bi bi-arrow-right ms-1" aria-hidden="true" />
                </button>
            </footer>
        </article>
    )
}
