import '@testing-library/jest-dom/vitest'
import { cleanup } from '@testing-library/react'
import { afterEach, beforeAll } from 'vitest'
import { loadLocale } from '@/i18n'

// Components render real English strings, so tests can query by visible text.
beforeAll(async () => {
    await loadLocale('en')
})

afterEach(() => {
    cleanup()
})
