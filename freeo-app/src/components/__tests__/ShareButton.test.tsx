// Tests for ShareButton component
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import ShareButton from '../ShareButton';
import '@testing-library/jest-dom';

// Mock clipboard API
Object.assign(navigator, {
  clipboard: {
    writeText: jest.fn(() => Promise.resolve()),
  },
});

describe('ShareButton Component', () => {
  const mockItem = {
    title: 'Test Item',
    condition: 'Good',
    locality: 'Test Location',
  };
  const mockItemId = 'abc123';

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('should render share button', () => {
    render(<ShareButton item={mockItem} itemId={mockItemId} />);
    const button = screen.getByRole('button', { name: /share/i });
    expect(button).toBeInTheDocument();
  });

  it('should show menu when share button is clicked', () => {
    render(<ShareButton item={mockItem} itemId={mockItemId} />);
    const shareButton = screen.getByRole('button', { name: /share/i });

    fireEvent.click(shareButton);

    expect(screen.getByText('Share on WhatsApp')).toBeInTheDocument();
    expect(screen.getByText('Copy Link')).toBeInTheDocument();
  });

  it('should hide menu when clicking outside', () => {
    render(<ShareButton item={mockItem} itemId={mockItemId} />);
    const shareButton = screen.getByRole('button', { name: /share/i });

    // Open menu
    fireEvent.click(shareButton);
    expect(screen.getByText('Copy Link')).toBeInTheDocument();

    // Click backdrop
    const backdrop = document.querySelector('.fixed.inset-0');
    fireEvent.click(backdrop!);

    // Menu should be hidden
    expect(screen.queryByText('Copy Link')).not.toBeInTheDocument();
  });

  it('should copy URL to clipboard when Copy Link is clicked', async () => {
    render(<ShareButton item={mockItem} itemId={mockItemId} />);

    // Open menu
    fireEvent.click(screen.getByRole('button', { name: /share/i }));

    // Click Copy Link
    const copyButton = screen.getByText('Copy Link');
    fireEvent.click(copyButton);

    // Check clipboard was called with correct URL
    await waitFor(() => {
      expect(navigator.clipboard.writeText).toHaveBeenCalledWith(
        expect.stringContaining(`/item/${mockItemId}`)
      );
    });

    // Should show success message
    await waitFor(() => {
      expect(screen.getByText('Link copied!')).toBeInTheDocument();
    });
  });

  it('should show success state after copying', async () => {
    render(<ShareButton item={mockItem} itemId={mockItemId} />);

    fireEvent.click(screen.getByRole('button', { name: /share/i }));
    fireEvent.click(screen.getByText('Copy Link'));

    await waitFor(() => {
      expect(screen.getByText('Link copied!')).toBeInTheDocument();
    });
  });

  it('should open WhatsApp with correct share text', () => {
    const originalOpen = window.open;
    window.open = jest.fn();

    render(<ShareButton item={mockItem} itemId={mockItemId} />);

    fireEvent.click(screen.getByRole('button', { name: /share/i }));
    fireEvent.click(screen.getByText('Share on WhatsApp'));

    expect(window.open).toHaveBeenCalledWith(
      expect.stringContaining('https://wa.me/?text='),
      '_blank'
    );

    const callArg = (window.open as jest.Mock).mock.calls[0][0];
    expect(decodeURIComponent(callArg)).toContain(mockItem.title);
    expect(decodeURIComponent(callArg)).toContain(mockItem.condition);
    expect(decodeURIComponent(callArg)).toContain(mockItem.locality);
    expect(decodeURIComponent(callArg)).toContain(mockItemId);

    window.open = originalOpen;
  });

  it('should use short code in URL', () => {
    const shortCode = 'xK9mP2';
    render(<ShareButton item={mockItem} itemId={shortCode} />);

    fireEvent.click(screen.getByRole('button', { name: /share/i }));
    fireEvent.click(screen.getByText('Copy Link'));

    expect(navigator.clipboard.writeText).toHaveBeenCalledWith(
      expect.stringContaining(`/item/${shortCode}`)
    );
  });

  it('should apply custom className', () => {
    const { container } = render(
      <ShareButton item={mockItem} itemId={mockItemId} className="custom-class" />
    );

    const button = container.querySelector('.custom-class');
    expect(button).toBeInTheDocument();
  });

  it('should handle clipboard error gracefully', async () => {
    const consoleError = jest.spyOn(console, 'error').mockImplementation();
    (navigator.clipboard.writeText as jest.Mock).mockRejectedValueOnce(new Error('Clipboard error'));

    // Mock document.execCommand as fallback
    document.execCommand = jest.fn(() => true);

    render(<ShareButton item={mockItem} itemId={mockItemId} />);

    fireEvent.click(screen.getByRole('button', { name: /share/i }));
    fireEvent.click(screen.getByText('Copy Link'));

    await waitFor(() => {
      expect(consoleError).toHaveBeenCalled();
    });

    // Should still show success (fallback worked)
    expect(screen.getByText('Link copied!')).toBeInTheDocument();

    consoleError.mockRestore();
  });
});
