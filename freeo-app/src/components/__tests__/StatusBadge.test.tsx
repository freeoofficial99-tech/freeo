import { render, screen } from '@testing-library/react'
import StatusBadge from '../StatusBadge'
import '@testing-library/jest-dom'

describe('StatusBadge Component', () => {
  it('should render Available status correctly', () => {
    render(<StatusBadge status="available" />)
    const badge = screen.getByText('Available')
    expect(badge).toBeInTheDocument()
  })

  it('should render Reserved status correctly', () => {
    render(<StatusBadge status="reserved" />)
    const badge = screen.getByText('Reserved')
    expect(badge).toBeInTheDocument()
  })

  it('should render Given status correctly', () => {
    render(<StatusBadge status="passed_on" />)
    const badge = screen.getByText('Given')
    expect(badge).toBeInTheDocument()
  })

  it('should render Hidden status correctly', () => {
    render(<StatusBadge status="hidden" />)
    const badge = screen.getByText('Hidden')
    expect(badge).toBeInTheDocument()
  })

  it('should render small size', () => {
    const { container } = render(<StatusBadge status="available" size="sm" />)
    const badge = container.querySelector('.text-xs')
    expect(badge).toBeInTheDocument()
  })

  it('should render default size', () => {
    const { container } = render(<StatusBadge status="available" />)
    const badge = container.firstChild
    expect(badge).toBeInTheDocument()
  })

  it('should have correct base styling classes', () => {
    const { container } = render(<StatusBadge status="available" />)
    const badge = container.firstChild as Element

    expect(badge.className).toContain('inline-flex')
    expect(badge.className).toContain('items-center')
    expect(badge.className).toContain('rounded-full')
    expect(badge.className).toContain('font-medium')
  })
})
