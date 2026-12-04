import { useState } from 'react'
import { router } from '@inertiajs/react'
import { useTranslation } from 'react-i18next'
import { useCopyToClipboard } from '@/lib/useCopyToClipboard'
import { whatsAppUrl } from '@/lib/whatsapp'
import type { BirthdayUser } from './types'

interface BirthdayDates {
    /** The range end, or null for a single day. */
    to: string | null
    today: string
}

/** The birthdays page's date / range navigation and its WhatsApp and copy-message actions. */
export function useBirthdays({ to, today }: BirthdayDates) {
    const { t } = useTranslation('admin')
    const [rangeMode, setRangeMode] = useState(to !== null)
    const clipboard = useCopyToClipboard<number>()

    const visit = (from: string, until: string | null) => {
        const params: Record<string, string> = {}

        if (from !== today || until) {
            params.date = from
        }

        if (until) {
            params.to = until
        }

        router.get('/admin/birthdays', params, { preserveState: true, preserveScroll: true })
    }

    const messageFor = (user: BirthdayUser) => user.wish_message ?? t('birthdays.wishWhatsAppMessage', { name: user.name })

    // Opens the user's WhatsApp chat with the message prefilled; without a saved phone,
    // WhatsApp opens with the message and lets the admin pick the contact.
    const sendWhatsApp = (user: BirthdayUser) => {
        window.open(whatsAppUrl(user.phone, messageFor(user)), '_blank', 'noopener,noreferrer')
    }

    const copyMessage = (user: BirthdayUser) => {
        const message = messageFor(user)

        clipboard.copy(message, user.id).catch(() => window.prompt(t('birthdays.copyPrompt'), message))
    }

    return { rangeMode, setRangeMode, visit, sendWhatsApp, copyMessage, isCopied: clipboard.isCopied }
}
