import { describe, expect, it } from 'vitest'
import { whatsAppUrl } from './whatsapp'

describe('whatsAppUrl', () => {
    it('keeps only the digits of the phone number', () => {
        expect(whatsAppUrl('+20 (100) 123-4567')).toBe('https://wa.me/201001234567')
    })

    it('URL-encodes the prefilled message', () => {
        expect(whatsAppUrl('201001234567', 'Happy birthday & best wishes!')).toBe(
            'https://wa.me/201001234567?text=Happy%20birthday%20%26%20best%20wishes!',
        )
    })

    it('copes with a missing phone', () => {
        expect(whatsAppUrl(null)).toBe('https://wa.me/')
    })
})
