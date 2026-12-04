import type { ReactNode } from 'react'

interface StatTilesProps {
    tiles: { label: string; value: ReactNode }[]
    /** Bootstrap column classes for each tile. */
    colClassName?: string
}

/** A row of headline number tiles shown above an admin list. */
export default function StatTiles({ tiles, colClassName = 'col-6 col-md-4' }: StatTilesProps) {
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
