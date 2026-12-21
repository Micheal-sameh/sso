import type { ReactNode } from 'react'

interface StatTilesProps {
    tiles: { label: string; value: ReactNode }[]
    /** Bootstrap column classes for each tile. */
    colClassName?: string
    /** One slim bordered strip with the numbers inline, instead of a row of tall tiles. */
    compact?: boolean
}

/** A row of headline number tiles shown above an admin list. */
export default function StatTiles({ tiles, colClassName = 'col-6 col-md-4', compact = false }: StatTilesProps) {
    if (compact) {
        return (
            <dl className="stat-strip">
                {tiles.map((tile) => (
                    <div key={tile.label} className="stat-strip-item">
                        <dt>{tile.label}</dt>
                        <dd>{tile.value}</dd>
                    </div>
                ))}
            </dl>
        )
    }

    return (
        <div className="row g-3 mb-4">
            {tiles.map((tile) => (
                <div key={tile.label} className={colClassName}>
                    <div className="stat-tile">
                        <p className="stat-tile-label mb-2">{tile.label}</p>
                        <p className="stat-tile-value mb-0">{tile.value}</p>
                    </div>
                </div>
            ))}
        </div>
    )
}
