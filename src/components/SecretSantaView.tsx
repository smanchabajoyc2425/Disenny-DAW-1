import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  CalendarClock,
  Check,
  Copy,
  Eye,
  EyeOff,
  Gift,
  Plus,
  Send,
  Shuffle,
  UserPlus,
  Users,
} from 'lucide-react';
import type { DrawFrequency, Plushie, SecretSantaGroup, Store } from '../types/plush.ts';
import { PlushVisual } from './PlushVisual.tsx';

interface SecretSantaViewProps {
  groups: SecretSantaGroup[];
  plushies: Plushie[];
  stores: Store[];
  wsConnected: boolean;
  userName: string;
  userColor: string;
  pendingSharePlushId: string | null;
  onClearPendingShare: () => void;
  onUpdateProfile: (name: string, color: string) => void;
  onCreateGroup: (payload: {
    name: string;
    city: string;
    budgetEur: number;
    drawFrequency: DrawFrequency;
    intervalMinutes: number;
    creatorName: string;
    creatorColor: string;
  }) => Promise<SecretSantaGroup>;
  onJoinGroup: (code: string, memberName: string, memberColor: string) => Promise<{ group: SecretSantaGroup; memberId: string }>;
  onToggleGroupWishlist: (groupId: string, memberId: string, plushId: string) => Promise<void>;
  onRunDraw: (groupId: string) => Promise<void>;
  onUpdateSchedule: (groupId: string, drawFrequency: DrawFrequency, intervalMinutes: number) => Promise<void>;
  onSendMessage: (
    groupId: string,
    payload: { senderId: string; senderName: string; senderColor: string; text: string; attachedPlushId?: string },
  ) => Promise<void>;
  onSelectPlush: (plush: Plushie) => void;
}

const AVATAR_COLORS = ['#BE185D', '#1D4ED8', '#0F766E', '#B45309', '#6D28D9', '#334155'];

const INTERVAL_PRESETS = [
  { label: 'Cada 2 minutos (prueba rápida)', minutes: 2 },
  { label: 'Cada 1 hora', minutes: 60 },
  { label: 'Cada 24 horas', minutes: 1440 },
  { label: 'Cada 7 días', minutes: 10080 },
  { label: 'Cada 14 días', minutes: 20160 },
  { label: 'Cada 30 días', minutes: 43200 },
];

