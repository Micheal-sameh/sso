import { afterEach, describe, expect, it, vi } from 'vitest'
import { calculateAge, formatDateDMY, isBirthdayToday, parseDateDMY } from './date'

describe('formatDateDMY', () => {
    it('turns an ISO date into dd-mm-yyyy', () => {
        expect(formatDateDMY('2001-03-09')).toBe('09-03-2001')
    })

    it('returns null for empty input', () => {
        expect(formatDateDMY(null)).toBeNull()
        expect(formatDateDMY(undefined)).toBeNull()
        expect(formatDateDMY('')).toBeNull()
    })

    it('passes through values that are not a full date', () => {
        expect(formatDateDMY('2001-03')).toBe('2001-03')
    })
})

describe('parseDateDMY', () => {
    it('turns dd-mm-yyyy into ISO', () => {
        expect(parseDateDMY(' 09-03-2001 ')).toBe('2001-03-09')
    })

    it('returns null while the value is still incomplete', () => {
        expect(parseDateDMY('09-03-20')).toBeNull()
        expect(parseDateDMY('9-3-2001')).toBeNull()
    })
})

describe('calculateAge', () => {
    it('counts the birthday itself as a completed year', () => {
        expect(calculateAge('2000-06-15', '2020-06-15')).toBe(20)
    })

    it('does not count a birthday that has not happened yet this year', () => {
        expect(calculateAge('2000-06-15', '2020-06-14')).toBe(19)
        expect(calculateAge('2000-06-15', '2020-05-30')).toBe(19)
    })

    it('returns null for missing or malformed dates', () => {
        expect(calculateAge(null)).toBeNull()
        expect(calculateAge('not-a-date')).toBeNull()
    })
})

describe('isBirthdayToday', () => {
    afterEach(() => {
        vi.useRealTimers()
    })

    it('matches on month and day, ignoring the year', () => {
        vi.useFakeTimers()
        vi.setSystemTime(new Date(2026, 11, 4))

        expect(isBirthdayToday('1990-12-04')).toBe(true)
        expect(isBirthdayToday('1990-12-05')).toBe(false)
        expect(isBirthdayToday(null)).toBe(false)
    })
})
