import { useState, useEffect, useRef, useCallback } from 'react';
import { createPortal } from 'react-dom';
import {
  X,
  Check,
  Copy,
  Share2,
  ExternalLink,
  AlertCircle,
} from 'lucide-react';

function WhatsAppIcon({ className = 'h-5 w-5' }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className={className}>
      <path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38c1.45.79 3.08 1.21 4.74 1.21 5.46 0 9.91-4.45 9.91-9.91 0-2.65-1.03-5.14-2.9-7.01A9.816 9.816 0 0 0 12.04 2Zm5.78 14.02c-.24.68-1.42 1.3-1.95 1.38-.5.08-1.13.11-1.82-.11-.42-.13-.96-.31-1.65-.61-2.9-1.25-4.79-4.18-4.94-4.38-.14-.2-1.18-1.57-1.18-3 0-1.43.75-2.13 1.01-2.42.27-.29.58-.36.78-.36.19 0 .39 0 .56.01.18.01.42-.07.66.5.24.58.83 2.02.9 2.17.07.14.12.31.02.51-.09.19-.14.31-.29.48-.14.17-.31.38-.44.51-.14.14-.3.3-.13.59.17.29.75 1.24 1.62 2.01 1.11.99 2.05 1.3 2.34 1.44.29.15.46.12.63-.07.17-.2.73-.85.92-1.14.19-.29.39-.24.66-.14.27.1 1.7.8 1.99.95.29.14.48.22.56.34.07.12.07.7-.17 1.38Z" />
    </svg>
  );
}

function FacebookIcon({ className = 'h-5 w-5' }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className={className}>
      <path d="M13.5 22v-8.2h2.76l.41-3.2H13.5V8.56c0-.93.26-1.56 1.59-1.56h1.7V4.14c-.3-.04-1.3-.14-2.48-.14-2.45 0-4.13 1.5-4.13 4.24v2.36H7.4v3.2h2.78V22h3.32Z" />
    </svg>
  );
}

function XIcon({ className = 'h-5 w-5' }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className={className}>
      <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
    </svg>
  );
}

function TelegramIcon({ className = 'h-5 w-5' }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className={className}>
      <path d="M20.665 3.717 2.935 10.554c-1.21.486-1.203 1.161-.222 1.462l4.552 1.42 10.532-6.645c.498-.303.953-.14.579.192l-8.533 7.701h-.002l.002.001-.314 4.692c.46 0 .663-.211.921-.46l2.211-2.15 4.599 3.397c.848.467 1.457.227 1.668-.785l3.019-14.228c.309-1.239-.473-1.8-1.282-1.434Z" />
    </svg>
  );
}

function InstagramIcon({ className = 'h-5 w-5' }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={className}>
      <rect x="2.5" y="2.5" width="19" height="19" rx="5.5" />
      <circle cx="12" cy="12" r="4.25" />
      <circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" />
    </svg>
  );
}

async function copyToClipboard(text) {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fallback below
  }

  try {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(ta);
    return ok;
  } catch {
    return false;
  }
}

function prefersReducedMotion() {
  if (typeof window === 'undefined') return false;
  if (document.documentElement.getAttribute('data-reduced-motion') === 'true') {
    return true;
  }
  return Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches);
}

const FOCUSABLE_SELECTOR =
  'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])';