function formatCountdown(targetMs: number | null, nowMs: number): string {
  if (!targetMs) return 'Sin programar';
  const diff = Math.max(0, targetMs - nowMs);
  if (diff === 0) return 'Ejecutando sorteo...';
  const totalSec = Math.floor(diff / 1000);
  const days = Math.floor(totalSec / 86400);
  const hours = Math.floor((totalSec % 86400) / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;
  if (days > 0) return `${days}d ${hours}h ${mins}m`;
  if (hours > 0) return `${hours}h ${mins}m ${secs}s`;
  return `${mins}m ${secs.toString().padStart(2, '0')}s`;
}

export const SecretSantaView: React.FC<SecretSantaViewProps> = ({
  groups,
  plushies,
  stores,
  wsConnected,
  userName,
  userColor,
  pendingSharePlushId,
  onClearPendingShare,
  onUpdateProfile,
  onCreateGroup,
  onJoinGroup,
  onToggleGroupWishlist,
  onRunDraw,
  onUpdateSchedule,
  onSendMessage,
  onSelectPlush,
}) => {
  const [selectedGroupId, setSelectedGroupId] = useState<string>(groups[0]?.id || '');
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [revealSecret, setRevealSecret] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);

  // Profile editor
  const [editingProfile, setEditingProfile] = useState(!userName);
  const [draftName, setDraftName] = useState(userName || 'Àlex');
  const [draftColor, setDraftColor] = useState(userColor || '#BE185D');

  // Create group state
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [newGroupName, setNewGroupName] = useState('');
  const [newGroupCity, setNewGroupCity] = useState('Barcelona');
  const [newGroupBudget, setNewGroupBudget] = useState('25');
  const [newDrawFrequency, setNewDrawFrequency] = useState<DrawFrequency>('manual');
  const [newIntervalMinutes, setNewIntervalMinutes] = useState(10080);

  // Join by code state
  const [joinCode, setJoinCode] = useState('');
  const [joinError, setJoinError] = useState('');

  // Chat state
  const [chatText, setChatText] = useState('');
  const [attachedPlushId, setAttachedPlushId] = useState<string>('');
  const [wishlistPickerId, setWishlistPickerId] = useState<string>(plushies[0]?.id || '');
  const [drawLoading, setDrawLoading] = useState(false);
  const [activeMemberOverrideId, setActiveMemberOverrideId] = useState<string>('');
  const chatEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const timer = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (!groups.some((g) => g.id === selectedGroupId) && groups.length > 0) {
      setSelectedGroupId(groups[0].id);
    }
  }, [groups, selectedGroupId]);

  useEffect(() => {
    if (pendingSharePlushId) {
      setAttachedPlushId(pendingSharePlushId);
    }
  }, [pendingSharePlushId]);

  const activeGroup = useMemo(
    () => groups.find((g) => g.id === selectedGroupId) || groups[0] || null,
    [groups, selectedGroupId],
  );

  useEffect(() => {
    setRevealSecret(false);
    setActiveMemberOverrideId('');
  }, [activeGroup?.id, activeGroup?.currentRound]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [activeGroup?.messages.length]);

  const plushById = useMemo(() => new Map(plushies.map((p) => [p.id, p])), [plushies]);
  const storeById = useMemo(() => new Map(stores.map((s) => [s.id, s])), [stores]);

  const currentMember = useMemo(() => {
    if (!activeGroup) return null;
    if (activeMemberOverrideId) {
      const found = activeGroup.members.find((m) => m.id === activeMemberOverrideId);
      if (found) return found;
    }
    return (
      activeGroup.members.find((m) => m.name.toLowerCase() === (userName || '').trim().toLowerCase()) || null
    );
  }, [activeGroup, activeMemberOverrideId, userName]);

  const myAssignment = useMemo(() => {
    if (!activeGroup?.currentDraw || !currentMember) return null;
    const pair = activeGroup.currentDraw.assignments.find((a) => a.giverId === currentMember.id);
    if (!pair) return null;
    return activeGroup.members.find((m) => m.id === pair.receiverId) || null;
  }, [activeGroup, currentMember]);

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    if (!draftName.trim()) return;
    onUpdateProfile(draftName.trim(), draftColor);
    setEditingProfile(false);
  };

  const handleCreateGroupSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newGroupName.trim()) return;
    const created = await onCreateGroup({
      name: newGroupName.trim(),
      city: newGroupCity.trim() || 'Barcelona',
      budgetEur: Number(newGroupBudget) || 25,
      drawFrequency: newDrawFrequency,
      intervalMinutes: newIntervalMinutes,
      creatorName: userName || draftName || 'Àlex',
      creatorColor: userColor || draftColor,
    });
    setSelectedGroupId(created.id);
    setShowCreateForm(false);
    setNewGroupName('');
  };

  const handleJoinSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setJoinError('');
    if (!joinCode.trim()) return;
    try {
      const res = await onJoinGroup(joinCode.trim(), userName || draftName || 'Àlex', userColor || draftColor);
      setSelectedGroupId(res.group.id);
      setJoinCode('');
    } catch (err) {
      setJoinError(err instanceof Error ? err.message : 'No se pudo unir al grupo.');
    }
  };

  const handleJoinCurrentGroup = async () => {
    if (!activeGroup) return;
    const nameToUse = (userName || draftName || 'Invitado').trim();
    if (!userName) {
      onUpdateProfile(nameToUse, draftColor);
    }
    await onJoinGroup(activeGroup.code, nameToUse, userColor || draftColor);
  };

  const handleSendChat = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeGroup) return;
    if (!chatText.trim() && !attachedPlushId) return;
    const sender = currentMember || {
      id: 'guest',
      name: userName || draftName || 'Invitado',
      color: userColor || draftColor,
    };
    await onSendMessage(activeGroup.id, {
      senderId: sender.id,
      senderName: sender.name,
      senderColor: sender.color,
      text: chatText.trim(),
      attachedPlushId: attachedPlushId || undefined,
    });
    setChatText('');
    setAttachedPlushId('');
    if (pendingSharePlushId) {
      onClearPendingShare();
    }
  };

  const handleCopyCode = (code: string) => {
    navigator.clipboard?.writeText(code).catch(() => {});
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 2000);
  };

  const handleRunManualDraw = async () => {
    if (!activeGroup) return;
    setDrawLoading(true);
    try {
      await onRunDraw(activeGroup.id);
      setRevealSecret(false);
    } finally {
      setDrawLoading(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      {/* Page Title */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-5 border-b border-zinc-200">
        <div className="space-y-1">
          <p className="text-xs font-medium text-[#BE185D]">
            Grupos en Tiempo Real <span aria-hidden="true">·</span>{' '}
            {wsConnected ? 'Chat en directo conectado' : 'Reconectando chat...'}
          </p>
          <h1 className="font-display text-3xl font-bold text-zinc-900">
            Amigo Invisible y Chat de Peluches
          </h1>
          <p className="text-sm text-zinc-600">
            Crea un grupo con tus amigos, elegid vuestros peluches deseados y realizad el sorteo cuando
            decidáis o automáticamente cada cierto tiempo.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowCreateForm((v) => !v)}
          className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-[#BE185D] rounded-lg hover:bg-[#9D174D] whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
          Crear nuevo grupo
        </button>
      </div>

      {/* Create Group Panel */}
      {showCreateForm && (
        <form
          onSubmit={handleCreateGroupSubmit}
          className="bg-white border border-zinc-200 rounded-2xl p-6 space-y-4"
        >
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-bold text-zinc-900">Nuevo grupo de Amigo Invisible</h2>
            <button
              type="button"
              onClick={() => setShowCreateForm(false)}
              className="text-xs text-zinc-500 hover:text-zinc-900 cursor-pointer"
            >
              Cerrar
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <label className="block text-xs font-medium text-zinc-700 mb-1">Nombre del grupo *</label>
              <input
                type="text"
                required
                value={newGroupName}
                onChange={(e) => setNewGroupName(e.target.value)}
                placeholder="Ej: Amigos de Gràcia"
                className="w-full h-10 px-3 text-sm bg-[#F8F8FA] border border-zinc-200 rounded-lg focus:outline-none focus:border-[#BE185D]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-700 mb-1">Ciudad habitual</label>
              <input
                type="text"
                value={newGroupCity}
                onChange={(e) => setNewGroupCity(e.target.value)}
                placeholder="Barcelona"
                className="w-full h-10 px-3 text-sm bg-[#F8F8FA] border border-zinc-200 rounded-lg focus:outline-none focus:border-[#BE185D]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-700 mb-1">Presupuesto máximo (€)</label>
              <input
                type="number"
                min="5"
                value={newGroupBudget}
                onChange={(e) => setNewGroupBudget(e.target.value)}
                className="w-full h-10 px-3 text-sm bg-[#F8F8FA] border border-zinc-200 rounded-lg tabular-nums focus:outline-none focus:border-[#BE185D]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-700 mb-1">Modo de sorteo</label>
              <select
                value={newDrawFrequency}
                onChange={(e) => setNewDrawFrequency(e.target.value as DrawFrequency)}
                className="w-full h-10 px-3 text-sm bg-[#F8F8FA] border border-zinc-200 rounded-lg focus:outline-none focus:border-[#BE185D]"
              >
                <option value="manual">Manual (cuando tú decidas)</option>
                <option value="interval">Automático cada X tiempo</option>
              </select>
            </div>
            {newDrawFrequency === 'interval' && (
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-zinc-700 mb-1">
                  Frecuencia automática del sorteo
                </label>
                <select
                  value={newIntervalMinutes}
                  onChange={(e) => setNewIntervalMinutes(Number(e.target.value))}
                  className="w-full h-10 px-3 text-sm bg-[#F8F8FA] border border-zinc-200 rounded-lg focus:outline-none focus:border-[#BE185D]"
                >
                  {INTERVAL_PRESETS.map((p) => (
                    <option key={p.minutes} value={p.minutes}>
                      {p.label}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>
          <div className="flex justify-end">
            <button
              type="submit"
              className="px-5 py-2.5 text-xs font-semibold text-white bg-[#BE185D] rounded-lg hover:bg-[#9D174D] cursor-pointer"
            >
              Crear grupo y abrir chat
            </button>
          </div>
        </form>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Identity + Groups List + Join by Code */}
        <aside className="lg:col-span-4 space-y-5">
          {/* User Identity Card */}
          <div className="bg-white border border-zinc-200 rounded-xl p-5 space-y-3">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold text-zinc-900">Tu perfil en el sorteo</p>
              <button
                type="button"
                onClick={() => setEditingProfile((v) => !v)}
                className="text-xs font-medium text-[#BE185D] hover:underline cursor-pointer"
              >
                {editingProfile ? 'Cerrar' : 'Cambiar'}
              </button>
            </div>

            {editingProfile ? (
              <form onSubmit={handleSaveProfile} className="space-y-3">
                <input
                  type="text"
                  value={draftName}
                  onChange={(e) => setDraftName(e.target.value)}
                  placeholder="Tu nombre"
                  required
                  className="w-full h-9 px-3 text-sm bg-[#F8F8FA] border border-zinc-200 rounded-lg focus:outline-none focus:border-[#BE185D]"
                />
                <div className="flex items-center gap-2">
                  {AVATAR_COLORS.map((hex) => (
                    <button
                      key={hex}
                      type="button"
                      onClick={() => setDraftColor(hex)}
                      aria-label={`Color ${hex}`}
                      className={`w-6 h-6 rounded-full border-2 cursor-pointer ${
                        draftColor === hex ? 'border-zinc-900' : 'border-transparent'
                      }`}
                      style={{ backgroundColor: hex }}
                    />
                  ))}
                </div>
                <button
                  type="submit"
                  className="w-full py-2 text-xs font-semibold text-white bg-zinc-900 rounded-lg hover:bg-zinc-800 cursor-pointer"
                >
                  Guardar perfil
                </button>
              </form>
            ) : (
              <div className="flex items-center gap-3">
                <span
                  className="w-9 h-9 rounded-full flex items-center justify-center text-white text-sm font-bold shrink-0"
                  style={{ backgroundColor: userColor }}
                >
                  {(userName || 'A').charAt(0).toUpperCase()}
                </span>
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-zinc-900 truncate">{userName || 'Invitado'}</p>
                  <p className="text-xs text-zinc-500">Usado en chat y sorteos</p>
                </div>
              </div>
            )}
          </div>

          {/* Join by Code */}
          <form onSubmit={handleJoinSubmit} className="bg-white border border-zinc-200 rounded-xl p-5 space-y-3">
            <label htmlFor="join-code-input" className="block text-xs font-semibold text-zinc-900">
              Unirse a un grupo con código
            </label>
            <div className="flex gap-2">
              <input
                id="join-code-input"
                type="text"
                value={joinCode}
                onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                placeholder="Ej: BCN-2026"
                className="flex-1 h-9 px-3 text-xs font-mono uppercase bg-[#F8F8FA] border border-zinc-200 rounded-lg focus:outline-none focus:border-[#BE185D]"
              />
              <button
                type="submit"
                className="px-3.5 h-9 text-xs font-semibold text-white bg-zinc-900 rounded-lg hover:bg-zinc-800 whitespace-nowrap shrink-0 cursor-pointer"
              >
                Unirse
              </button>
            </div>
            {joinError && <p className="text-xs text-red-600">{joinError}</p>}
          </form>

          {/* Groups Selector */}
          <div className="bg-white border border-zinc-200 rounded-xl overflow-hidden">
            <div className="px-5 py-3.5 border-b border-zinc-100">
              <p className="text-xs font-semibold text-zinc-900">Grupos activos ({groups.length})</p>
            </div>
            <div className="divide-y divide-zinc-100">
              {groups.map((grp) => {
                const isSelected = activeGroup?.id === grp.id;
                return (
                  <button
                    key={grp.id}
                    type="button"
                    onClick={() => setSelectedGroupId(grp.id)}
                    className={`w-full px-5 py-3.5 text-left transition-colors cursor-pointer ${
                      isSelected ? 'bg-[#BE185D]/6' : 'hover:bg-zinc-50'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className={`text-sm font-semibold truncate ${isSelected ? 'text-[#BE185D]' : 'text-zinc-900'}`}>
                        {grp.name}
                      </span>
                      <span className="text-[11px] font-mono text-zinc-500 shrink-0">{grp.code}</span>
                    </div>
                    <p className="text-xs text-zinc-500 mt-0.5">
                      {grp.members.length} personas <span aria-hidden="true">·</span> Tope {grp.budgetEur} €{' '}
                      <span aria-hidden="true">·</span>{' '}
                      {grp.drawFrequency === 'interval' ? 'Automático' : 'Manual'}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>
        </aside>

        {/* Right Main Column: Group Workspace + Secret Draw + Live Chat */}
        {activeGroup ? (
          <div className="lg:col-span-8 space-y-6">
            {/* Group Header & Draw Control Bar */}
            <section className="bg-white border border-zinc-200 rounded-2xl p-6 space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                    <h2 className="font-display text-2xl font-bold text-zinc-900">{activeGroup.name}</h2>
                    <button
                      type="button"
                      onClick={() => handleCopyCode(activeGroup.code)}
                      className="inline-flex items-center gap-1.5 text-xs font-mono font-medium text-zinc-600 hover:text-[#BE185D] cursor-pointer"
                    >
                      {copiedCode ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                      Código: {activeGroup.code}
                    </button>
                  </div>
                  <p className="text-xs text-zinc-500">
                    Ciudad: {activeGroup.city} <span aria-hidden="true">·</span> Presupuesto máx.:{' '}
                    <span className="tabular-nums font-medium text-zinc-800">{activeGroup.budgetEur} €</span>{' '}
                    <span aria-hidden="true">·</span> Ronda actual:{' '}
                    <span className="tabular-nums font-medium text-zinc-800">#{activeGroup.currentRound}</span>
                  </p>
                </div>

                {!currentMember ? (
                  <button
                    type="button"
                    onClick={handleJoinCurrentGroup}
                    className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-[#BE185D] rounded-lg hover:bg-[#9D174D] whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <UserPlus className="w-4 h-4" aria-hidden="true" />
                    Unirme como {userName || draftName}
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={handleRunManualDraw}
                    disabled={drawLoading || activeGroup.members.length < 2}
                    className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-zinc-900 rounded-lg hover:bg-zinc-800 disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Shuffle className="w-4 h-4" aria-hidden="true" />
                    {drawLoading
                      ? 'Sorteando...'
                      : activeGroup.currentRound > 0
                      ? 'Nuevo sorteo ahora'
                      : 'Realizar sorteo ahora'}
                  </button>
                )}
              </div>

              {/* Draw Scheduling Configuration */}
              <div className="pt-4 border-t border-zinc-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-center gap-2.5 text-xs text-zinc-700">
                  <CalendarClock className="w-4 h-4 text-[#BE185D] shrink-0" aria-hidden="true" />
                  {activeGroup.drawFrequency === 'interval' ? (
                    <span>
                      Sorteo automático cada{' '}
                      <strong>
                        {activeGroup.intervalMinutes >= 1440
                          ? `${Math.round(activeGroup.intervalMinutes / 1440)} días`
                          : activeGroup.intervalMinutes >= 60
                          ? `${Math.round(activeGroup.intervalMinutes / 60)} h`
                          : `${activeGroup.intervalMinutes} min`}
                      </strong>{' '}
                      <span aria-hidden="true">·</span> Próximo en:{' '}
                      <span className="font-mono font-semibold text-zinc-900 tabular-nums">
                        {formatCountdown(activeGroup.nextDrawAt, nowMs)}
                      </span>
                    </span>
                  ) : (
                    <span>Modo manual: el sorteo se lanza cuando el grupo lo decida.</span>
                  )}
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <select
                    aria-label="Cambiar programación del sorteo"
                    value={
                      activeGroup.drawFrequency === 'manual' ? 'manual' : String(activeGroup.intervalMinutes)
                    }
                    onChange={(e) => {
                      const val = e.target.value;
                      if (val === 'manual') {
                        onUpdateSchedule(activeGroup.id, 'manual', 10080);
                      } else {
                        onUpdateSchedule(activeGroup.id, 'interval', Number(val));
                      }
                    }}
                    className="h-9 px-3 text-xs font-medium bg-[#F8F8FA] border border-zinc-200 rounded-lg text-zinc-800 focus:outline-none focus:border-[#BE185D]"
                  >
                    <option value="manual">Manual (cuando decidas)</option>
                    {INTERVAL_PRESETS.map((p) => (
                      <option key={p.minutes} value={String(p.minutes)}>
                        Auto: {p.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </section>

            {/* Secret Santa Result Card + Member Switcher */}
            <section className="bg-white border border-zinc-200 rounded-2xl p-6 space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <Gift className="w-5 h-5 text-[#BE185D]" aria-hidden="true" />
                  <h3 className="font-display text-lg font-bold text-zinc-900">
                    Tu resultado secreto (Ronda #{activeGroup.currentRound})
                  </h3>
                </div>

                {/* Helpful switcher to preview as any member in the group */}
                <div className="flex items-center gap-2 text-xs">
                  <label htmlFor="member-perspective" className="text-zinc-500">
                    Viendo como:
                  </label>
                  <select
                    id="member-perspective"
                    value={currentMember?.id || ''}
                    onChange={(e) => {
                      setActiveMemberOverrideId(e.target.value);
                      setRevealSecret(false);
                    }}
                    className="h-8 px-2.5 text-xs font-medium bg-[#F8F8FA] border border-zinc-200 rounded-lg"
                  >
                    {!currentMember && <option value="">Selecciona o únete</option>}
                    {activeGroup.members.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {!currentMember ? (
                <p className="text-xs text-zinc-500">
                  Únete al grupo o selecciona tu perfil arriba para participar en el sorteo y ver a quién te ha
                  tocado regalar un peluche.
                </p>
              ) : !activeGroup.currentDraw ? (
                <div className="p-5 bg-[#F8F8FA] border border-zinc-200 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <p className="text-xs text-zinc-600">
                    Aún no se ha realizado ningún sorteo en este grupo. Se necesitan al menos 2 miembros (actualmente{' '}
                    {activeGroup.members.length}).
                  </p>
                </div>
              ) : !myAssignment ? (
                <p className="text-xs text-zinc-600">
                  Te uniste después de la última ronda. Pulsa «Nuevo sorteo ahora» para incluirte en la siguiente ronda.
                </p>
              ) : (
                <div className="p-5 bg-[#F8F8FA] border border-zinc-200 rounded-xl space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <p className="text-xs text-zinc-500">
                        Solo tú puedes ver este resultado para mantener el secreto del grupo
                      </p>
                      {revealSecret ? (
                        <p className="font-display text-xl font-bold text-zinc-900 mt-1">
                          Te toca regalar un peluche a:{' '}
                          <span className="text-[#BE185D]">{myAssignment.name}</span>
                        </p>
                      ) : (
                        <p className="text-sm font-semibold text-zinc-800 mt-1">
                          Resultado cifrado para {currentMember.name}
                        </p>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => setRevealSecret((v) => !v)}
                      className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#BE185D] rounded-lg hover:bg-[#9D174D] whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      {revealSecret ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      {revealSecret ? 'Ocultar nombre' : 'Ver mi Amigo Invisible'}
                    </button>
                  </div>

                  {revealSecret && (
                    <div className="pt-4 border-t border-zinc-200 space-y-3">
                      <p className="text-xs font-semibold text-zinc-900">
                        Peluches que desea {myAssignment.name}:
                      </p>
                      {myAssignment.wishlistPlushIds.length === 0 ? (
                        <p className="text-xs text-zinc-500">
                          {myAssignment.name} todavía no ha marcado peluches favoritos. Puedes elegir cualquiera del
                          catálogo por debajo de {activeGroup.budgetEur} €.
                        </p>
                      ) : (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          {myAssignment.wishlistPlushIds.map((pid) => {
                            const plush = plushById.get(pid);
                            if (!plush) return null;
                            const bcnStores = plush.availability
                              .map((a) => storeById.get(a.storeId))
                              .filter((s): s is Store => Boolean(s && s.city === 'Barcelona'));
                            return (
                              <button
                                key={pid}
                                type="button"
                                onClick={() => onSelectPlush(plush)}
                                className="flex items-center gap-3 p-3 bg-white border border-zinc-200 rounded-xl text-left hover:border-[#BE185D] transition-colors cursor-pointer"
                              >
                                <div className="w-16 h-12 rounded-lg overflow-hidden shrink-0 bg-[#F4F4F5]">
                                  <PlushVisual plush={plush} />
                                </div>
                                <div className="min-w-0">
                                  <p className="text-xs font-semibold text-zinc-900 truncate">{plush.name}</p>
                                  <p className="text-[11px] text-zinc-500 truncate">
                                    {bcnStores.length > 0
                                      ? `En Barcelona: ${bcnStores[0].name}`
                                      : `${plush.availability.length} tiendas`}
                                  </p>
                                </div>
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}
            </section>

            {/* Participants & Personal Group Wishlist */}
            <section className="bg-white border border-zinc-200 rounded-2xl p-6 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <Users className="w-4 h-4 text-zinc-700" aria-hidden="true" />
                  <h3 className="font-display text-base font-bold text-zinc-900">
                    Participantes y lista de peluches deseados ({activeGroup.members.length})
                  </h3>
                </div>

                {currentMember && (
                  <div className="flex items-center gap-2">
                    <select
                      aria-label="Elegir peluche para mi lista del grupo"
                      value={wishlistPickerId}
                      onChange={(e) => setWishlistPickerId(e.target.value)}
                      className="h-9 px-2.5 text-xs bg-[#F8F8FA] border border-zinc-200 rounded-lg max-w-[210px]"
                    >
                      {plushies.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name} ({p.referencePriceEur.toFixed(0)} €)
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      onClick={() => onToggleGroupWishlist(activeGroup.id, currentMember.id, wishlistPickerId)}
                      className="px-3 h-9 text-xs font-semibold text-white bg-zinc-900 rounded-lg hover:bg-zinc-800 whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      {currentMember.wishlistPlushIds.includes(wishlistPickerId) ? 'Quitar mío' : 'Añadir a mis deseos'}
                    </button>
                  </div>
                )}
              </div>

              <div className="divide-y divide-zinc-100 border border-zinc-200 rounded-xl overflow-hidden">
                {activeGroup.members.map((member) => (
                  <div key={member.id} className="p-3.5 bg-white flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <span
                        className="w-7 h-7 rounded-full flex items-center justify-center text-white text-xs font-bold shrink-0"
                        style={{ backgroundColor: member.color }}
                      >
                        {member.name.charAt(0).toUpperCase()}
                      </span>
                      <span className="text-sm font-medium text-zinc-900">{member.name}</span>
                    </div>
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-zinc-500">
                      <span>Quiere:</span>
                      {member.wishlistPlushIds.length === 0 ? (
                        <span>Cualquier peluche</span>
                      ) : (
                        member.wishlistPlushIds.map((pid, idx) => {
                          const p = plushById.get(pid);
                          if (!p) return null;
                          return (
                            <React.Fragment key={pid}>
                              {idx > 0 && <span aria-hidden="true">·</span>}
                              <button
                                type="button"
                                onClick={() => onSelectPlush(p)}
                                className="font-medium text-zinc-800 hover:text-[#BE185D] underline-offset-2 hover:underline cursor-pointer"
                              >
                                {p.name}
                              </button>
                            </React.Fragment>
                          );
                        })
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </section>

            {/* Real-Time Group Chat */}
            <section className="bg-white border border-zinc-200 rounded-2xl overflow-hidden flex flex-col">
              <div className="px-6 py-4 border-b border-zinc-200 flex items-center justify-between">
                <div>
                  <h3 className="font-display text-base font-bold text-zinc-900">Chat del grupo</h3>
                  <p className="text-xs text-zinc-500">
                    Comparte peluches del catálogo, pistas o tiendas de Barcelona donde los habéis visto
                  </p>
                </div>
                <span className="text-xs font-medium text-zinc-500 tabular-nums">
                  {activeGroup.messages.length} mensajes
                </span>
              </div>

              <div className="h-80 overflow-y-auto p-5 space-y-3.5 bg-[#F8F8FA]">
                {activeGroup.messages.map((msg) => {
                  const attachedPlush = msg.attachedPlushId ? plushById.get(msg.attachedPlushId) : undefined;
                  if (msg.isSystem) {
                    return (
                      <div key={msg.id} className="text-center py-1">
                        <p className="inline-block text-xs text-zinc-500 bg-white border border-zinc-200 rounded-lg px-3 py-1.5">
                          {msg.text}
                        </p>
                      </div>
                    );
                  }
                  const isMine = currentMember ? msg.senderId === currentMember.id : msg.senderName === userName;
                  return (
                    <div key={msg.id} className={`flex flex-col ${isMine ? 'items-end' : 'items-start'}`}>
                      <div className="flex items-center gap-2 mb-1 text-[11px] text-zinc-500">
                        <span className="font-semibold text-zinc-700">{msg.senderName}</span>
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums">
                          {new Date(msg.createdAt).toLocaleTimeString('es-ES', {
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </span>
                      </div>
                      <div
                        className={`max-w-md rounded-xl px-4 py-2.5 text-sm space-y-2 ${
                          isMine
                            ? 'bg-zinc-900 text-white'
                            : 'bg-white border border-zinc-200 text-zinc-900'
                        }`}
                      >
                        {msg.text && <p className="leading-relaxed">{msg.text}</p>}
                        {attachedPlush && (
                          <button
                            type="button"
                            onClick={() => onSelectPlush(attachedPlush)}
                            className={`w-full flex items-center gap-3 p-2 rounded-lg text-left transition-colors cursor-pointer ${
                              isMine
                                ? 'bg-white/10 hover:bg-white/15 text-white'
                                : 'bg-[#F8F8FA] hover:bg-zinc-100 text-zinc-900'
                            }`}
                          >
                            <div className="w-12 h-9 rounded overflow-hidden shrink-0 bg-[#F4F4F5]">
                              <PlushVisual plush={attachedPlush} />
                            </div>
                            <div className="min-w-0">
                              <p className="text-xs font-semibold truncate">{attachedPlush.name}</p>
                              <p className={`text-[11px] truncate ${isMine ? 'text-zinc-300' : 'text-zinc-500'}`}>
                                {attachedPlush.brand} · {attachedPlush.referencePriceEur.toFixed(2)} € · Ver tiendas
                              </p>
                            </div>
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
                <div ref={chatEndRef} />
              </div>

              <form onSubmit={handleSendChat} className="p-4 bg-white border-t border-zinc-200 space-y-3">
                <div className="flex flex-wrap items-center gap-2">
                  <label htmlFor="chat-plush-attach" className="text-xs text-zinc-500 whitespace-nowrap">
                    Adjuntar peluche:
                  </label>
                  <select
                    id="chat-plush-attach"
                    value={attachedPlushId}
                    onChange={(e) => setAttachedPlushId(e.target.value)}
                    className="h-8 px-2.5 text-xs bg-[#F8F8FA] border border-zinc-200 rounded-lg max-w-xs"
                  >
                    <option value="">Ninguno</option>
                    {plushies.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} ({p.brand})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex gap-2">
                  <input
                    type="text"
                    value={chatText}
                    onChange={(e) => setChatText(e.target.value)}
                    placeholder={`Escribe un mensaje en ${activeGroup.name}...`}
                    className="flex-1 h-10 px-3.5 text-sm bg-[#F8F8FA] border border-zinc-200 rounded-lg focus:outline-none focus:border-[#BE185D]"
                  />
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1.5 px-4 h-10 text-xs font-semibold text-white bg-[#BE185D] rounded-lg hover:bg-[#9D174D] whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Send className="w-3.5 h-3.5" aria-hidden="true" />
                    Enviar
                  </button>
                </div>
              </form>
            </section>
          </div>
        ) : (
          <div className="lg:col-span-8 bg-white border border-zinc-200 rounded-2xl p-12 text-center">
            <p className="text-sm text-zinc-500">Crea un grupo o únete con un código para empezar.</p>
          </div>
        )}
      </div>
    </div>
  );
};
