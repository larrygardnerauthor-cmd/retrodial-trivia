import {useEffect} from 'react';
import {FileText, ShieldCheck, X} from 'lucide-react';

export type LegalDocType = 'privacy' | 'terms';

interface LegalModalProps {
  doc: LegalDocType | null;
  onSwitchDoc: (doc: LegalDocType) => void;
  onClose: () => void;
}

export function LegalModal({doc, onSwitchDoc, onClose}: LegalModalProps) {
  useEffect(() => {
    if (!doc) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [doc, onClose]);

  if (!doc) return null;

  const isPrivacy = doc === 'privacy';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="legal-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#140a04]/80 p-3 sm:p-5 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="flex max-h-[88vh] w-full max-w-[720px] flex-col overflow-hidden rounded-2xl border-[3px] border-[#2d1b0f] bg-[#fffcf4] text-[#22160d] shadow-[0_12px_36px_rgba(0,0,0,0.55)]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Broadcast Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-[#d9c7ab] bg-[#f4ead4] px-4 py-3 sm:px-6">
          <div className="flex items-center gap-2">
            {isPrivacy ? (
              <ShieldCheck className="h-5 w-5 text-[#c94816]" aria-hidden="true" />
            ) : (
              <FileText className="h-5 w-5 text-[#c94816]" aria-hidden="true" />
            )}
            <h2 id="legal-modal-title" className="font-display m-0 text-lg sm:text-xl font-black text-[#1a1008]">
              {isPrivacy ? 'Privacy Policy' : 'Terms of Use'}
            </h2>
          </div>

          <div className="flex items-center gap-2">
            <div className="inline-flex rounded-lg border border-[#bda88a] bg-[#e9dcc4] p-0.5 text-xs font-bold">
              <button
                type="button"
                onClick={() => onSwitchDoc('privacy')}
                className={`cursor-pointer rounded-md px-2.5 py-1 transition ${
                  isPrivacy ? 'bg-[#c94816] text-white' : 'text-[#3d2a1d] hover:bg-[#f7efe0]'
                }`}
              >
                Privacy
              </button>
              <button
                type="button"
                onClick={() => onSwitchDoc('terms')}
                className={`cursor-pointer rounded-md px-2.5 py-1 transition ${
                  !isPrivacy ? 'bg-[#c94816] text-white' : 'text-[#3d2a1d] hover:bg-[#f7efe0]'
                }`}
              >
                Terms
              </button>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close legal information"
              className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-[#3c2a1e] bg-white text-[#22160d] transition hover:bg-[#f5e7ce]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="overflow-y-auto px-4 py-4 sm:px-6 sm:py-5 text-sm leading-relaxed text-[#36271b] space-y-4">
          <p className="m-0 font-mono-retro text-xs font-semibold uppercase tracking-wider text-[#7a4b1f]">
            RetroDial Interactive &bull; retrodialinteractive.com &bull; Effective November 2026
          </p>

          {isPrivacy ? (
            <>
              <section className="space-y-1.5">
                <h3 className="m-0 text-base font-extrabold text-[#1a1008]">1. Overview</h3>
                <p className="m-0">
                  RetroDial Interactive (&ldquo;we,&rdquo; &ldquo;our,&rdquo; or &ldquo;us&rdquo;) operates{' '}
                  <strong>Classic 70&apos;s TV Trivia (KRD-70)</strong> at{' '}
                  <a
                    href="https://retrodialinteractive.com"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-semibold text-[#9e350d] underline"
                  >
                    retrodialinteractive.com
                  </a>
                  . We respect your privacy and do not require you to create an account or submit personal
                  identifying details to play trivia.
                </p>
              </section>

              <section className="space-y-1.5">
                <h3 className="m-0 text-base font-extrabold text-[#1a1008]">2. Local Browser Storage</h3>
                <p className="m-0">
                  Your game score, daily streak, show mastery progress, sound/announcer settings, and saved
                  community notes are stored locally on your device using browser{' '}
                  <code className="rounded bg-[#f0e5d0] px-1 py-0.5 text-xs">localStorage</code>. You can clear
                  this data anytime through your browser settings.
                </p>
              </section>

              <section className="space-y-1.5">
                <h3 className="m-0 text-base font-extrabold text-[#1a1008]">
                  3. Advertising, Cookies &amp; Third-Party Vendors
                </h3>
                <p className="m-0">
                  When display advertising (such as Google AdSense) is enabled on this site, third-party
                  vendors, including Google, may use cookies or similar technologies to serve ads based on your
                  prior visits to this website or other websites.
                </p>
                <p className="m-0">
                  Google&apos;s use of advertising cookies enables it and its partners to serve ads to you
                  based on your visit to this site and/or other sites on the Internet. You may opt out of
                  personalized advertising by visiting{' '}
                  <a
                    href="https://adssettings.google.com"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-semibold text-[#9e350d] underline"
                  >
                    Google Ads Settings
                  </a>{' '}
                  or{' '}
                  <a
                    href="https://www.aboutads.info/choices/"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-semibold text-[#9e350d] underline"
                  >
                    aboutads.info
                  </a>
                  .
                </p>
              </section>

              <section className="space-y-1.5">
                <h3 className="m-0 text-base font-extrabold text-[#1a1008]">
                  4. Amazon Associates Affiliate Links
                </h3>
                <p className="m-0">
                  RetroDial Interactive participates in the Amazon Services LLC Associates Program, an affiliate
                  advertising program designed to provide a means for sites to earn advertising fees by
                  advertising and linking to Amazon.com. When you click an Amazon link, Amazon may set cookies
                  under its own privacy policy to track qualifying purchases.
                </p>
              </section>

              <section className="space-y-1.5">
                <h3 className="m-0 text-base font-extrabold text-[#1a1008]">
                  5. Spoken Announcer &amp; Hosting Logs
                </h3>
                <p className="m-0">
                  When you press a spoken announcer button, only the trivia question or round summary script is
                  sent to our audio synthesis endpoint to generate speech. Standard web hosting logs (such as IP
                  address and user-agent headers) may be processed temporarily by our infrastructure provider
                  (Cloudflare) for security, caching, and abuse prevention.
                </p>
              </section>

              <section className="space-y-1.5">
                <h3 className="m-0 text-base font-extrabold text-[#1a1008]">
                  6. Children&apos;s Privacy &amp; Contact
                </h3>
                <p className="m-0">
                  This site is designed for classic television enthusiasts and is not directed to children
                  under the age of 13. If you have questions about this Privacy Policy, email us at{' '}
                  <a
                    href="mailto:support@retrodialinteractive.com"
                    className="font-semibold text-[#9e350d] underline"
                  >
                    support@retrodialinteractive.com
                  </a>
                  .
                </p>
              </section>
            </>
          ) : (
            <>
              <section className="space-y-1.5">
                <h3 className="m-0 text-base font-extrabold text-[#1a1008]">1. Acceptance of Terms</h3>
                <p className="m-0">
                  By accessing or playing <strong>Classic 70&apos;s TV Trivia (KRD-70)</strong> at{' '}
                  <a
                    href="https://retrodialinteractive.com"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-semibold text-[#9e350d] underline"
                  >
                    retrodialinteractive.com
                  </a>
                  , you agree to these Terms of Use.
                </p>
              </section>

              <section className="space-y-1.5">
                <h3 className="m-0 text-base font-extrabold text-[#1a1008]">
                  2. Entertainment &amp; Independent Fan Trivia
                </h3>
                <p className="m-0">
                  All trivia questions, commentary, and broadcast presentation are provided for entertainment
                  and informational purposes. Classic 1970s television series titles, characters, and networks
                  referenced in trivia questions are the trademarks or copyrights of their respective owners.
                  RetroDial Interactive is an independent trivia experience and is not endorsed by or
                  affiliated with any television studio or network.
                </p>
              </section>

              <section className="space-y-1.5">
                <h3 className="m-0 text-base font-extrabold text-[#1a1008]">
                  3. External Links &amp; Affiliate Offers
                </h3>
                <p className="m-0">
                  The site includes links to third-party websites such as Amazon.com and external advertisers.
                  We are not responsible for the pricing, availability, shipping, or content of third-party
                  sites. As an Amazon Associate, RetroDial Interactive may earn from qualifying purchases.
                </p>
              </section>

              <section className="space-y-1.5">
                <h3 className="m-0 text-base font-extrabold text-[#1a1008]">4. Fair Use &amp; Availability</h3>
                <p className="m-0">
                  You agree not to scrape, automate excessive requests against, or disrupt the site or its
                  spoken announcer audio endpoint. The service is provided &ldquo;as is&rdquo; without
                  warranties of uninterrupted availability.
                </p>
              </section>

              <section className="space-y-1.5">
                <h3 className="m-0 text-base font-extrabold text-[#1a1008]">5. Contact</h3>
                <p className="m-0">
                  Questions or support requests regarding these Terms or any feature on RetroDial Interactive
                  may be sent to{' '}
                  <a
                    href="mailto:support@retrodialinteractive.com"
                    className="font-semibold text-[#9e350d] underline"
                  >
                    support@retrodialinteractive.com
                  </a>
                  .
                </p>
              </section>
            </>
          )}
        </div>

        {/* Footer Action */}
        <div className="flex justify-end border-t border-[#dfd1ba] bg-[#f4ead4] px-4 py-3 sm:px-6">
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
