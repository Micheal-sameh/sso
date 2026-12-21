interface AddButtonProps {
    label: string
    onClick: () => void
}

/** The "+" button in an admin page header; on phones it floats bottom-corner as a round "+" so it stays reachable while scrolling. */
export default function AddButton({ label, onClick }: AddButtonProps) {
    return (
        <button type="button" className="btn btn-primary btn-sm add-fab" aria-label={label} onClick={onClick}>
            <i className="bi bi-plus-lg" />
            <span className="add-fab-label ms-1">{label}</span>
        </button>
    )
}
