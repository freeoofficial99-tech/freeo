'use client';

import { useState } from 'react';
import { Share2, Copy, Check, MessageCircle } from 'lucide-react';

interface ShareButtonProps {
  item: {
    title: string;
    condition: string;
    locality: string;
  };
  itemId: string;
  className?: string;
}

export default function ShareButton({ item, itemId, className = '' }: ShareButtonProps) {
  const [showMenu, setShowMenu] = useState(false);
  const [copied, setCopied] = useState(false);

  const url = typeof window !== 'undefined'
    ? `${window.location.origin}/item/${itemId}`
    : '';

  const shareText = `Giving away for FREE on freeO: ${item.title} (${item.condition}) in ${item.locality}. Check it out: ${url}`;

  const handleNativeShare = async () => {
    // Always show our custom menu instead of native share
    // This ensures "Copy Link" button copies only the URL
    setShowMenu(!showMenu);
  };

  const handleWhatsAppShare = () => {
    const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(shareText)}`;
    window.open(whatsappUrl, '_blank');
    setShowMenu(false);
  };

  const handleCopyLink = async () => {
    try {
      // Ensure we're only copying the URL, nothing else
      const cleanUrl = url.trim();
      await navigator.clipboard.writeText(cleanUrl);
      setCopied(true);
      setTimeout(() => {
        setCopied(false);
        setShowMenu(false);
      }, 2000);
    } catch (err) {
      console.error('Failed to copy:', err);
      // Fallback for older browsers
      const textArea = document.createElement('textarea');
      textArea.value = url.trim();
      textArea.style.position = 'fixed';
      textArea.style.left = '-999999px';
      document.body.appendChild(textArea);
      textArea.focus();
      textArea.select();
      try {
        document.execCommand('copy');
      } catch (error) {
        console.error('Fallback copy failed:', error);
      }
      document.body.removeChild(textArea);
      setCopied(true);
      setTimeout(() => {
        setCopied(false);
        setShowMenu(false);
      }, 2000);
    }
  };

  return (
    <div className="relative">
      <button
        onClick={handleNativeShare}
        className={`flex items-center gap-2 px-4 py-2 bg-white border-2 border-primary text-primary rounded-lg hover:bg-hero transition-colors font-medium ${className}`}
      >
        <Share2 size={18} />
        <span>Share</span>
      </button>

      {/* Share Menu Popover (for desktop/unsupported browsers) */}
      {showMenu && (
        <>
          {/* Backdrop */}
          <div
            className="fixed inset-0 z-40"
            onClick={() => setShowMenu(false)}
          />

          {/* Menu */}
          <div className="absolute right-0 mt-2 w-64 bg-white rounded-lg shadow-lg border border-border py-2 z-50">
            {/* WhatsApp */}
            <button
              onClick={handleWhatsAppShare}
              className="w-full text-left px-4 py-3 hover:bg-background flex items-center gap-3 text-text-primary transition-colors"
            >
              <MessageCircle size={20} className="text-green-600" />
              <span className="font-medium">Share on WhatsApp</span>
            </button>

            {/* Copy Link */}
            <button
              onClick={handleCopyLink}
              className="w-full text-left px-4 py-3 hover:bg-background flex items-center gap-3 text-text-primary transition-colors"
            >
              {copied ? (
                <>
                  <Check size={20} className="text-green-600" />
                  <span className="font-medium text-green-600">Link copied!</span>
                </>
              ) : (
                <>
                  <Copy size={20} className="text-text-muted" />
                  <span className="font-medium">Copy Link</span>
                </>
              )}
            </button>
          </div>
        </>
      )}
    </div>
  );
}
