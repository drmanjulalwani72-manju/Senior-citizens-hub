import { useEffect, useState } from 'react';
import {
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Copy,
  MessageSquare,
  PhoneCall,
  Send,
  Settings,
  UserPlus,
  UserX,
} from 'lucide-react';
import {
  DEFAULT_FAMILY_PERMISSIONS,
  type AccessLevel,
  type FamilyAccessRequest,
  type FamilyConnection,
  type FamilyInvitation,
  type FamilyMessage,
  type FamilyPermissions,
  type UserRole,
} from '../../types/care';
import { CarePhoto } from '../CarePhoto';

interface FamilyPanelProps {
  role: UserRole;
  isDemo: boolean;
  initialTab?: 'messages' | 'access';
  messages: FamilyMessage[];
  connections: FamilyConnection[];
  invitations: FamilyInvitation[];
  primaryContactPhone?: string;
  onSendMessage: (text: string, type: FamilyMessage['messageType']) => Promise<void>;
  onLookupFamilyRequest?: (code: string) => Promise<FamilyAccessRequest>;
  onApproveFamilyRequest?: (params: {
    requestCode: string;
    accessLevel: AccessLevel;
    permissions: FamilyPermissions;
  }) => Promise<FamilyConnection>;
  onCreateInvite?: (params: {
    invitedEmail: string;
    relationship: string;
    accessLevel: AccessLevel;
    permissions: FamilyPermissions;
  }) => Promise<FamilyInvitation>;
  onRevokeInvite?: (invitationId: string) => Promise<void>;
  onUpdateConnection?: (
    connectionId: string,
    updates: { permissions?: FamilyPermissions; accessLevel?: AccessLevel; status?: 'active' | 'revoked' }
  ) => Promise<void>;
}

