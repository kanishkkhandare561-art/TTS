import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { KeyRound, X } from 'lucide-react';
import { IS_STATIC_SITE, getApiKey, setApiKey } from '../lib/api';

/** Only shown on the static (GitHub Pages) build, where there is no server holding the key. */
export function ApiKeyButton() {
  const [open, setOpen] = useState(false);
  const [hasKey, setHasKey] = useState(() => !!getApiKey());
  const [draft, setDraft] = useState('');

  useEffect(() => {
    const update = () => setHasKey(!!getApiKey());
    window.addEventListener('auratts-key-changed', update);
    if (!getApiKey()) setOpen(true);
    return () => window.removeEventListener('auratts-key-changed', update);
  }, []);

  if (!IS_STATIC_SITE) return null;

  return (
    <>
      <button
        onClick={() => {
          setDraft(getApiKey());
          setOpen(true);
        }}
        className={`flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-all ${
          hasKey
            ? 'border-emerald-500/40 text-emerald-300 hover:bg-emerald-500/10'
            : 'border-amber-500/50 text-amber-300 hover:bg-amber-500/10'
        }`}
      >
        <KeyRound className="h-3.5 w-3.5" />
        <span>{hasKey ? 'API Key ✓' : 'API Key'}</span>
      </button>

      {open &&
        createPortal(
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 p-4">
          <div className="w-full max-w-md rounded-2xl border border-slate-700 bg-slate-900 p-5 shadow-2xl">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-sm font-bold text-white">Gemini API key</h2>
              <button onClick={() => setOpen(false)} className="text-slate-400 hover:text-white">
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="mb-3 text-xs leading-relaxed text-slate-400">
              This site runs entirely in your browser, so it needs your own Gemini API key to
              generate speech. Get one free at{' '}
              <a
                href="https://aistudio.google.com/apikey"
                target="_blank"
                rel="noreferrer"
                className="text-indigo-300 underline"
              >
                aistudio.google.com/apikey
              </a>
              . The key is stored only in this browser and is sent only to Google.
            </p>
            <input
              type="password"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder="Paste your API key"
              className="mb-3 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 font-mono text-xs text-slate-100 outline-none focus:border-indigo-500"
            />
            <div className="flex justify-end gap-2">
              {hasKey && (
                <button
                  onClick={() => {
                    setApiKey('');
                    setDraft('');
                  }}
                  className="rounded-lg px-3 py-1.5 text-xs text-slate-400 hover:text-red-300"
                >
                  Remove key
                </button>
              )}
              <button
                onClick={() => {
                  setApiKey(draft);
                  setOpen(false);
                }}
                className="rounded-lg bg-indigo-600 px-4 py-1.5 text-xs font-semibold text-white hover:bg-indigo-500"
              >
                Save
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}
    </>
  );
}
