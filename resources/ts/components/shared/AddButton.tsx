interface AddButtonProps {
    label: string
    onClick: () => void
}

/** The "+" button in an admin page header; the label is hidden on the smallest screens. */
export default function AddButton({ label, onClick }: AddButtonProps) {
    return (
        <button type="button" className="btn btn-primary btn-sm" onClick={onClick}>
            <i className="bi bi-plus-lg" />
            <span className="d-none d-sm-inline ms-1">{label}</span>
        </button>
    )
}
