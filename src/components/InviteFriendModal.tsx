import {Check, Copy, QrCode, Share2, Smartphone, X} from 'lucide-react';
import QRCode from 'qrcode';
import {useEffect, useState} from 'react';

const SHARE_URL = 'https://retrodialinteractive.com';

interface InviteFriendModalProps {
  open: boolean;
  onClose: () => void;
}

export function InviteFriendModal({open, onClose}: InviteFriendModalProps) {
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [copiedType, setCopiedType] = useState<'link' | 'invite' | null>(null);
  const [shareNote, setShareNote] = useState('');

  useEffect(() => {
    if (!open) return;
    let active = true;

    QRCode.toDataURL(SHARE_URL, {
      width: 240,
      margin: 2,
      errorCorrectionLevel: 'M',
      color: {
        dark: '#1a1008',
        light: '#fffcf4',
      },
    })
      .then((url) => {
        if (active) setQrDataUrl(url);
      })
      .catch(() => {
        if (active) setQrDataUrl('');
      });

    return () => {
      active = false;
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    setCopiedType(null);
    setShareNote('');
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const inviteMessage = `Play Classic 70's TV Trivia free on your phone or PC! No App Store or Google Play download needed — just open Safari or Chrome and go to ${SHARE_URL}`;

  const copyText = async (text: string, kind: 'link' | 'invite') => {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(text);
        setCopiedType(kind);
        setShareNote(
          kind === 'link'
            ? 'Copied retrodialinteractive.com!'
            : 'Invite message & link copied — paste it in a text!'
        );
        return;
      }
    } catch {
      // Fallback below
    }
    setShareNote(`Share this address: ${SHARE_URL}`);
  };

  const handleNativeShare = async () => {
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({
          title: "Classic 70's TV Trivia | RetroDial Interactive",
          text: "No App Store needed — open this link in Safari or Chrome to play Classic 70's TV Trivia free:",
          url: SHARE_URL,
        });
        setShareNote('Invite sent!');
        return;
      } catch (err) {
        if (err instanceof Error && err.name === 'AbortError') {
          return;
        }
      }
    }
    await copyText(inviteMessage, 'invite');
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="invite-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#140a04]/80 p-3 sm:p-5 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="flex max-h-[90vh] w-full max-w-[500px] flex-col overflow-hidden rounded-2xl border-[3px] border-[#2d1b0f] bg-[#fffcf4] text-[#22160d] shadow-[0_12px_36px_rgba(0,0,0,0.55)]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-2 border-b-2 border-[#d9c7ab] bg-[#f4ead4] px-4 py-3 sm:px-5">
          <div className="flex items-center gap-2">
            <QrCode className="h-5 w-5 text-[#c94816]" aria-hidden="true" />
            <h2
              id="invite-modal-title"
              className="font-display m-0 text-lg sm:text-xl font-black text-[#1a1008]"
            >
              Invite a Friend to Play
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close invite dialog"
            className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-[#3c2a1e] bg-white text-[#22160d] transition hover:bg-[#f5e7ce]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="overflow-y-auto px-4 py-4 sm:px-5 space-y-4">
          <div className="rounded-xl border-2 border-[#9e660c] bg-[#fdf1cc] p-3.5 text-sm leading-relaxed text-[#2b1b0a]">
            <p className="m-0 font-extrabold text-[#784600]">
              Not in the Apple App Store or Google Play Store yet!
            </p>
            <p className="m-0 mt-1">
              Have your friend scan this QR code with their phone camera, or open{' '}
              <strong>Safari</strong> / <strong>Chrome</strong> and type{' '}
              <strong className="underline">retrodialinteractive.com</strong> — then tap{' '}
              <strong>Add to Home Screen</strong> for the phone app.
            </p>
          </div>

          <div className="flex flex-col items-center rounded-xl border-2 border-[#2d1b0f] bg-white p-4 shadow-[0_2px_0_#cbbba3]">
            {qrDataUrl ? (
              <img
                src={qrDataUrl}
                alt="QR code to open Classic 70's TV Trivia at retrodialinteractive.com"
                width={200}
                height={200}
                className="h-48 w-48 rounded-lg border border-[#dfd1ba]"
              />
            ) : (
              <div className="flex h-48 w-48 items-center justify-center rounded-lg border border-dashed border-[#c9b79c] text-xs font-bold text-[#6e5642]">
                Loading QR Code...
              </div>
            )}
            <div className="mt-2.5 inline-flex items-center gap-1.5 rounded-md border border-[#3a2515] bg-[#24140a] px-3 py-1 font-mono-retro text-xs sm:text-sm font-bold text-[#ffd166]">
              <Smartphone className="h-3.5 w-3.5 shrink-0" />
              <span>retrodialinteractive.com</span>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => void handleNativeShare()}
              className="inline-flex min-h-[44px] cursor-pointer items-center justify-center gap-2 rounded-lg border-2 border-[#2b1a0e] bg-[#366830] px-4 py-2 text-sm font-extrabold text-white shadow-[0_2px_0_#2b1a0e] transition hover:bg-[#2a5425]"
            >
              <Share2 className="h-4 w-4 shrink-0" />
              <span>Text / Share Invite</span>
            </button>

            <button
              type="button"
              onClick={() => void copyText(SHARE_URL, 'link')}
              className="inline-flex min-h-[44px] cursor-pointer items-center justify-center gap-2 rounded-lg border-2 border-[#2b1a0e] bg-[#e59a1a] px-4 py-2 text-sm font-extrabold text-[#1e1204] shadow-[0_2px_0_#2b1a0e] transition hover:bg-[#d18a11]"
            >
              {copiedType === 'link' ? (
                <Check className="h-4 w-4 shrink-0" />
              ) : (
                <Copy className="h-4 w-4 shrink-0" />
              )}
              <span>{copiedType === 'link' ? 'Address Copied' : 'Copy Web Address'}</span>
            </button>
          </div>

          {shareNote && (
            <p className="m-0 text-center text-sm font-extrabold text-[#255920]">{shareNote}</p>
          )}
        </div>

        <div className="flex justify-end border-t border-[#dfd1ba] bg-[#f4ead4] px-4 py-3 sm:px-5">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] cursor-pointer rounded-lg border-2 border-[#2b1a0e] bg-[#c94816] px-5 py-1.5 text-sm font-extrabold text-white shadow-[0_2px_0_#2b1a0e] transition hover:bg-[#a8380d]"
          >
            Back to Broadcast
          </button>
        </div>
      </div>
    </div>
  );
}
