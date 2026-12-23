interface ListSearchProps {
    value: string
    onChange: (value: string) => void
    placeholder: string
    /** Accessible name; the placeholder is not read as a label by every screen reader. */
    label: string
}

/** The search box above an admin list, styled like the Users list's one. */
export default function ListSearch({ value, onChange, placeholder, label }: ListSearchProps) {
    return (
        <div className="search-field mb-3">
            <i className="bi bi-search" aria-hidden="true" />
            <input
                type="search"
                className="form-control"
                aria-label={label}
                placeholder={placeholder}
                value={value}
                onChange={(e) => onChange(e.target.value)}
            />
        </div>
    )
}
