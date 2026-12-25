import { useState } from 'react';
import {
  Check,
  Copy,
  MessageSquare,
  PhoneCall,
  Send,
  Shield,
  UserPlus,
  UserX,
} from 'lucide-react';
import {
  DEFAULT_FAMILY_PERMISSIONS,
  type AccessLevel,
  type FamilyConnection,
  type FamilyInvitation,
  type FamilyMessage,
  type FamilyPermissions,
  type UserRole,
} from '../../types/care';

interface FamilyPanelProps {
  role: UserRole;
  isDemo: boolean;
  messages: FamilyMessage[];
  connections: FamilyConnection[];
  invitations: FamilyInvitation[];
  primaryContactPhone?: string;
  onSendMessage: (text: string, type: FamilyMessage['messageType']) => Promise<void>;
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
  { key: 'profile', label: 'Health Profile' },
  { key: 'checkins', label: 'Daily Check-Ins & Wellness' },
  { key: 'medications', label: 'Medicines' },
  { key: 'measurements', label: 'Vitals & Charts' },
  { key: 'eyeHealth', label: 'Eye Health' },
  { key: 'appointments', label: 'Appointments & Calendar' },
  { key: 'documents', label: 'Medical Documents' },
  { key: 'expenses', label: 'Medical Expenses' },
  { key: 'reports', label: 'Weekly & Monthly Reports' },
  { key: 'emergency', label: 'Emergency Alerts' },
];

const RELATIONSHIPS = [
  'Son',
  'Daughter',
  'Spouse',
  'Grandson',
  'Granddaughter',
  'Brother',
  'Sister',
  'Other trusted family',
];

