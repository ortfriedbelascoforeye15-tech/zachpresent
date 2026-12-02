import { useEffect, useState, type FormEvent } from 'react';
import { Check, Copy, Download, Lock, LogOut, X } from 'lucide-react';
import { OFFICIAL_REFERRAL_CODES } from '../data/referrals';
import type { ClaimStatus, FullClaimRecord } from '../types/giveaway';
import { buildClaimsCsv } from '../utils/validation';

interface OfficialCodeStat {
  code: string;
  label: string;
  uses: number;
}

interface OrganizerModalProps {
  open: boolean;
  onClose: () => void;
  onStatusUpdated: () => void;
}

export function OrganizerModal({ open, onClose, onStatusUpdated }: OrganizerModalProps) {
  const [configured, setConfigured] = useState<boolean | null>(null);
  const [passcode, setPasscode] = useState('');
  const [authToken, setAuthToken] = useState<string | null>(null);
  const [claims, setClaims] = useState<FullClaimRecord[]>([]);
  const [officialStats, setOfficialStats] = useState<OfficialCodeStat[]>(
    OFFICIAL_REFERRAL_CODES.map((c) => ({ ...c, uses: 0 }))
  );
  const [copiedCode, setCopiedCode] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setError(null);
    fetch('/api/admin/status')
      .then((res) => res.json())
      .then((data: { configured?: boolean }) => {
        setConfigured(Boolean(data.configured));
      })
      .catch(() => setConfigured(false));
  }, [open]);

  const fetchFullClaims = async (token: string) => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/admin/claims', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) {
        if (res.status === 401) {
          setAuthToken(null);
        }
        const errData = (await res.json()) as { error?: string };
        setError(errData.error ?? 'Unable to load claims.');
        return;
      }
      const data = (await res.json()) as {
        claims: FullClaimRecord[];
        officialCodeStats?: OfficialCodeStat[];
      };
      setClaims(data.claims);
      if (Array.isArray(data.officialCodeStats)) {
        setOfficialStats(data.officialCodeStats);
      }
    } catch {
      setError('Network error loading organizer list.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (open && authToken) {
      fetchFullClaims(authToken);
    }
  }, [open, authToken]);

  if (!open) return null;

  const handleAuthSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    const endpoint = configured ? '/api/admin/login' : '/api/admin/setup';
    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ passcode }),
      });
      const data = (await res.json()) as { token?: string; error?: string };
      if (!res.ok || !data.token) {
        setError(data.error ?? 'Authentication failed.');
        return;
      }
      setAuthToken(data.token);
      setConfigured(true);
      setPasscode('');
    } catch {
      setError('Network error during sign-in.');
    } finally {
      setLoading(false);
    }
  };

  const handleToggleStatus = async (record: FullClaimRecord) => {
    if (!authToken) return;
    const nextStatus: ClaimStatus = record.status === 'Sent' ? 'Reserved' : 'Sent';
    try {
      const res = await fetch(`/api/admin/claims/${encodeURIComponent(record.id)}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({ status: nextStatus }),
      });
      if (res.ok) {
        setClaims((prev) =>
          prev.map((c) => (c.id === record.id ? { ...c, status: nextStatus } : c))
        );
        onStatusUpdated();
      }
    } catch {
      setError('Failed to update delivery status.');
    }
  };

  const handleExportCsv = () => {
    const csv = buildClaimsCsv(claims);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'zach-christmas-present-claims.csv';
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="organizer-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0e1f36]/60 backdrop-blur-xs"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="relative w-full max-w-4xl max-h-[88vh] overflow-y-auto rounded-2xl bg-white shadow-2xl border border-slate-200 p-6 sm:p-7">
        <div className="flex items-center justify-between gap-4 pb-4 border-b border-slate-200">
          <div>
            <h2 id="organizer-modal-title" className="font-display-serif text-[26px] text-[#132236]">
              Zach&apos;s Host List
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              View full ETH addresses, mark presents as sent, or export a CSV for airdrops.
            </p>
          </div>
          <div className="flex items-center gap-2">
            {authToken && (
              <button
                type="button"
                onClick={() => {
                  setAuthToken(null);
                  setClaims([]);
                }}
                className="px-3 py-2 rounded-lg border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-50 inline-flex items-center gap-1.5 cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                Sign Out
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close organizer modal"
              className="w-9 h-9 rounded-full border border-slate-200 text-slate-600 hover:bg-slate-100 inline-flex items-center justify-center cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {!authToken ? (
          <form onSubmit={handleAuthSubmit} className="mt-6 max-w-md space-y-4">
            <div className="flex items-center gap-2 text-sm font-semibold text-[#132236]">
              <Lock className="w-4 h-4 text-[#1d78c1]" />
              {configured === false
                ? 'First-Run Setup: Create Organizer Passcode'
                : 'Enter Organizer Passcode'}
            </div>
            <p className="text-xs text-slate-500 leading-relaxed">
              {configured === false
                ? 'Choose a passcode (at least 6 characters) to protect the full ETH wallet recipient list. You can also set ADMIN_PASSCODE in Secrets.'
                : 'Sign in to view full unmasked ETH addresses and export giveaway recipients.'}
            </p>
            <div>
              <label htmlFor="organizer-passcode" className="sr-only">
                Organizer passcode
              </label>
              <input
                id="organizer-passcode"
                type="password"
                value={passcode}
                onChange={(e) => setPasscode(e.target.value)}
                placeholder={configured === false ? 'Create a passcode (min 6 chars)' : 'Enter passcode'}
                className="w-full h-11 px-3.5 rounded-xl border border-slate-200 text-sm"
                required
              />
            </div>
            {error && (
              <p role="alert" className="text-xs font-medium text-red-600">
                {error}
              </p>
            )}
            <button
              type="submit"
              disabled={loading}
              className="px-5 py-2.5 rounded-xl bg-[#132236] text-white text-sm font-semibold hover:bg-[#1e3554] cursor-pointer"
            >
              {loading
                ? 'Verifying...'
                : configured === false
                  ? 'Save Passcode & Open List'
                  : 'Unlock Host List'}
            </button>
          </form>
        ) : (
          <div className="mt-5">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
              <span className="text-sm font-medium text-slate-600 font-mono-data">
                {claims.length} total giveaway entries
              </span>
              <button
                type="button"
                onClick={handleExportCsv}
                className="px-4 py-2 rounded-lg bg-[#132236] text-white text-xs font-semibold hover:bg-[#1e3554] inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                Export CSV
              </button>
            </div>

            {error && (
              <p role="alert" className="mb-3 text-xs font-medium text-red-600">
                {error}
              </p>
            )}

            <div className="overflow-x-auto border border-slate-200 rounded-xl">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-500">
                  <tr>
                    <th className="py-2.5 px-3 font-semibold">Ticket</th>
                    <th className="py-2.5 px-3 font-semibold">ETH Address</th>
                    <th className="py-2.5 px-3 font-semibold">Telegram</th>
                    <th className="py-2.5 px-3 font-semibold">X</th>
                    <th className="py-2.5 px-3 font-semibold">Present</th>
                    <th className="py-2.5 px-3 font-semibold">Referral</th>
                    <th className="py-2.5 px-3 font-semibold text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {claims.map((c) => (
                    <tr key={c.id}>
                      <td className="py-2.5 px-3 font-mono-data font-semibold text-[#132236]">
                        {c.ticketNumber}
                      </td>
                      <td className="py-2.5 px-3 font-mono-data text-slate-700">
                        {c.ethAddress}
                      </td>
                      <td className="py-2.5 px-3 text-slate-700">{c.telegram}</td>
                      <td className="py-2.5 px-3 text-slate-700">{c.xHandle}</td>
                      <td className="py-2.5 px-3 text-slate-700">{c.preferredNftName}</td>
                      <td className="py-2.5 px-3 font-mono-data text-slate-600">
                        {c.referralCode ?? '—'}
                      </td>
                      <td className="py-2.5 px-3 text-right">
                        <button
                          type="button"
                          onClick={() => handleToggleStatus(c)}
                          className={`px-2.5 py-1 rounded-md text-xs font-semibold cursor-pointer ${
                            c.status === 'Sent'
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                              : 'bg-sky-50 text-[#1d78c1] border border-sky-200'
                          }`}
                        >
                          {c.status}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* 10 Official Referral Codes */}
            <div className="mt-6 pt-5 border-t border-slate-200">
              <h3 className="text-sm font-semibold text-[#132236]">
                Official Referral Codes (10)
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Share any code or copy its direct referral link — visits and claims using these codes are tagged in Telegram.
              </p>
              <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {officialStats.map((entry) => (
                  <div
                    key={entry.code}
                    className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2 text-xs"
                  >
                    <div className="min-w-0">
                      <div className="font-mono-data font-semibold text-[#132236]">
                        {entry.code}
                      </div>
                      <div className="text-[11px] text-slate-500 truncate">
                        {entry.label} · {entry.uses} {entry.uses === 1 ? 'claim' : 'claims'}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={async () => {
                        try {
                          await navigator.clipboard.writeText(
                            `${window.location.origin}/?ref=${entry.code}`
                          );
                          setCopiedCode(entry.code);
                          setTimeout(() => setCopiedCode(null), 1800);
                        } catch {
                          // Clipboard may be unavailable
                        }
                      }}
                      className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-[11px] font-semibold text-slate-700 hover:bg-slate-100 inline-flex items-center gap-1 shrink-0 cursor-pointer"
                    >
                      {copiedCode === entry.code ? (
                        <>
                          <Check className="w-3 h-3 text-emerald-600" />
                          Copied
                        </>
                      ) : (
                        <>
                          <Copy className="w-3 h-3" />
                          Copy Link
                        </>
                      )}
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