export default function ShareModal({
  isOpen,
  onClose,
  url,
  title = 'Decide Nepal',
  text = '',
  kind = 'poll',
  onShareComplete,
}) {
  const [rendered, setRendered] = useState(isOpen);
  const [closing, setClosing] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [igToast, setIgToast] = useState(false);
  const [copyError, setCopyError] = useState('');

  const dialogRef = useRef(null);
  const closeBtnRef = useRef(null);
  const previousFocusRef = useRef(null);
  const closeTimerRef = useRef(null);
  const copyTimerRef = useRef(null);
  const igTimerRef = useRef(null);

  const canNativeShare =
    typeof navigator !== 'undefined' && typeof navigator.share === 'function';

  const shareText = text?.trim() || title;
  const whatsappText = `${shareText}\n${url}`;

  const finishClose = useCallback(() => {
    setRendered(false);
    setClosing(false);
    setCopiedLink(false);
    setIgToast(false);
    setCopyError('');
    if (previousFocusRef.current && typeof previousFocusRef.current.focus === 'function') {
      previousFocusRef.current.focus();
    }
    previousFocusRef.current = null;
  }, []);

  const requestClose = useCallback(() => {
    onClose?.();
  }, [onClose]);

  useEffect(() => {
    if (isOpen) {
      if (closeTimerRef.current) clearTimeout(closeTimerRef.current);
      previousFocusRef.current = document.activeElement;
      setRendered(true);
      setClosing(false);
      setCopiedLink(false);
      setIgToast(false);
      setCopyError('');
    } else if (rendered) {
      if (prefersReducedMotion()) {
        finishClose();
      } else {
        setClosing(true);
        closeTimerRef.current = setTimeout(finishClose, 150);
      }
    }
  }, [isOpen, rendered, finishClose]);

  useEffect(() => {
    return () => {
      if (closeTimerRef.current) clearTimeout(closeTimerRef.current);
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
      if (igTimerRef.current) clearTimeout(igTimerRef.current);
    };
  }, []);

  // Body scroll lock, initial focus, Escape close, and focus trap
  useEffect(() => {
    if (!rendered || closing) return;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const focusFrame = requestAnimationFrame(() => {
      closeBtnRef.current?.focus();
    });

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        requestClose();
        return;
      }

      if (e.key === 'Tab' && dialogRef.current) {
        const focusables = dialogRef.current.querySelectorAll(FOCUSABLE_SELECTOR);
        if (!focusables.length) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey) {
          if (document.activeElement === first || !dialogRef.current.contains(document.activeElement)) {
            e.preventDefault();
            last.focus();
          }
        } else if (document.activeElement === last || !dialogRef.current.contains(document.activeElement)) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      cancelAnimationFrame(focusFrame);
      document.body.style.overflow = prevOverflow;
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [rendered, closing, requestClose]);

  if (!rendered) return null;

  const handleExternalShare = (channel, shareUrl) => {
    setCopyError('');
    window.open(shareUrl, '_blank', 'noopener,noreferrer');
    onShareComplete?.(channel);
  };

  const handleInstagramShare = async () => {
    setCopyError('');
    const ok = await copyToClipboard(url);
    if (ok) {
      setIgToast(true);
      setCopiedLink(false);
      if (igTimerRef.current) clearTimeout(igTimerRef.current);
      igTimerRef.current = setTimeout(() => setIgToast(false), 6000);
      onShareComplete?.('instagram');
    } else {
      setCopyError('Could not copy link automatically. Please select and copy the URL below.');
    }
  };

  const handleCopyLink = async () => {
    setCopyError('');
    const ok = await copyToClipboard(url);
    if (ok) {
      setCopiedLink(true);
      setIgToast(false);
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
      copyTimerRef.current = setTimeout(() => setCopiedLink(false), 2400);
      onShareComplete?.('copy');
    } else {
      setCopyError('Could not copy link automatically. Please select and copy the URL below.');
    }
  };

  const handleNativeShare = async () => {
    if (!canNativeShare) return;
    setCopyError('');
    try {
      await navigator.share({
        title,
        text: shareText,
        url,
      });
      onShareComplete?.('native');
      requestClose();
    } catch (err) {
      if (err?.name === 'AbortError') {
        // User canceled native share sheet — do not increment share count or show error
        return;
      }
      setCopyError('Native share could not be completed. Try copying the link instead.');
    }
  };

  const socialItems = [
    {
      id: 'whatsapp',
      label: 'WhatsApp',
      icon: WhatsAppIcon,
      iconBg: 'bg-emerald-500/12 text-emerald-600 dark:bg-emerald-500/20 dark:text-emerald-300',
      onClick: () =>
        handleExternalShare(
          'whatsapp',
          `https://wa.me/?text=${encodeURIComponent(whatsappText)}`
        ),
    },
    {
      id: 'facebook',
      label: 'Facebook',
      icon: FacebookIcon,
      iconBg: 'bg-[#526FF0]/12 text-[#526FF0] dark:bg-[#526FF0]/22 dark:text-[#9CB0FF]',
      onClick: () =>
        handleExternalShare(
          'facebook',
          `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`
        ),
    },
    {
      id: 'x',
      label: 'X',
      icon: XIcon,
      iconBg: 'bg-[#101F3A]/10 text-[#101F3A] dark:bg-slate-700/80 dark:text-slate-100',
      onClick: () =>
        handleExternalShare(
          'x',
          `https://x.com/intent/tweet?url=${encodeURIComponent(url)}&text=${encodeURIComponent(shareText)}`
        ),
    },
    {
      id: 'telegram',
      label: 'Telegram',
      icon: TelegramIcon,
      iconBg: 'bg-sky-500/12 text-sky-600 dark:bg-sky-500/20 dark:text-sky-300',
      onClick: () =>
        handleExternalShare(
          'telegram',
          `https://t.me/share/url?url=${encodeURIComponent(url)}&text=${encodeURIComponent(shareText)}`
        ),
    },
    {
      id: 'instagram',
      label: 'Instagram',
      icon: InstagramIcon,
      iconBg: 'bg-[#E33B55]/12 text-[#E33B55] dark:bg-[#E33B55]/20 dark:text-[#FF7A90]',
      onClick: handleInstagramShare,
    },
  ];

  const modalTitle = kind === 'post' ? 'Share post' : 'Share poll';

  const content = (
    <div
      className={`fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-4 bg-[#101F3A]/60 backdrop-blur-[2px] ${
        closing ? 'dn-backdrop-surface-exit' : 'dn-backdrop-surface'
      }`}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) requestClose();
      }}
      role="presentation"
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="dn-share-modal-title"
        onClick={(e) => e.stopPropagation()}
        className={`w-full sm:max-w-md rounded-t-3xl sm:rounded-2xl border border-slate-200/90 dark:border-slate-700/80 bg-white dark:bg-[#121D33] text-[#101F3A] dark:text-slate-100 overflow-hidden ${
          closing
            ? 'dn-sheet-surface-exit sm:dn-modal-surface-exit'
            : 'dn-sheet-surface sm:dn-modal-surface'
        }`}
      >
        {/* Mobile grab handle */}
        <div className="sm:hidden flex justify-center pt-2.5 pb-1" aria-hidden="true">
          <span className="h-1 w-10 rounded-full bg-slate-300 dark:bg-slate-600" />
        </div>

        {/* Header */}
        <div className="flex items-center justify-between gap-3 px-5 pt-3 sm:pt-4 pb-3 border-b border-slate-200/80 dark:border-slate-700/70">
          <div className="min-w-0">
            <h2
              id="dn-share-modal-title"
              className="text-base font-extrabold text-[#101F3A] dark:text-white tracking-tight"
            >
              {modalTitle}
            </h2>
            {shareText && (
              <p className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">
                {shareText}
              </p>
            )}
          </div>
          <button
            ref={closeBtnRef}
            type="button"
            onClick={requestClose}
            className="min-h-[44px] min-w-[44px] -mr-2 rounded-full inline-flex items-center justify-center text-slate-500 hover:text-[#101F3A] dark:text-slate-400 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors dn-focus-ring"
            aria-label="Close share dialog"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <div className="px-5 pt-4 pb-[calc(1.25rem+env(safe-area-inset-bottom,0px))] sm:pb-5 space-y-4">
          {/* Social options grid */}
          <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
            {socialItems.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={item.onClick}
                  className="min-h-[74px] min-w-[44px] flex flex-col items-center justify-center gap-1.5 rounded-2xl border border-transparent hover:border-slate-200 dark:hover:border-slate-700 hover:bg-[#F2F4F8] dark:hover:bg-[#192845] px-2 py-2.5 transition-colors dn-tactile-btn dn-focus-ring"
                >
                  <span
                    className={`h-11 w-11 rounded-full inline-flex items-center justify-center ${item.iconBg}`}
                  >
                    <Icon className="h-5 w-5" />
                  </span>
                  <span className="text-[11.5px] font-semibold text-[#101F3A] dark:text-slate-200">
                    {item.label}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Instagram guidance toast + optional Open Instagram shortcut */}
          {igToast && (
            <div
              role="status"
              aria-live="polite"
              className="rounded-xl border border-[#E33B55]/30 bg-[#E33B55]/[0.07] dark:bg-[#E33B55]/15 px-3.5 py-3 space-y-2.5"
            >
              <div className="flex items-start gap-2 text-xs font-medium text-[#101F3A] dark:text-slate-100">
                <Check className="h-4 w-4 shrink-0 text-[#E33B55] mt-0.5" />
                <span>
                  Link copied — paste into an Instagram Story Link sticker or DM
                </span>
              </div>
              <a
                href="https://www.instagram.com/"
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[44px] w-full inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#E33B55] hover:bg-[#C92B45] text-white text-xs font-semibold px-3.5 py-2 transition-colors dn-tactile-btn dn-focus-ring"
              >
                <InstagramIcon className="h-4 w-4" />
                <span>Open Instagram</span>
                <ExternalLink className="h-3.5 w-3.5 opacity-90" />
              </a>
            </div>
          )}

          {/* Copy Link row */}
          <div className="space-y-2">
            <label htmlFor="dn-share-url-input" className="sr-only">
              Share link
            </label>
            <div className="flex items-center gap-2 rounded-2xl border border-slate-200 dark:border-slate-700 bg-[#F2F4F8] dark:bg-[#0E172A] p-1.5 pl-3">
              <input
                id="dn-share-url-input"
                type="text"
                readOnly
                value={url}
                onFocus={(e) => e.target.select()}
                className="min-w-0 flex-1 bg-transparent border-0 text-xs font-medium text-slate-700 dark:text-slate-200 focus:outline-none truncate"
              />
              <button
                type="button"
                onClick={handleCopyLink}
                className={`min-h-[44px] shrink-0 inline-flex items-center justify-center gap-1.5 rounded-xl px-3.5 text-xs font-semibold transition-colors dn-tactile-btn dn-focus-ring ${
                  copiedLink
                    ? 'bg-emerald-600 text-white'
                    : 'bg-[#101F3A] hover:bg-[#1B3159] dark:bg-[#526FF0] dark:hover:bg-[#3F5DE0] text-white'
                }`}
              >
                {copiedLink ? (
                  <>
                    <Check className="h-4 w-4" />
                    <span>Copied!</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-4 w-4" />
                    <span>Copy Link</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Native Share (shown only when navigator.share is supported) */}
          {canNativeShare && (
            <button
              type="button"
              onClick={handleNativeShare}
              className="min-h-[44px] w-full inline-flex items-center justify-center gap-2 rounded-xl border border-[#526FF0]/35 bg-[#526FF0]/[0.08] hover:bg-[#526FF0]/15 dark:bg-[#526FF0]/18 dark:hover:bg-[#526FF0]/28 text-[#101F3A] dark:text-[#C5D1FF] text-sm font-semibold px-4 py-2.5 transition-colors dn-tactile-btn dn-focus-ring"
            >
              <Share2 className="h-4 w-4 text-[#526FF0] dark:text-[#8CA3FF]" />
              <span>More apps / Native Share</span>
            </button>
          )}

          {copyError && (
            <div role="alert" className="dn-alert-error">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{copyError}</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );

  return createPortal(content, document.body);
}