export function FamilyPanel({
  role,
  isDemo,
  messages,
  connections,
  invitations,
  primaryContactPhone,
  onSendMessage,
  onCreateInvite,
  onRevokeInvite,
  onUpdateConnection,
}: FamilyPanelProps) {
  const [tab, setTab] = useState<'messages' | 'access'>('messages');
  const [msgText, setMsgText] = useState('');
  const [sending, setSending] = useState(false);

  // Invite form state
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
      await onSendMessage('Please give me a call when you are free.', 'call_request');
    } finally {
      setSending(false);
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
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#1F1B24]">
            {role === 'senior' ? 'My Family' : 'Family Messages'}
          </h1>
          <p className="text-[#5B5366] text-base">
            {role === 'senior'
              ? 'Message loved ones and control exactly what they can see.'
              : 'Send warm notes or quick call requests.'}
          </p>
        </div>

        {role === 'senior' && (
          <div className="inline-flex p-1 bg-[#EDE0F7]/70 rounded-xl gap-1">
            <button
              type="button"
              onClick={() => setTab('messages')}
              className={`min-h-[44px] px-4 rounded-lg text-sm font-semibold inline-flex items-center gap-1.5 ${
                tab === 'messages' ? 'bg-white text-[#6A1B9A]' : 'text-[#5B5366]'
              }`}
            >
              <MessageSquare className="w-4 h-4" />
              Messages
            </button>
            <button
              type="button"
              onClick={() => setTab('access')}
              className={`min-h-[44px] px-4 rounded-lg text-sm font-semibold inline-flex items-center gap-1.5 ${
                tab === 'access' ? 'bg-white text-[#6A1B9A]' : 'text-[#5B5366]'
              }`}
            >
              <Shield className="w-4 h-4" />
              Access &amp; Invites
            </button>
          </div>
        )}
      </div>

      {/* MESSAGES TAB */}
      {tab === 'messages' && (
        <div className="bg-white border border-[#E5DFEC] rounded-2xl p-6 space-y-5">
          <div className="flex flex-wrap items-center gap-3 pb-4 border-b border-[#E5DFEC]">
            <button
              type="button"
              disabled={sending}
              onClick={handleQuickCallRequest}
              className="inline-flex items-center gap-2 min-h-[46px] px-4 rounded-xl bg-[#EDE0F7] text-[#6A1B9A] font-semibold text-sm hover:opacity-90"
            >
              <PhoneCall className="w-4 h-4" />
              Ask for a Phone Call
            </button>
            {primaryContactPhone && (
              <a
                href={`tel:${primaryContactPhone}`}
                className="inline-flex items-center gap-2 min-h-[46px] px-4 rounded-xl bg-[#E8F5E9] text-[#0B4F46] font-semibold text-sm"
              >
                <PhoneCall className="w-4 h-4" />
                Call {primaryContactPhone}
              </a>
            )}
          </div>

          <div className="space-y-3 max-h-96 overflow-y-auto pr-1">
            {messages.length === 0 ? (
              <p className="text-center py-8 text-[#5B5366]">
                No messages yet. Send a quick note below.
              </p>
            ) : (
              messages.map((m) => {
                const isMine = m.senderRole === role;
                return (
                  <div
                    key={m.id}
                    className={`p-4 rounded-2xl max-w-lg ${
                      isMine
                        ? 'ml-auto bg-[#F7F2FC] border border-[#6A1B9A]/25'
                        : 'bg-[#FAF9F6] border border-[#E5DFEC]'
                    }`}
                  >
                    <p className="text-xs font-semibold text-[#5B5366] mb-1">
                      {m.senderName}
                      {m.messageType === 'call_request' ? ' · Call Request' : ''}
                    </p>
                    <p className="text-base text-[#1F1B24]">{m.text}</p>
                  </div>
                );
              })
            )}
          </div>

          <form onSubmit={handleSend} className="flex gap-2 pt-2">
            <input
              type="text"
              maxLength={500}
              value={msgText}
              onChange={(e) => setMsgText(e.target.value)}
              placeholder="Write a short message..."
              className="flex-1 min-h-[48px] px-4 rounded-xl border border-[#E5DFEC]"
            />
            <button
              type="submit"
              disabled={sending || !msgText.trim()}
              className="min-h-[48px] px-5 rounded-xl bg-[#6A1B9A] text-white font-semibold inline-flex items-center gap-2 hover:bg-[#53147A] disabled:opacity-50"
            >
              <Send className="w-4 h-4" />
              Send
            </button>
          </form>
        </div>
      )}

      {/* ACCESS & INVITES TAB (Senior Only) */}
      {tab === 'access' && role === 'senior' && (
        <div className="space-y-6">
          {/* Invite Form */}
          <form
            onSubmit={handleInviteSubmit}
            className="bg-white border border-[#E5DFEC] rounded-2xl p-6 space-y-5"
          >
            <div className="flex items-center gap-2">
              <UserPlus className="w-5 h-5 text-[#6A1B9A]" />
              <h2 className="font-display text-xl font-bold text-[#1F1B24]">
                Invite a Trusted Family Member
              </h2>
            </div>

            {createdCode && (
              <div className="p-4 rounded-xl bg-[#E8F5E9] border border-[#00897B]/30 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-semibold text-[#0B4F46]">
                    7-Day Invitation Code Created
                  </p>
                  <p className="font-mono-num text-xl font-bold text-[#1F1B24]">{createdCode}</p>
                  <p className="text-xs text-[#5B5366]">
                    Share this single-use code with your relative to connect after they sign in with Google.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => copyCode(createdCode)}
                  className="inline-flex items-center gap-2 min-h-[44px] px-4 rounded-xl bg-white border border-[#00897B] text-[#0B4F46] font-semibold text-sm"
                >
                  {copiedCode ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                  {copiedCode ? 'Copied' : 'Copy Code'}
                </button>
              </div>
            )}

            <div className="grid sm:grid-cols-3 gap-4">
              <div className="sm:col-span-2">
                <label className="block text-sm font-medium mb-1">Family Member&apos;s Google Email</label>
                <input
                  type="email"
                  required
                  value={invitedEmail}
                  onChange={(e) => setInvitedEmail(e.target.value)}
                  placeholder="relative@gmail.com"
                  className="w-full min-h-[48px] px-4 rounded-xl border border-[#E5DFEC]"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Relationship</label>
                <select
                  value={relationship}
                  onChange={(e) => setRelationship(e.target.value)}
                  className="w-full min-h-[48px] px-4 rounded-xl border border-[#E5DFEC] bg-white"
                >
                  {RELATIONSHIPS.map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <p className="text-sm font-medium text-[#1F1B24] mb-2">Access Level</p>
              <div className="flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={() => setAccessLevel('view')}
                  className={`min-h-[44px] px-4 rounded-xl border text-sm font-semibold ${
                    accessLevel === 'view'
                      ? 'bg-[#6A1B9A] text-white border-[#6A1B9A]'
                      : 'bg-[#FAF9F6] text-[#1F1B24] border-[#E5DFEC]'
                  }`}
                >
                  View Only (Recommended)
                </button>
                <button
                  type="button"
                  onClick={() => setAccessLevel('edit')}
                  className={`min-h-[44px] px-4 rounded-xl border text-sm font-semibold ${
                    accessLevel === 'edit'
                      ? 'bg-[#6A1B9A] text-white border-[#6A1B9A]'
                      : 'bg-[#FAF9F6] text-[#1F1B24] border-[#E5DFEC]'
                  }`}
                >
                  View &amp; Help Update
                </button>
              </div>
            </div>

            <div>
              <p className="text-sm font-medium text-[#1F1B24] mb-2">
                Choose what they can see
              </p>
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                {PERM_LABELS.map((item) => {
                  const checked = permissions[item.key];
                  return (
                    <label
                      key={item.key}
                      className="flex items-center gap-2.5 p-3 rounded-xl bg-[#FAF9F6] border border-[#E5DFEC] cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={(e) =>
                          setPermissions((prev) => ({ ...prev, [item.key]: e.target.checked }))
                        }
                        className="w-4 h-4 accent-[#6A1B9A]"
                      />
                      <span className="text-sm font-medium text-[#1F1B24]">{item.label}</span>
                    </label>
                  );
                })}
              </div>
            </div>

            <button
              type="submit"
              disabled={creatingInvite}
              className="min-h-[48px] px-6 rounded-xl bg-[#6A1B9A] text-white font-semibold hover:bg-[#53147A]"
            >
              {creatingInvite ? 'Creating Code...' : isDemo ? 'Create Demo Invite Code' : 'Generate Invite Code'}
            </button>
          </form>

          {/* Pending Invites */}
          {invitations.filter((i) => i.status === 'pending').length > 0 && (
            <div className="bg-white border border-[#E5DFEC] rounded-2xl p-6">
              <h2 className="font-display text-lg font-bold text-[#1F1B24] mb-3">
                Pending Invitations
              </h2>
              <div className="divide-y divide-[#E5DFEC]">
                {invitations
                  .filter((i) => i.status === 'pending')
                  .map((inv) => (
                    <div key={inv.invitationId} className="py-3 flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <p className="font-semibold text-[#1F1B24]">
                          {inv.invitedEmail} · {inv.relationship}
                        </p>
                        <p className="font-mono-num text-sm text-[#6A1B9A]">
                          Code: {inv.invitationId}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => copyCode(inv.invitationId)}
                          className="min-h-[40px] px-3 rounded-lg border border-[#E5DFEC] text-xs font-semibold"
                        >
                          Copy
                        </button>
                        {onRevokeInvite && (
                          <button
                            type="button"
                            onClick={() => onRevokeInvite(inv.invitationId)}
                            className="min-h-[40px] px-3 rounded-lg text-xs font-semibold text-[#D32F2F] border border-[#D32F2F]/30"
                          >
                            Cancel
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
              </div>
            </div>
          )}

          {/* Connected Family */}
          <div className="bg-white border border-[#E5DFEC] rounded-2xl p-6">
            <h2 className="font-display text-lg font-bold text-[#1F1B24] mb-3">
              Connected Family Members
            </h2>
            {activeConnections.length === 0 ? (
              <p className="text-sm text-[#5B5366]">
                No family members connected yet. Nobody can see your records until you invite them.
              </p>
            ) : (
              <div className="space-y-4">
                {activeConnections.map((conn) => (
                  <div
                    key={conn.connectionId}
                    className="p-4 rounded-xl bg-[#FAF9F6] border border-[#E5DFEC] space-y-3"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <p className="font-display font-bold text-lg text-[#1F1B24]">
                          {conn.familyMemberName}{' '}
                          <span className="text-sm font-normal text-[#5B5366]">
                            · {conn.relationship} · {conn.accessLevel === 'edit' ? 'Can Update' : 'View Only'}
                          </span>
                        </p>
                        <p className="text-xs text-[#5B5366]">{conn.familyMemberEmail}</p>
                      </div>
                      {onUpdateConnection && (
                        <button
                          type="button"
                          onClick={() => onUpdateConnection(conn.connectionId, { status: 'revoked' })}
                          className="inline-flex items-center gap-1.5 min-h-[42px] px-4 rounded-xl bg-white border border-[#D32F2F]/40 text-[#D32F2F] text-sm font-semibold hover:bg-[#D32F2F]/5"
                        >
                          <UserX className="w-4 h-4" />
                          Revoke Access
                        </button>
                      )}
                    </div>

                    {onUpdateConnection && (
                      <div className="flex flex-wrap gap-2 pt-2">
                        {PERM_LABELS.map((item) => {
                          const enabled = conn.permissions[item.key];
                          return (
                            <button
                              key={item.key}
                              type="button"
                              onClick={() =>
                                onUpdateConnection(conn.connectionId, {
                                  permissions: { ...conn.permissions, [item.key]: !enabled },
                                })
                              }
                              className={`min-h-[38px] px-3 rounded-lg text-xs font-semibold border ${
                                enabled
                                  ? 'bg-[#E8F5E9] text-[#0B4F46] border-[#00897B]/40'
                                  : 'bg-white text-[#5B5366] border-[#E5DFEC] line-through'
                              }`}
                            >
                              {item.label}
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
