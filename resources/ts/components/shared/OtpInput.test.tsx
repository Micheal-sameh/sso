import { useState } from 'react'
import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import OtpInput from './OtpInput'

function ControlledOtp({ onChange }: { onChange?: (value: string) => void }) {
    const [value, setValue] = useState('')

    return (
        <OtpInput
            value={value}
            onChange={(next) => {
                setValue(next)
                onChange?.(next)
            }}
        />
    )
}

describe('OtpInput', () => {
    it('renders one box per digit', () => {
        render(<OtpInput value="" onChange={() => {}} length={4} />)

        expect(screen.getAllByRole('textbox')).toHaveLength(4)
    })

    it('moves to the next box as digits are typed', async () => {
        const user = userEvent.setup()
        const onChange = vi.fn()
        render(<ControlledOtp onChange={onChange} />)
        const boxes = screen.getAllByRole('textbox')

        await user.click(boxes[0])
        await user.keyboard('123')

        expect(onChange).toHaveBeenLastCalledWith('123')
        expect(boxes[3]).toHaveFocus()
    })

    it('ignores non-digit keys', async () => {
        const user = userEvent.setup()
        const onChange = vi.fn()
        render(<ControlledOtp onChange={onChange} />)
        const boxes = screen.getAllByRole('textbox')

        await user.click(boxes[0])
        await user.keyboard('a')

        expect(boxes[0]).toHaveValue('')
        expect(boxes[0]).toHaveFocus()
    })

    it('goes back a box on Backspace in an empty box', async () => {
        const user = userEvent.setup()
        render(<ControlledOtp />)
        const boxes = screen.getAllByRole('textbox')

        await user.click(boxes[0])
        await user.keyboard('1')
        expect(boxes[1]).toHaveFocus()

        await user.keyboard('{Backspace}')
        expect(boxes[0]).toHaveFocus()
    })

    it('fills every box from a pasted code, dropping non-digits', () => {
        const onChange = vi.fn()
        render(<OtpInput value="" onChange={onChange} />)

        fireEvent.paste(screen.getAllByRole('textbox')[0], {
            clipboardData: { getData: () => '12-34 5678' },
        })

        expect(onChange).toHaveBeenCalledWith('123456')
    })
})
