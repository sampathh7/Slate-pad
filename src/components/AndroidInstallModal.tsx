import React, { useState } from 'react';
import {
  X,
  Download,
  Smartphone,
  Check,
  Copy,
  Terminal,
  Package,
  Share,
  MoreVertical,
  Info,
  Tablet,
} from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface AndroidInstallModalProps {
  isOpen: boolean;
  onClose: () => void;
  channel?: string;
  onNotify?: (text: string, type?: 'info' | 'success' | 'error') => void;
}

const SHARED_APP_URL =
  'https://ais-pre-dns2rtxn5qnckpgu3tdhvm-874832289667.asia-southeast1.run.app';
const MANIFEST_URL = `${SHARED_APP_URL}/manifest.json`;
const BUBBLEWRAP_COMMANDS = `npm install -g @bubblewrap/cli
bubblewrap init --manifest=${MANIFEST_URL}
bubblewrap build`;

export default function AndroidInstallModal({
  isOpen,
  onClose,
  channel = 'slate-1',
  onNotify,
}: AndroidInstallModalProps) {
  const { isInstallable, isInstalled, isIOS, isAndroid, install } =
    usePWAInstall();
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'instant' | 'apk'>('instant');
  const [installing, setInstalling] = useState(false);

  if (!isOpen) return null;

  const padUrl = `${SHARED_APP_URL}/?mode=pad&channel=${encodeURIComponent(
    channel
  )}`;

  const handleCopy = async (id: string, value: string, label: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedId(id);
      onNotify?.(`Copied ${label} to clipboard.`, 'success');
      window.setTimeout(() => {
        setCopiedId((prev) => (prev === id ? null : prev));
      }, 2000);
    } catch {
      onNotify?.('Could not copy automatically. Please select and copy manually.', 'error');
    }
  };

  const handleInstallClick = async () => {
    setInstalling(true);
    try {
      const outcome = await install();
      if (outcome === 'accepted') {
        onNotify?.('Slate - Practice Pad installed on your device!', 'success');
        onClose();
      } else if (outcome === 'dismissed') {
        onNotify?.('Install canceled. You can install anytime from this menu.', 'info');
      } else {
        onNotify?.('Follow the quick Chrome or Safari steps below to install.', 'info');
      }
    } finally {
      setInstalling(false);
    }
  };

  return (
    <div
      id="androidInstallModalBackdrop"
      className="fixed inset-0 z-[110] bg-black/70 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        id="androidInstallModal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="androidInstallModalTitle"
        className="w-full max-w-2xl max-h-[90vh] flex flex-col rounded-2xl bg-[#14231C] border border-[#F5F1E6]/15 shadow-2xl text-[#F5F1E6] overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 py-4 bg-[#182821] border-b border-[#F5F1E6]/10 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-[#213A30] border border-[#E8C468]/30 flex items-center justify-center shrink-0">
              <Smartphone className="w-5 h-5 text-[#E8C468]" />
            </div>
            <div className="min-w-0">
              <h2
                id="androidInstallModalTitle"
                className="text-base font-bold text-[#F5F1E6] truncate"
              >
                Install on Android &amp; Build APK
              </h2>
              <p className="text-xs text-[#F5F1E6]/65 truncate">
                Full-screen app install or package your own signed .apk
              </p>
            </div>
          </div>
          <button
            id="closeAndroidInstallModalBtn"
            type="button"
            onClick={onClose}
            aria-label="Close install dialog"
            className="p-2 rounded-xl text-[#F5F1E6]/70 hover:text-white hover:bg-[#213A30] transition-colors shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Honest Transparency Note */}
        <div className="mx-5 mt-4 p-3 rounded-xl bg-[#213A30]/70 border border-[#E8C468]/25 flex items-start gap-2.5 shrink-0">
          <Info className="w-4 h-4 text-[#E8C468] shrink-0 mt-0.5" />
          <p className="text-xs text-[#F5F1E6]/85 leading-relaxed">
            This is a web app, so a compiled binary <span className="font-mono text-[#E8C468]">.apk</span> cannot be built inside this browser session.
            Install it directly in one tap as a full-screen Android app, or use the copyable{' '}
            <span className="font-semibold text-white">PWABuilder</span> /{' '}
            <span className="font-semibold text-white">Bubblewrap</span> steps to generate a real signed{' '}
            <span className="font-mono text-[#E8C468]">.apk</span> from your live app URL.
          </p>
        </div>

        {/* Mode Switch Tabs */}
        <div className="px-5 pt-4 flex gap-2 shrink-0">
          <button
            id="installTabInstantBtn"
            type="button"
            onClick={() => setActiveTab('instant')}
            className={`flex-1 px-3 py-2 rounded-xl text-xs font-semibold flex items-center justify-center gap-2 border transition-colors ${
              activeTab === 'instant'
                ? 'bg-[#E8C468] text-[#14231C] border-[#E8C468]'
                : 'bg-[#182821] text-[#F5F1E6]/80 border-[#F5F1E6]/10 hover:bg-[#213A30]'
            }`}
          >
            <Download className="w-3.5 h-3.5" />
            <span>Instant Install (Recommended)</span>
          </button>
          <button
            id="installTabApkBtn"
            type="button"
            onClick={() => setActiveTab('apk')}
            className={`flex-1 px-3 py-2 rounded-xl text-xs font-semibold flex items-center justify-center gap-2 border transition-colors ${
              activeTab === 'apk'
                ? 'bg-[#E8C468] text-[#14231C] border-[#E8C468]'
                : 'bg-[#182821] text-[#F5F1E6]/80 border-[#F5F1E6]/10 hover:bg-[#213A30]'
            }`}
          >
            <Package className="w-3.5 h-3.5" />
            <span>Build Real .APK File</span>
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
          {activeTab === 'instant' ? (
            <>
              {/* One-Tap Install Card */}
              <div className="p-4 rounded-2xl bg-[#182821] border border-[#F5F1E6]/10 space-y-3">
                <div className="flex items-center justify-between gap-3 flex-wrap">
                  <div className="flex items-center gap-3 min-w-0">
                    <img
                      src="/pwa-192x192.png"
                      alt="Slate app icon"
                      className="w-12 h-12 rounded-xl shrink-0"
                    />
                    <div className="min-w-0">
                      <div className="text-sm font-bold text-[#F5F1E6]">
                        Slate - Practice Pad
                      </div>
                      <div className="text-xs text-[#F5F1E6]/65">
                        Offline-ready chalkboard with app icon &amp; full-screen mode
                      </div>
                    </div>
                  </div>

                  {isInstalled ? (
                    <div className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#8FBF8A]/15 border border-[#8FBF8A]/40 text-[#8FBF8A] text-xs font-semibold">
                      <Check className="w-4 h-4" />
                      <span>Already Installed</span>
                    </div>
                  ) : isInstallable ? (
                    <button
                      id="pwaOneTapInstallBtn"
                      type="button"
                      disabled={installing}
                      onClick={handleInstallClick}
                      className="px-4 py-2.5 rounded-xl bg-[#8FBF8A] hover:bg-[#9FD09A] text-[#14231C] text-xs font-bold flex items-center gap-2 transition-colors disabled:opacity-60"
                    >
                      <Download className="w-4 h-4" />
                      <span>{installing ? 'Opening...' : 'Install App'}</span>
                    </button>
                  ) : (
                    <span className="text-[11px] font-medium text-[#81D4FA]">
                      Use browser menu steps below
                    </span>
                  )}
                </div>

                {!isInstalled && !isInstallable && (
                  <p className="text-xs text-[#F5F1E6]/70 leading-relaxed pt-1 border-t border-[#F5F1E6]/10">
                    One-tap install appears automatically when you open the live shared link directly in Chrome or Edge on Android or desktop (outside preview frames).
                  </p>
                )}
              </div>

              {/* Manual Instructions */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div
                  className={`p-3.5 rounded-xl bg-[#182821] border space-y-2 ${
                    isAndroid ? 'border-[#8FBF8A]/40' : 'border-[#F5F1E6]/10'
                  }`}
                >
                  <div className="flex items-center gap-2 text-xs font-bold text-[#F5F1E6]">
                    <MoreVertical className="w-3.5 h-3.5 text-[#8FBF8A]" />
                    <span>Android Chrome</span>
                  </div>
                  <ol className="text-xs text-[#F5F1E6]/75 space-y-1.5 list-decimal list-inside leading-relaxed">
                    <li>Open the app link in Chrome on your phone or tablet.</li>
                    <li>Tap the <span className="text-white font-semibold">⋮</span> menu in the top-right corner.</li>
                    <li>Tap <span className="text-white font-semibold">Install app</span> (or <span className="text-white font-semibold">Add to Home screen</span>).</li>
                    <li>Confirm to launch full-screen like a native app.</li>
                  </ol>
                </div>

                <div
                  className={`p-3.5 rounded-xl bg-[#182821] border space-y-2 ${
                    isIOS ? 'border-[#81D4FA]/40' : 'border-[#F5F1E6]/10'
                  }`}
                >
                  <div className="flex items-center gap-2 text-xs font-bold text-[#F5F1E6]">
                    <Share className="w-3.5 h-3.5 text-[#81D4FA]" />
                    <span>iPhone / iPad Safari</span>
                  </div>
                  <ol className="text-xs text-[#F5F1E6]/75 space-y-1.5 list-decimal list-inside leading-relaxed">
                    <li>Open the app link in Safari.</li>
                    <li>Tap the <span className="text-white font-semibold">Share</span> icon at the bottom or top.</li>
                    <li>Scroll down and tap <span className="text-white font-semibold">Add to Home Screen</span>.</li>
                    <li>Tap <span className="text-white font-semibold">Add</span> to place Slate on your Home Screen.</li>
                  </ol>
                </div>
              </div>

              {/* Old Android Tablet Wireless Pad Tip */}
              <div className="p-3.5 rounded-xl bg-[#182821] border border-[#81D4FA]/25 space-y-2.5">
                <div className="flex items-center gap-2 text-xs font-bold text-[#81D4FA]">
                  <Tablet className="w-3.5 h-3.5" />
                  <span>Pin Wireless Pad Mode on an Old Android Tablet</span>
                </div>
                <p className="text-xs text-[#F5F1E6]/75 leading-relaxed">
                  Open this link directly on your old tablet, then tap <span className="text-white font-semibold">Add to Home screen</span> to turn it into a dedicated drawing pad icon for channel <span className="font-mono text-[#E8C468]">{channel}</span>.
                </p>
                <div className="flex items-center gap-2">
                  <code className="flex-1 px-2.5 py-2 rounded-lg bg-[#14231C] border border-[#F5F1E6]/10 text-[11px] font-mono text-[#F5F1E6]/90 truncate">
                    {padUrl}
                  </code>
                  <button
                    id="copyPadModeUrlBtn"
                    type="button"
                    onClick={() => handleCopy('pad-url', padUrl, 'Tablet Pad URL')}
                    className="px-3 py-2 rounded-lg bg-[#213A30] hover:bg-[#2A473B] text-xs font-semibold text-[#F5F1E6] flex items-center gap-1.5 shrink-0 transition-colors"
                  >
                    {copiedId === 'pad-url' ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-[#8FBF8A]" />
                        <span>Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span>Copy</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            </>
          ) : (
            <>
              {/* Shared URL copy box */}
              <div className="p-3.5 rounded-xl bg-[#182821] border border-[#F5F1E6]/10 space-y-2">
                <div className="text-xs font-bold text-[#F5F1E6]">
                  Live App URL (Ready for APK Packaging)
                </div>
                <div className="flex items-center gap-2">
                  <code className="flex-1 px-2.5 py-2 rounded-lg bg-[#14231C] border border-[#F5F1E6]/10 text-[11px] font-mono text-[#E8C468] truncate">
                    {SHARED_APP_URL}
                  </code>
                  <button
                    id="copySharedAppUrlBtn"
                    type="button"
                    onClick={() => handleCopy('app-url', SHARED_APP_URL, 'App URL')}
                    className="px-3 py-2 rounded-lg bg-[#213A30] hover:bg-[#2A473B] text-xs font-semibold text-[#F5F1E6] flex items-center gap-1.5 shrink-0 transition-colors"
                  >
                    {copiedId === 'app-url' ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-[#8FBF8A]" />
                        <span>Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span>Copy</span>
                      </>
                    )}
                  </button>
                </div>
              </div>

              {/* Method A: PWABuilder (No Code) */}
              <div className="p-4 rounded-xl bg-[#182821] border border-[#8FBF8A]/30 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs font-bold text-[#8FBF8A]">
                    <Package className="w-4 h-4" />
                    <span>Method 1: PWABuilder (Easiest &mdash; No Coding)</span>
                  </div>
                  <span className="text-[11px] text-[#F5F1E6]/60 font-mono">
                    pwabuilder.com
                  </span>
                </div>
                <ol className="text-xs text-[#F5F1E6]/80 space-y-1.5 list-decimal list-inside leading-relaxed">
                  <li>Click <span className="text-white font-semibold">Copy</span> next to the Live App URL above.</li>
                  <li>Open <span className="font-mono text-[#81D4FA]">https://www.pwabuilder.com</span> in a new browser tab.</li>
                  <li>Paste the URL and click <span className="text-white font-semibold">Start</span>. Slate&apos;s manifest and PNG icons are already configured.</li>
                  <li>Choose <span className="text-white font-semibold">Package for Stores &rarr; Android</span>.</li>
                  <li>Pick <span className="text-white font-semibold">Generate Package</span> to download a ZIP containing your installable <span className="font-mono text-[#E8C468]">.apk</span> file and signing key.</li>
                </ol>
              </div>

              {/* Method B: Bubblewrap CLI */}
              <div className="p-4 rounded-xl bg-[#182821] border border-[#F5F1E6]/10 space-y-2.5">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <div className="flex items-center gap-2 text-xs font-bold text-[#81D4FA]">
                    <Terminal className="w-4 h-4" />
                    <span>Method 2: Bubblewrap CLI (Google Trusted Web Activity)</span>
                  </div>
                  <button
                    id="copyBubblewrapCmdsBtn"
                    type="button"
                    onClick={() =>
                      handleCopy('bubblewrap', BUBBLEWRAP_COMMANDS, 'Bubblewrap commands')
                    }
                    className="px-2.5 py-1.5 rounded-lg bg-[#213A30] hover:bg-[#2A473B] text-[11px] font-semibold text-[#F5F1E6] flex items-center gap-1.5 transition-colors"
                  >
                    {copiedId === 'bubblewrap' ? (
                      <>
                        <Check className="w-3 h-3 text-[#8FBF8A]" />
                        <span>Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3 h-3" />
                        <span>Copy Commands</span>
                      </>
                    )}
                  </button>
                </div>
                <p className="text-xs text-[#F5F1E6]/70">
                  Run these commands on your computer (requires Node.js; Bubblewrap downloads the Android SDK/JDK on first build and outputs <span className="font-mono text-[#E8C468]">app-release-signed.apk</span>).
                </p>
                <pre className="p-3 rounded-lg bg-[#14231C] border border-[#F5F1E6]/10 text-[11px] font-mono text-[#F5F1E6]/90 overflow-x-auto leading-relaxed">
{BUBBLEWRAP_COMMANDS}
                </pre>
              </div>
            </>
          )}
        </div>

        {/* Footer */}
        <div className="px-5 py-3 bg-[#182821] border-t border-[#F5F1E6]/10 flex items-center justify-between gap-2 shrink-0">
          <span className="text-[11px] text-[#F5F1E6]/60">
            Manifest: <code className="text-[#F5F1E6]/85">/manifest.json</code>
          </span>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 rounded-xl bg-[#213A30] hover:bg-[#2A473B] text-xs font-semibold text-[#F5F1E6] transition-colors"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