const PERM_LABELS: Array<{ key: keyof FamilyPermissions; label: string }> = [
  { key: 'profile', label: 'Profile' },
  { key: 'checkins', label: 'Check-Ins' },
  { key: 'medications', label: 'Medicines' },
  { key: 'measurements', label: 'Health Vitals' },
  { key: 'eyeHealth', label: 'Eye Health' },
  { key: 'appointments', label: 'Visits' },
  { key: 'documents', label: 'Reports' },
  { key: 'expenses', label: 'Expenses' },
  { key: 'reports', label: 'Summaries' },
  { key: 'emergency', label: 'Emergency' },
];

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
  if (parts.length === 0) return 'FM';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export function FamilyPanel({
  role,
  isDemo,
  initialTab,
  messages,
  connections,
  invitations,
  primaryContactPhone,
  onSendMessage,
  onLookupFamilyRequest,
  onApproveFamilyRequest,
  onCreateInvite,
  onRevokeInvite,
  onUpdateConnection,
}: FamilyPanelProps) {
  const [tab, setTab] = useState<'messages' | 'access'>(
    role === 'senior' ? initialTab || 'access' : 'messages'
  );

  useEffect(() => {
    if (role === 'senior' && initialTab) {
      setTab(initialTab);
    }
  }, [initialTab, role]);

  const [msgText, setMsgText] = useState('');
  const [sending, setSending] = useState(false);

  const [familyCodeInput, setFamilyCodeInput] = useState('');
  const [lookupBusy, setLookupBusy] = useState(false);
  const [pendingRequest, setPendingRequest] = useState<FamilyAccessRequest | null>(null);
  const [approveAccessLevel, setApproveAccessLevel] = useState<AccessLevel>('view');
  const [approvePermissions, setApprovePermissions] = useState<FamilyPermissions>({
    ...DEFAULT_FAMILY_PERMISSIONS,
  });
  const [approving, setApproving] = useState(false);
  const [codeNotice, setCodeNotice] = useState<{ ok: boolean; text: string } | null>(null);
  const [expandedConnId, setExpandedConnId] = useState<string | null>(null);

  const [showEmailInvite, setShowEmailInvite] = useState(false);
  const [invitedEmail, setInvitedEmail] = useState('');
  const [relationship, setRelationship] = useState('Son');
  const [accessLevel, setAccessLevel] = useState<AccessLevel>('view');
  const [permissions, setPermissions] = useState<FamilyPermissions>({
    ...DEFAULT_FAMILY_PERMISSIONS,
  });
  const [creatingInvite, setCreatingInvite] = useState(false);
  const [createdCode, setCreatedCode] = useState<string | null>(null);
  const [copiedCode, setCopiedCode] = useState(false);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!msgText.trim()) return;
    setSending(true);
    try {
      await onSendMessage(msgText.trim(), 'message');
      setMsgText('');
    } finally {
      setSending(false);
    }
  };

  const handleQuickCallRequest = async () => {
    setSending(true);
    try {
      await onSendMessage('Please call me when free.', 'call_request');
    } finally {
      setSending(false);
    }
  };

  const handleLookupCode = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!onLookupFamilyRequest || !familyCodeInput.trim()) return;
    setLookupBusy(true);
    setCodeNotice(null);
    setPendingRequest(null);
    try {
      const req = await onLookupFamilyRequest(familyCodeInput.trim().toUpperCase());
      setPendingRequest(req);
      setApproveAccessLevel(req.requestedAccessLevel || 'view');
      setApprovePermissions({ ...DEFAULT_FAMILY_PERMISSIONS });
    } catch (err) {
      setCodeNotice({
        ok: false,
        text: err instanceof Error ? err.message : 'Code not found.',
      });
    } finally {
      setLookupBusy(false);
    }
  };

  const handleApproveRequest = async () => {
    if (!onApproveFamilyRequest || !pendingRequest) return;
    setApproving(true);
    setCodeNotice(null);
    try {
      const conn = await onApproveFamilyRequest({
        requestCode: pendingRequest.requestCode,
        accessLevel: approveAccessLevel,
        permissions: approvePermissions,
      });
      setPendingRequest(null);
      setFamilyCodeInput('');
      setCodeNotice({
        ok: true,
        text: `${conn.familyMemberName} connected ✓`,
      });
    } catch (err) {
      setCodeNotice({
        ok: false,
        text: err instanceof Error ? err.message : 'Could not approve code.',
      });
    } finally {
      setApproving(false);
    }
  };

  const handleInviteSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!onCreateInvite || !invitedEmail.trim()) return;
    setCreatingInvite(true);
    try {
      const inv = await onCreateInvite({
        invitedEmail: invitedEmail.trim().toLowerCase(),
        relationship,
        accessLevel,
        permissions,
      });
      setCreatedCode(inv.invitationId);
      setInvitedEmail('');
    } finally {
      setCreatingInvite(false);
    }
  };

  const copyCode = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 2000);
    } catch {
      // Ignore clipboard failures
    }
  };

  const activeConnections = connections.filter((c) => c.status === 'active');

  return (
    <div className="space-y-3.5">
      {role === 'senior' && (
        <div className="flex items-center justify-between gap-2">
          <h1 className="font-display text-[20px] font-bold text-[#292638]">My Family</h1>
          <div className="inline-flex p-0.5 bg-[#F0E7FA] rounded-xl gap-0.5">
            <button
              type="button"
              onClick={() => setTab('access')}
              className={`h-8 px-3 rounded-lg text-xs font-semibold ${
                tab === 'access' ? 'bg-white text-[#7C4DAD] shadow-2xs' : 'text-[#626273]'
              }`}
            >
              Family
            </button>
            <button
              type="button"
              onClick={() => setTab('messages')}
              className={`h-8 px-3 rounded-lg text-xs font-semibold ${
                tab === 'messages' ? 'bg-white text-[#7C4DAD] shadow-2xs' : 'text-[#626273]'
              }`}
            >
              Messages
            </button>
          </div>
        </div>
      )}

      {/* COMPACT WHATSAPP-STYLE MESSAGES */}
      {tab === 'messages' && (
        <div className="app-card overflow-hidden flex flex-col">
          <div className="p-2.5 border-b border-[#EAE6F2] flex items-center gap-2">
            <button
              type="button"
              disabled={sending}
              onClick={handleQuickCallRequest}
              className="h-9 px-3 rounded-xl bg-[#F0E7FA] text-[#7C4DAD] font-semibold text-xs inline-flex items-center gap-1.5"
            >
              <PhoneCall className="w-3.5 h-3.5" />
              Request Call
            </button>
            {primaryContactPhone && (
              <a
                href={`tel:${primaryContactPhone}`}
                className="h-9 px-3 rounded-xl bg-[#DDF5E8] text-[#145A3C] font-semibold text-xs inline-flex items-center gap-1.5"
              >
                <PhoneCall className="w-3.5 h-3.5" />
                Call
              </a>
            )}
          </div>

          <div className="p-3 space-y-2.5 max-h-[360px] overflow-y-auto bg-[#FAFAFC]">
            {messages.length === 0 ? (
              <p className="text-center py-8 text-xs text-[#626273]">
                No messages yet.
              </p>
            ) : (
              messages.map((m) => {
                const isMine = m.senderRole === role;
                return (
                  <div
                    key={m.id}
                    className={`flex flex-col ${isMine ? 'items-end' : 'items-start'}`}
                  >
                    <div
                      className={`max-w-[82%] px-3 py-2 rounded-2xl ${
                        isMine
                          ? 'bg-[#7C4DAD] text-white rounded-br-sm'
                          : 'bg-white border border-[#EAE6F2] text-[#292638] rounded-bl-sm'
                      }`}
                    >
                      <p
                        className={`text-[10px] font-semibold mb-0.5 ${
                          isMine ? 'text-[#F0E7FA]' : 'text-[#7C4DAD]'
                        }`}
                      >
                        {m.senderName}
                      </p>
                      <p className="text-sm leading-snug">{m.text}</p>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          <form onSubmit={handleSend} className="p-2.5 bg-white border-t border-[#EAE6F2] flex gap-2">
            <input
              type="text"
              maxLength={500}
              value={msgText}
              onChange={(e) => setMsgText(e.target.value)}
              placeholder="Write a message..."
              className="flex-1 h-10 px-3.5 rounded-xl border border-[#EAE6F2] text-sm min-w-0"
            />
            <button
              type="submit"
              disabled={sending || !msgText.trim()}
              aria-label="Send"
              className="w-10 h-10 rounded-xl bg-[#7C4DAD] text-white flex items-center justify-center disabled:opacity-50 shrink-0"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      )}

      {/* SENIOR FAMILY ACCESS & CODE APPROVAL */}
      {tab === 'access' && role === 'senior' && (
        <div className="space-y-3.5">
          {/* Compact Accept Code Card with 64px thumbnail */}
          <div className="app-card p-3.5 space-y-3">
            <div className="flex items-center gap-3">
              <div className="w-20 h-16 rounded-xl overflow-hidden border border-[#EAE6F2] shrink-0">
                <CarePhoto photoKey="familyConnection" className="w-full h-full" />
              </div>
              <div className="min-w-0">
                <p className="font-display text-[15px] font-bold text-[#292638] leading-snug">
                  Enter your family member&apos;s code.
                </p>
                <p className="text-xs text-[#626273] mt-0.5">
                  You choose what they can view.
                </p>
              </div>
            </div>

            {codeNotice && (
              <div
                className={`p-2.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 ${
                  codeNotice.ok
                    ? 'bg-[#DDF5E8] text-[#145A3C]'
                    : 'bg-[#FCE4EC] text-[#B91C1C]'
                }`}
              >
                {codeNotice.ok && <CheckCircle2 className="w-4 h-4 shrink-0" />}
                <span>{codeNotice.text}</span>
              </div>
            )}

            {!pendingRequest ? (
              <form onSubmit={handleLookupCode} className="flex gap-2">
                <input
                  type="text"
                  required
                  value={familyCodeInput}
                  onChange={(e) => setFamilyCodeInput(e.target.value)}
                  placeholder="FAM-XXXX-XXXX"
                  className="flex-1 h-11 px-3.5 rounded-xl border border-[#EAE6F2] font-mono-num text-sm uppercase min-w-0"
                />
                <button
                  type="submit"
                  disabled={lookupBusy || !familyCodeInput.trim()}
                  className="h-11 px-4 rounded-xl bg-[#7C4DAD] text-white text-xs font-semibold hover:bg-[#6A3FA0] disabled:opacity-60 shrink-0"
                >
                  {lookupBusy ? '...' : 'Verify'}
                </button>
              </form>
            ) : (
              <div className="p-3 rounded-xl bg-[#F0E7FA]/60 border border-[#7C4DAD]/20 space-y-3">
                <div className="flex items-center gap-2.5">
                  <div className="w-10 h-10 rounded-full bg-[#7C4DAD] text-white font-display font-bold text-xs flex items-center justify-center shrink-0">
                    {initialsOf(pendingRequest.familyMemberName)}
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-[#292638] truncate">
                      {pendingRequest.familyMemberName} ({pendingRequest.relationship})
                    </p>
                    <p className="text-[11px] font-mono-num text-[#7C4DAD]">
                      {pendingRequest.requestCode}
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() => setApproveAccessLevel('view')}
                    className={`h-9 rounded-lg border text-xs font-semibold ${
                      approveAccessLevel === 'view'
                        ? 'bg-[#7C4DAD] text-white border-[#7C4DAD]'
                        : 'bg-white text-[#292638] border-[#EAE6F2]'
                    }`}
                  >
                    View Only
                  </button>
                  <button
                    type="button"
                    onClick={() => setApproveAccessLevel('edit')}
                    className={`h-9 rounded-lg border text-xs font-semibold ${
                      approveAccessLevel === 'edit'
                        ? 'bg-[#7C4DAD] text-white border-[#7C4DAD]'
                        : 'bg-white text-[#292638] border-[#EAE6F2]'
                    }`}
                  >
                    View &amp; Edit
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-1.5">
                  {PERM_LABELS.map((item) => (
                    <label
                      key={item.key}
                      className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg bg-white border border-[#EAE6F2] text-xs font-medium cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        checked={Boolean(approvePermissions[item.key])}
                        onChange={(e) =>
                          setApprovePermissions((prev) => ({
                            ...prev,
                            [item.key]: e.target.checked,
                          }))
                        }
                        className="w-3.5 h-3.5 accent-[#7C4DAD]"
                      />
                      <span className="truncate">{item.label}</span>
                    </label>
                  ))}
                </div>

                <div className="flex gap-2">
                  <button
                    type="button"
                    disabled={approving}
                    onClick={handleApproveRequest}
                    className="flex-1 h-10 rounded-xl bg-[#147A50] text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5"
                  >
                    <Check className="w-4 h-4" />
                    {approving ? 'Saving...' : 'Accept & Connect'}
                  </button>
                  <button
                    type="button"
                    disabled={approving}
                    onClick={() => setPendingRequest(null)}
                    className="h-10 px-4 rounded-xl bg-white border border-[#EAE6F2] text-[#626273] text-xs font-semibold"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Connected Family Member Compact Horizontal Cards */}
          <div className="app-card p-3.5 space-y-2.5">
            <h2 className="font-display text-[15px] font-semibold text-[#292638]">
              Connected Family ({activeConnections.length})
            </h2>

            {activeConnections.length === 0 ? (
              <p className="text-xs text-[#626273] py-2">
                No family members connected yet.
              </p>
            ) : (
              <div className="space-y-2">
                {activeConnections.map((conn) => {
                  const isOpen = expandedConnId === conn.connectionId;
                  return (
                    <div
                      key={conn.connectionId}
                      className="p-2.5 rounded-xl bg-[#FAFAFC] border border-[#EAE6F2] space-y-2.5"
                    >
                      <div className="flex items-center justify-between gap-2.5">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className="w-10 h-10 rounded-full bg-[#F0E7FA] text-[#7C4DAD] font-display font-bold text-xs flex items-center justify-center shrink-0">
                            {initialsOf(conn.familyMemberName)}
                          </div>
                          <div className="min-w-0">
                            <p className="text-sm font-bold text-[#292638] truncate">
                              {conn.familyMemberName}
                            </p>
                            <p className="text-[11px] font-semibold text-[#147A50]">
                              {conn.relationship} · Connected ✓
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          {primaryContactPhone && (
                            <a
                              href={`tel:${primaryContactPhone}`}
                              aria-label="Call"
                              className="w-9 h-9 rounded-xl bg-[#DDF5E8] text-[#147A50] flex items-center justify-center"
                            >
                              <PhoneCall className="w-4 h-4" />
                            </a>
                          )}
                          <button
                            type="button"
                            onClick={() => setTab('messages')}
                            aria-label="Message"
                            className="w-9 h-9 rounded-xl bg-[#F0E7FA] text-[#7C4DAD] flex items-center justify-center"
                          >
                            <MessageSquare className="w-4 h-4" />
                          </button>
                          {onUpdateConnection && (
                            <button
                              type="button"
                              onClick={() =>
                                setExpandedConnId(isOpen ? null : conn.connectionId)
                              }
                              aria-label="Permissions"
                              className="w-9 h-9 rounded-xl bg-white border border-[#EAE6F2] text-[#626273] flex items-center justify-center"
                            >
                              <Settings className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </div>

                      {isOpen && onUpdateConnection && (
                        <div className="pt-2 border-t border-[#EAE6F2] space-y-2">
                          <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                            {PERM_LABELS.map((item) => {
                              const enabled = Boolean(conn.permissions[item.key]);
                              return (
                                <button
                                  key={item.key}
                                  type="button"
                                  onClick={() =>
                                    onUpdateConnection(conn.connectionId, {
                                      permissions: { ...conn.permissions, [item.key]: !enabled },
                                    })
                                  }
                                  className={`h-8 px-2.5 rounded-lg text-[11px] font-semibold border text-left truncate ${
                                    enabled
                                      ? 'bg-[#DDF5E8] text-[#145A3C] border-[#147A50]/25'
                                      : 'bg-white text-[#626273] border-[#EAE6F2] line-through'
                                  }`}
                                >
                                  {item.label}
                                </button>
                              );
                            })}
                          </div>
                          <button
                            type="button"
                            onClick={() =>
                              onUpdateConnection(conn.connectionId, { status: 'revoked' })
                            }
                            className="h-8 px-3 rounded-lg bg-[#FCE4EC] text-[#D32F2F] text-xs font-semibold inline-flex items-center gap-1"
                          >
                            <UserX className="w-3.5 h-3.5" />
                            Revoke Access
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Collapsible Email Invite Option */}
          <div className="app-card overflow-hidden">
            <button
              type="button"
              onClick={() => setShowEmailInvite((v) => !v)}
              className="w-full h-11 px-3.5 flex items-center justify-between text-left text-xs font-semibold text-[#626273]"
            >
              <span className="inline-flex items-center gap-1.5">
                <UserPlus className="w-4 h-4 text-[#7C4DAD]" />
                Create CARE code by email
              </span>
              {showEmailInvite ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
            </button>

            {showEmailInvite && (
              <form
                onSubmit={handleInviteSubmit}
                className="px-3.5 pb-3.5 pt-2 border-t border-[#EAE6F2] space-y-2.5"
              >
                {createdCode && (
                  <div className="p-2.5 rounded-xl bg-[#DDF5E8] flex items-center justify-between gap-2">
                    <span className="font-mono-num text-sm font-bold text-[#145A3C]">{createdCode}</span>
                    <button
                      type="button"
                      onClick={() => copyCode(createdCode)}
                      className="h-8 px-3 rounded-lg bg-white text-[#145A3C] text-xs font-semibold inline-flex items-center gap-1"
                    >
                      {copiedCode ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                      {copiedCode ? 'Copied' : 'Copy'}
                    </button>
                  </div>
                )}

                <div className="grid grid-cols-3 gap-2">
                  <input
                    type="email"
                    required
                    value={invitedEmail}
                    onChange={(e) => setInvitedEmail(e.target.value)}
                    placeholder="relative@gmail.com"
                    className="col-span-2 h-10 px-3 rounded-xl border border-[#EAE6F2] text-xs"
                  />
                  <select
                    value={relationship}
                    onChange={(e) => setRelationship(e.target.value)}
                    className="h-10 px-2 rounded-xl border border-[#EAE6F2] bg-white text-xs font-semibold"
                  >
                    {RELATIONSHIPS.map((r) => (
                      <option key={r} value={r}>
                        {r}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() => setAccessLevel('view')}
                    className={`h-9 rounded-lg border text-xs font-semibold ${
                      accessLevel === 'view'
                        ? 'bg-[#7C4DAD] text-white border-[#7C4DAD]'
                        : 'bg-[#FAFAFC] text-[#292638] border-[#EAE6F2]'
                    }`}
                  >
                    View Only
                  </button>
                  <button
                    type="button"
                    onClick={() => setAccessLevel('edit')}
                    className={`h-9 rounded-lg border text-xs font-semibold ${
                      accessLevel === 'edit'
                        ? 'bg-[#7C4DAD] text-white border-[#7C4DAD]'
                        : 'bg-[#FAFAFC] text-[#292638] border-[#EAE6F2]'
                    }`}
                  >
                    View &amp; Edit
                  </button>
                </div>

                <button
                  type="submit"
                  disabled={creatingInvite}
                  className="w-full h-10 rounded-xl bg-[#7C4DAD] text-white text-xs font-semibold"
                >
                  {creatingInvite ? 'Creating...' : isDemo ? 'Create Demo Code' : 'Generate Code'}
                </button>

                {invitations.filter((i) => i.status === 'pending').length > 0 && (
                  <div className="pt-2 border-t border-[#EAE6F2] space-y-1.5">
                    {invitations
                      .filter((i) => i.status === 'pending')
                      .map((inv) => (
                        <div
                          key={inv.invitationId}
                          className="flex items-center justify-between gap-2 text-xs"
                        >
                          <span className="truncate font-mono-num">{inv.invitationId}</span>
                          <div className="flex gap-1.5 shrink-0">
                            <button
                              type="button"
                              onClick={() => copyCode(inv.invitationId)}
                              className="px-2 py-1 rounded-md border border-[#EAE6F2] font-semibold"
                            >
                              Copy
                            </button>
                            {onRevokeInvite && (
                              <button
                                type="button"
                                onClick={() => onRevokeInvite(inv.invitationId)}
                                className="px-2 py-1 rounded-md text-[#D32F2F] font-semibold"
                              >
                                Cancel
                              </button>
                            )}
                          </div>
                        </div>
                      ))}
                  </div>
                )}
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
