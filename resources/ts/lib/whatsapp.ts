/** A wa.me link to the phone's chat, with the message prefilled when one is given. */
export function whatsAppUrl(phone: string | null | undefined, message?: string): string {
    const phoneDigits = phone?.replace(/\D/g, '') ?? ''

    return message === undefined ? `https://wa.me/${phoneDigits}` : `https://wa.me/${phoneDigits}?text=${encodeURIComponent(message)}`
}
