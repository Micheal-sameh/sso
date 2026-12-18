/**
 * Bot trap: an input people never see, so only a script that fills every field
 * touches it. The server (Honeypot middleware) rejects any request where it is
 * not empty. Keep the name in sync with App\\Http\\Middleware\\Honeypot::FIELD.
 */
export const HONEYPOT_FIELD = 'hp_extra'

export default function HoneypotField({ value, onChange }: { value: string; onChange: (value: string) => void }) {
    return (
        <div aria-hidden="true" style={{ position: 'absolute', left: '-9999px', width: 1, height: 1, overflow: 'hidden', opacity: 0 }}>
            <input
                type="text"
                name={HONEYPOT_FIELD}
                tabIndex={-1}
                autoComplete="off"
                value={value}
                onChange={(e) => onChange(e.target.value)}
            />
        </div>
    )
}
