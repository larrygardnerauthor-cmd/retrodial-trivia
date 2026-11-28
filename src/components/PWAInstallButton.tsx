import {Download, Share, Smartphone, WifiOff} from 'lucide-react';
import {useState} from 'react';
import {SHOWS_MANIFEST} from '../data/shows';
import {useOnlineStatus} from '../hooks/useOnlineStatus';
import {usePWAInstall} from '../hooks/usePWAInstall';

export function PWAInstallButton() {
  const {isInstallable, isInstalled, isIOS, install} = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={() => void install()}
        className="inline-flex min-h-[40px] cursor-pointer items-center justify-center gap-1.5 rounded-lg border-2 border-[#ffcf70] bg-[#e59a1a] px-3 py-1.5 text-xs sm:text-sm font-extrabold text-[#1e1204] shadow-[0_2px_0_#140b05] transition hover:bg-[#f2aa2c] active:translate-y-[1px]"
      >
        <Download className="h-4 w-4 shrink-0" />
        <span>Install App</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className="inline-flex min-h-[40px] cursor-pointer items-center justify-center gap-1.5 rounded-lg border-2 border-[#d4aa4d] bg-[#362010] px-3 py-1.5 text-xs sm:text-sm font-extrabold text-[#ffdf94] transition hover:bg-[#492c17]"
        >
          <Smartphone className="h-4 w-4 shrink-0" />
          <span>Install on iOS</span>
        </button>

        {showIOSGuide && (
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Install Classic 70's TV Trivia on iPhone or iPad"
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#120a04]/85 p-4"
          >
            <div className="w-full max-w-sm rounded-2xl border-4 border-[#2b1a0e] bg-[#fffcf4] p-5 text-left text-[#1a1008] shadow-2xl">
              <div className="font-mono-retro mb-1 text-xs font-bold uppercase tracking-wider text-[#9e4716]">
                KRD-70 Mobile Broadcast
              </div>
              <h3 className="font-display m-0 text-xl font-black text-[#1a1008]">
                Add to Home Screen
              </h3>
              <p className="mt-2.5 text-sm leading-relaxed text-[#36271b]">
                Play offline and protect your daily streak directly from your iPhone or iPad home
                screen:
              </p>
              <ol className="mt-2.5 space-y-1.5 pl-5 text-sm font-bold text-[#24140a]">
                <li>
                  Tap the <Share className="mx-0.5 inline h-4 w-4 text-[#c94816]" />{' '}
                  <strong>Share</strong> button in Safari&apos;s toolbar.
                </li>
                <li>
                  Scroll down and tap <strong>Add to Home Screen</strong>.
                </li>
              </ol>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="mt-4 min-h-[44px] w-full cursor-pointer rounded-lg border-2 border-[#2b1a0e] bg-[#c94816] py-2 text-sm font-extrabold text-white hover:bg-[#a8380d]"
              >
                Got It
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
}

export function OfflineIndicator() {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div
      role="status"
      className="fixed top-2.5 right-2.5 z-50 inline-flex items-center gap-2 rounded-lg border-2 border-[#ffd166] bg-[#24140a] px-3 py-1.5 font-mono-retro text-xs font-bold text-[#ffd166] shadow-lg"
    >
      <WifiOff className="h-3.5 w-3.5 shrink-0" />
      <span>OFFLINE MODE &middot; {SHOWS_MANIFEST.length * 25} QUESTIONS CACHED</span>
    </div>
  );
}
