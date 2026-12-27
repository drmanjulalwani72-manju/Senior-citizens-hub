import { useState } from 'react';
import {
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Copy,
  MessageSquare,
  Plus,
  RefreshCw,
  Share2,
  X,
} from 'lucide-react';
import type { AccessLevel, FamilyAccessRequest, FamilyConnection } from '../../types/care';
import { CarePhoto } from '../CarePhoto';

interface FamilyCodeConnectCardProps {
  isDemo: boolean;
  familyRequests: FamilyAccessRequest[];
  linkedConnections: FamilyConnection[];
  onCreateFamilyRequest?: (params: {
    relationship: string;
    requestedAccessLevel: AccessLevel;
  }) => Promise<FamilyAccessRequest>;
  onCancelFamilyRequest?: (requestCode: string) => Promise<void>;
  onRefreshConnections?: () => Promise<void>;
  onAcceptInviteCode?: (code: string) => Promise<void>;
  onOpenMessages?: () => void;
  onSelectParent?: (connectionId: string) => void;
}

const RELATIONSHIPS = [
  'Son',
  'Daughter',
  'Spouse',
  'Grandson',
  'Granddaughter',
  'Brother',
  'Sister',
  'Other family',
];

function initialsOf(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'PR';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export function FamilyCodeConnectCard({
  isDemo,
  familyRequests,
  linkedConnections,
  onCreateFamilyRequest,
  onCancelFamilyRequest,
  onRefreshConnections,
  onAcceptInviteCode,
  onOpenMessages,
  onSelectParent,
}: FamilyCodeConnectCardProps) {
  const [relationship, setRelationship] = useState('Son');
  const [requestedAccessLevel, setRequestedAccessLevel] = useState<AccessLevel>('view');
  const [creating, setCreating] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [sharedId, setSharedId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [showNewCodeForm, setShowNewCodeForm] = useState(false);

  const [showParentCodeForm, setShowParentCodeForm] = useState(false);
  const [inviteInput, setInviteInput] = useState('');
  const [inviteBusy, setInviteBusy] = useState(false);
  const [inviteMsg, setInviteMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const pendingRequests = familyRequests.filter((r) => r.status === 'pending');
  const activeReq = pendingRequests[0];

  const handleGenerateCode = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!onCreateFamilyRequest) return;
    setErrorMsg(null);
    setCreating(true);
    try {
      await onCreateFamilyRequest({ relationship, requestedAccessLevel });
      setShowNewCodeForm(false);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not create code.');
    } finally {
      setCreating(false);
    }
  };

  const handleCopyCode = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedId(code);
      setTimeout(() => setCopiedId(null), 2000);
    } catch {
      // Ignore clipboard failures
    }
  };

  const handleShareCode = async (code: string) => {
    const userPortalUrl = `${window.location.origin}/senior`;
    const shareText = `Open Care 360° (${userPortalUrl}), go to My Family, and enter my Family Code: ${code}`;
    try {
      if (navigator.share) {
        await navigator.share({
          title: 'Care 360° Family Code',
          text: shareText,
          url: userPortalUrl,
        });
        setSharedId(code);
        setTimeout(() => setSharedId(null), 2000);
        return;
      }
      await navigator.clipboard.writeText(shareText);
      setSharedId(code);
      setTimeout(() => setSharedId(null), 2200);
    } catch {
      // User dismissed share sheet or clipboard blocked
    }
  };

  const handleRefresh = async () => {
    if (!onRefreshConnections) return;
    setRefreshing(true);
    try {
      await onRefreshConnections();
    } finally {
      setRefreshing(false);
    }
  };

  const handleAcceptParentCode = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!onAcceptInviteCode || !inviteInput.trim()) return;
    setInviteBusy(true);
    setInviteMsg(null);
    try {
      await onAcceptInviteCode(inviteInput.trim().toUpperCase());
      setInviteInput('');
      setInviteMsg({ ok: true, text: 'Connected ✓' });
    } catch (err) {
      setInviteMsg({
        ok: false,
        text: err instanceof Error ? err.message : 'Invalid code.',
      });
    } finally {
      setInviteBusy(false);
    }
  };

  return (
    <div className="space-y-3.5">
      {/* Compact Unique Code Card with small 64px family thumbnail */}
      <div className="app-card p-3.5 space-y-3">
        <div className="flex items-center gap-3">
          <div className="w-20 h-16 rounded-xl overflow-hidden border border-[#EAE6F2] shrink-0">
            <CarePhoto photoKey="familyConnection" className="w-full h-full" />
          </div>
          <div className="min-w-0">
            <p className="font-display text-[15px] font-bold text-[#292638] leading-snug">
              Share your code with your parents.
            </p>
            <p className="text-xs text-[#626273] mt-0.5">
              They approve in My Family to connect.
            </p>
          </div>
        </div>

        {errorMsg && (
          <div className="p-2.5 rounded-xl bg-[#FCE4EC] text-xs font-semibold text-[#B91C1C]">
            {errorMsg}
          </div>
        )}

        {/* Active Code Compact Horizontal Row */}
        {activeReq ? (
          <div className="p-3 rounded-xl bg-[#F0E7FA]/75 border border-[#7C4DAD]/20 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="text-[11px] font-semibold text-[#7C4DAD]">
                  Family Code · {activeReq.relationship} · 7d
                </p>
                <p className="font-mono-num text-[20px] font-bold text-[#292638] tracking-wide leading-tight truncate">
                  {activeReq.requestCode}
                </p>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => handleCopyCode(activeReq.requestCode)}
                  aria-label="Copy code"
                  title="Copy"
                  className="w-9 h-9 rounded-xl bg-[#7C4DAD] text-white flex items-center justify-center"
                >
                  {copiedId === activeReq.requestCode ? (
                    <Check className="w-4 h-4" />
                  ) : (
                    <Copy className="w-4 h-4" />
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => handleShareCode(activeReq.requestCode)}
                  aria-label="Share code"
                  title="Share"
                  className="w-9 h-9 rounded-xl bg-white border border-[#EAE6F2] text-[#7C4DAD] flex items-center justify-center"
                >
                  {sharedId === activeReq.requestCode ? (
                    <Check className="w-4 h-4 text-[#147A50]" />
                  ) : (
                    <Share2 className="w-4 h-4" />
                  )}
                </button>
                {onRefreshConnections && (
                  <button
                    type="button"
                    disabled={refreshing}
                    onClick={handleRefresh}
                    aria-label="Refresh connection status"
                    title="Refresh"
                    className="w-9 h-9 rounded-xl bg-white border border-[#EAE6F2] text-[#292638] flex items-center justify-center"
                  >
                    <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin text-[#7C4DAD]' : ''}`} />
                  </button>
                )}
              </div>
            </div>

            <div className="flex items-center justify-between text-[11px] text-[#626273] pt-0.5">
              <span>
                {copiedId === activeReq.requestCode
                  ? 'Copied ✓'
                  : sharedId === activeReq.requestCode
                  ? 'Shared ✓'
                  : activeReq.requestedAccessLevel === 'edit'
                  ? 'View & Help'
                  : 'View Only'}
              </span>
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => setShowNewCodeForm((v) => !v)}
                  className="font-semibold text-[#7C4DAD]"
                >
                  New Code
                </button>
                {onCancelFamilyRequest && (
                  <button
                    type="button"
                    onClick={() => onCancelFamilyRequest(activeReq.requestCode)}
                    className="font-semibold text-[#D32F2F] inline-flex items-center gap-0.5"
                  >
                    <X className="w-3 h-3" />
                    Cancel
                  </button>
                )}
              </div>
            </div>
          </div>
        ) : null}

        {/* Compact Generate Code Form (shown automatically if no pending code, or toggled) */}
        {(!activeReq || showNewCodeForm) && (
          <form onSubmit={handleGenerateCode} className="space-y-2.5 pt-1">
            <div className="grid grid-cols-2 gap-2">
              <select
                aria-label="Relationship"
                value={relationship}
                onChange={(e) => setRelationship(e.target.value)}
                className="h-10 px-3 rounded-xl border border-[#EAE6F2] bg-[#FAFAFC] text-xs font-semibold text-[#292638]"
              >
                {RELATIONSHIPS.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>

              <div className="grid grid-cols-2 gap-1 p-0.5 rounded-xl bg-[#FAFAFC] border border-[#EAE6F2]">
                <button
                  type="button"
                  onClick={() => setRequestedAccessLevel('view')}
                  className={`rounded-lg text-[11px] font-semibold ${
                    requestedAccessLevel === 'view'
                      ? 'bg-[#7C4DAD] text-white'
                      : 'text-[#626273]'
                  }`}
                >
                  View
                </button>
                <button
                  type="button"
                  onClick={() => setRequestedAccessLevel('edit')}
                  className={`rounded-lg text-[11px] font-semibold ${
                    requestedAccessLevel === 'edit'
                      ? 'bg-[#7C4DAD] text-white'
                      : 'text-[#626273]'
                  }`}
                >
                  Edit
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={creating}
              className="w-full h-10 px-4 rounded-xl bg-[#7C4DAD] text-white font-semibold text-xs inline-flex items-center justify-center gap-1.5 hover:bg-[#6A3FA0] disabled:opacity-60"
            >
              <Plus className="w-4 h-4" />
              {creating ? 'Creating...' : isDemo ? 'Create Demo Code' : 'Generate Family Code'}
            </button>
          </form>
        )}
      </div>

      {/* Connected Parents Compact Horizontal Cards */}
      <div className="app-card p-3.5 space-y-2.5">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-[15px] font-semibold text-[#292638]">
            Connected Family ({linkedConnections.length})
          </h2>
          {onRefreshConnections && (
            <button
              type="button"
              onClick={handleRefresh}
              className="text-xs font-semibold text-[#7C4DAD]"
            >
              Refresh
            </button>
          )}
        </div>

        {linkedConnections.length === 0 ? (
          <p className="text-xs text-[#626273] py-2">
            No parent connected yet. Share your code above.
          </p>
        ) : (
          <div className="space-y-2">
            {linkedConnections.map((conn) => (
              <div
                key={conn.connectionId}
                className="p-2.5 rounded-xl bg-[#FAFAFC] border border-[#EAE6F2] flex items-center justify-between gap-2.5"
              >
                <button
                  type="button"
                  onClick={() => onSelectParent?.(conn.connectionId)}
                  className="flex items-center gap-2.5 min-w-0 text-left flex-1"
                >
                  <div className="w-10 h-10 rounded-full bg-[#F0E7FA] text-[#7C4DAD] font-display font-bold text-xs flex items-center justify-center shrink-0">
                    {initialsOf(conn.seniorName)}
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-[#292638] truncate">{conn.seniorName}</p>
                    <p className="text-[11px] font-semibold text-[#147A50] inline-flex items-center gap-1">
                      <CheckCircle2 className="w-3 h-3" />
                      {conn.relationship} · Connected ✓
                    </p>
                  </div>
                </button>

                <div className="flex items-center gap-1.5 shrink-0">
                  {onOpenMessages && (
                    <button
                      type="button"
                      onClick={onOpenMessages}
                      aria-label="Message"
                      className="w-9 h-9 rounded-xl bg-[#F0E7FA] text-[#7C4DAD] flex items-center justify-center"
                    >
                      <MessageSquare className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Collapsible Parent CARE-XXXXXX Code Option */}
      {onAcceptInviteCode && (
        <div className="app-card overflow-hidden">
          <button
            type="button"
            onClick={() => setShowParentCodeForm((v) => !v)}
            className="w-full h-11 px-3.5 flex items-center justify-between text-left text-xs font-semibold text-[#626273]"
          >
            <span>Have a CARE-XXXXXX code instead?</span>
            {showParentCodeForm ? (
              <ChevronUp className="w-4 h-4" />
            ) : (
              <ChevronDown className="w-4 h-4" />
            )}
          </button>

          {showParentCodeForm && (
            <form
              onSubmit={handleAcceptParentCode}
              className="px-3.5 pb-3.5 pt-2 border-t border-[#EAE6F2] space-y-2"
            >
              {inviteMsg && (
                <p
                  className={`text-xs font-semibold ${
                    inviteMsg.ok ? 'text-[#147A50]' : 'text-[#D32F2F]'
                  }`}
                >
                  {inviteMsg.text}
                </p>
              )}
              <div className="flex gap-2">
                <input
                  type="text"
                  required
                  value={inviteInput}
                  onChange={(e) => setInviteInput(e.target.value)}
                  placeholder="CARE-XXXXXX"
                  className="flex-1 h-10 px-3 rounded-xl border border-[#EAE6F2] font-mono-num text-sm uppercase min-w-0"
                />
                <button
                  type="submit"
                  disabled={inviteBusy}
                  className="h-10 px-4 rounded-xl bg-[#7C4DAD] text-white text-xs font-semibold shrink-0"
                >
                  {inviteBusy ? '...' : 'Connect'}
                </button>
              </div>
            </form>
          )}
        </div>
      )}
    </div>
  );
}
