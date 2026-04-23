'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import {
  Phone, PhoneOff, Mic, MicOff, ShieldCheck, X,
  StickyNote, UserRound, Check, Send,
} from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useCall } from '@/providers/call-provider';
import { toast } from 'sonner';
import useSWR, { mutate as globalMutate } from 'swr';

const fetcher = (url: string) => fetch(url).then((r) => r.json());

export function CallConfirmDialog() {
  const t = useTranslations('Chat');
  const callCtx = useCall();

  if (!callCtx || callCtx.status !== 'confirming' || !callCtx.contact) return null;
  const { contact, fromNumber, availableNumbers, setFromNumber, startCall, dismiss } = callCtx;
  const hasMultipleNumbers = availableNumbers.length > 1;

  return (
    <Dialog open onOpenChange={(v) => { if (!v) dismiss(); }}>
      <DialogContent className="sm:max-w-[400px] p-0 overflow-hidden gap-0">
        <DialogTitle className="sr-only">{t('voice_call')}</DialogTitle>
        <div className="px-6 pt-6 pb-4">
          <h2 className="text-lg font-semibold">{t('voice_call')}</h2>
          <p className="text-sm text-muted-foreground mt-1">
            {t('voice_call_confirm_subtitle')}
          </p>
        </div>

        {}
        <div className="mx-6 rounded-xl bg-muted/50 border border-border/50 p-4">
          <div className="flex items-center gap-3">
            <Avatar className="h-12 w-12">
              <AvatarImage src={contact.avatar} alt={contact.name} />
              <AvatarFallback className="text-base">
                {contact.name?.substring(0, 2).toUpperCase() || '?'}
              </AvatarFallback>
            </Avatar>
            <div className="min-w-0 flex-1">
              <p className="font-semibold text-sm truncate">{contact.name}</p>
              <p className="text-sm text-muted-foreground font-mono">{contact.number}</p>
            </div>
          </div>
        </div>

        {}
        {availableNumbers.length > 0 && (
          <div className="mx-6 mt-3">
            <p className="text-xs font-medium text-muted-foreground mb-2">{t('voice_call_from_label')}</p>
            {hasMultipleNumbers ? (
              <div className="space-y-1.5">
                {availableNumbers.map((num) => (
                  <button
                    key={num.phoneNumber}
                    onClick={() => setFromNumber(num.phoneNumber)}
                    className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg border text-left transition-all ${
                      fromNumber === num.phoneNumber
                        ? 'border-emerald-500/50 bg-emerald-500/5 ring-1 ring-emerald-500/20'
                        : 'border-border/50 bg-muted/30 hover:bg-muted/50'
                    }`}
                  >
                    <div className={`h-8 w-8 rounded-full flex items-center justify-center shrink-0 ${
                      fromNumber === num.phoneNumber
                        ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                        : 'bg-muted text-muted-foreground'
                    }`}>
                      <Phone className="h-3.5 w-3.5" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-mono font-medium truncate">{num.phoneNumber}</p>
                      {num.friendlyName && (
                        <p className="text-[11px] text-muted-foreground truncate">{num.friendlyName}</p>
                      )}
                    </div>
                    {fromNumber === num.phoneNumber && (
                      <Check className="h-4 w-4 text-emerald-500 shrink-0" />
                    )}
                  </button>
                ))}
              </div>
            ) : (
              <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-muted/30 border border-border/50">
                <Phone className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                <p className="text-sm font-mono">{fromNumber}</p>
                {availableNumbers[0]?.friendlyName && (
                  <span className="text-[11px] text-muted-foreground ml-auto">{availableNumbers[0].friendlyName}</span>
                )}
              </div>
            )}
          </div>
        )}

        {}
        <div className="mx-6 mt-3 flex items-start gap-2.5 rounded-lg bg-blue-50 dark:bg-blue-950/30 border border-blue-200/50 dark:border-blue-800/30 px-3.5 py-2.5">
          <ShieldCheck className="h-4 w-4 text-blue-500 mt-0.5 shrink-0" />
          <p className="text-xs text-blue-700 dark:text-blue-300 leading-relaxed">
            {t('voice_call_recording_notice')}
          </p>
        </div>

        {}
        <div className="flex items-center justify-end gap-3 px-6 py-4 mt-2">
          <Button variant="ghost" onClick={dismiss} className="px-5">
            {t('cancel_btn')}
          </Button>
          <Button
            onClick={startCall}
            disabled={!fromNumber}
            className="px-5 bg-green-600 hover:bg-green-700 text-white gap-2"
          >
            <Phone className="h-4 w-4" />
            {t('voice_call_start')}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

type FunnelStage = { id: number; name: string; emoji: string; order: number };
type TeamMemberEntry = { user: { id: number; name: string; email: string } };
type ContactCRM = {
  id: number;
  name: string;
  funnelStage: FunnelStage | null;
  assignedUser: { id: number; name: string } | null;
  notes: string | null;
};

export function FloatingCallCard() {
  const t = useTranslations('Chat');
  const callCtx = useCall();
  if (!callCtx) return null;
  const { status, contact, elapsed, isMuted, hangup, toggleMute, dismiss } = callCtx;
  const cardRef = useRef<HTMLDivElement>(null);
  const innerRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<{ startX: number; startY: number; origX: number; origY: number } | null>(null);
  const [pos, setPos] = useState<{ x: number; y: number } | null>(null);
  const [expandedAction, setExpandedAction] = useState<string | null>(null);
  const [noteText, setNoteText] = useState('');
  const [savingNote, setSavingNote] = useState(false);

  const jid = contact?.jid;
  const { data: crmContact, mutate: mutateCRM } = useSWR<ContactCRM>(
    jid ? `/api/contacts/by-chat?jid=${jid}` : null,
    fetcher,
  );
  const { data: funnelStages } = useSWR<FunnelStage[]>(
    crmContact ? '/api/funnel-stages' : null,
    fetcher,
  );
  const { data: teamData } = useSWR<{ teamMembers: TeamMemberEntry[] }>(
    crmContact ? '/api/team' : null,
    fetcher,
  );

  const contactId = crmContact?.id;
  const members = teamData?.teamMembers?.map((tm) => tm.user) || [];

  
  useEffect(() => {
    if (crmContact?.notes && !noteText) {
      setNoteText(crmContact.notes);
    }
  }, [crmContact?.notes]);

  
  useEffect(() => {
    if (status !== 'idle' && status !== 'confirming' && !pos) {
      setPos({ x: window.innerWidth - 420, y: window.innerHeight - 200 });
    }
    if (status === 'idle') {
      setPos(null);
      setExpandedAction(null);
      setNoteText('');
    }
  }, [status, pos]);

  useEffect(() => {
    if (!innerRef.current || !pos) return;
    const timer = setTimeout(() => {
      const rect = innerRef.current!.getBoundingClientRect();
      const overflow = rect.bottom - window.innerHeight + 16;
      if (overflow > 0) {
        setPos((prev) => prev ? { ...prev, y: Math.max(16, prev.y - overflow) } : prev);
      }
    }, 50);
    return () => clearTimeout(timer);
  }, [expandedAction, pos]);

  const onPointerDown = useCallback((e: React.PointerEvent) => {
    if (!cardRef.current) return;
    e.preventDefault();
    cardRef.current.setPointerCapture(e.pointerId);
    dragRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      origX: pos?.x ?? 0,
      origY: pos?.y ?? 0,
    };
  }, [pos]);

  const onPointerMove = useCallback((e: React.PointerEvent) => {
    if (!dragRef.current) return;
    const dx = e.clientX - dragRef.current.startX;
    const dy = e.clientY - dragRef.current.startY;
    setPos({
      x: Math.max(0, Math.min(window.innerWidth - 400, dragRef.current.origX + dx)),
      y: Math.max(0, Math.min(window.innerHeight - 80, dragRef.current.origY + dy)),
    });
  }, []);

  const onPointerUp = useCallback(() => {
    dragRef.current = null;
  }, []);

  

  const handleSetStage = async (stageId: number | null) => {
    if (!contactId) return;
    try {
      await fetch(`/api/contacts/${contactId}/funnel-stage`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ stageId }),
      });
      mutateCRM();
      globalMutate((key: string) => typeof key === 'string' && key.includes('/api/contacts'), undefined, { revalidate: true });
      toast.success(t('call_stage_updated'));
    } catch {
      toast.error(t('funnel_stage_error'));
    }
    setExpandedAction(null);
  };

  const handleAssignAgent = async (agentId: number | null) => {
    if (!contactId) return;
    try {
      await fetch(`/api/contacts/${contactId}/assign-agent`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ agentId }),
      });
      mutateCRM();
      toast.success(t('call_agent_updated'));
    } catch {
      toast.error('Error');
    }
    setExpandedAction(null);
  };

  const handleSaveNote = async () => {
    if (!contactId || !noteText.trim()) return;
    setSavingNote(true);
    try {
      await fetch(`/api/contacts/${contactId}/notes`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ notes: noteText }),
      });
      mutateCRM();
      toast.success(t('call_note_saved'));
    } catch {
      toast.error(t('call_note_error'));
    }
    setSavingNote(false);
  };

  const togglePanel = (panel: string) => {
    setExpandedAction((prev) => prev === panel ? null : panel);
  };

  if (!contact || status === 'idle' || status === 'confirming' || !pos) return null;

  const isActive = status === 'connecting' || status === 'ringing' || status === 'in-progress';
  const isEnded = status === 'completed' || status === 'failed';

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const statusText = () => {
    switch (status) {
      case 'connecting': return t('calling');
      case 'ringing': return t('calling');
      case 'in-progress': return `${t('in_call')} – ${formatTime(elapsed)}`;
      case 'completed': return `${t('call_ended')} – ${formatTime(elapsed)}`;
      case 'failed': return t('voice_call_failed');
      default: return '';
    }
  };

  return (
    <div
      ref={cardRef}
      className="fixed z-[9999] select-none transition-[top] duration-300 ease-out"
      style={{ left: pos.x, top: pos.y }}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
    >
      <div
        ref={innerRef}
        className="w-[380px] rounded-[20px] bg-zinc-900/90 backdrop-blur-2xl shadow-2xl shadow-black/50 border border-white/[0.08] overflow-hidden"
      >

        <div
          onPointerDown={onPointerDown}
          className="flex items-center justify-center pt-2.5 pb-1 cursor-grab active:cursor-grabbing"
        >
          <div className="w-9 h-[5px] rounded-full bg-white/20" />
        </div>

        <div className="flex items-center gap-3 px-5 pt-1 pb-4">
          <div className="flex-1 min-w-0">
            <p className="text-[17px] font-bold text-white truncate leading-tight">{contact.name}</p>
            <p className="text-[13px] text-zinc-400 leading-tight mt-0.5">
              {statusText()}
              {(status === 'connecting' || status === 'ringing') && (
                <span className="inline-flex gap-0.5 ml-1 align-middle">
                  <span className="w-1 h-1 bg-zinc-400 rounded-full animate-bounce [animation-delay:0ms] inline-block" />
                  <span className="w-1 h-1 bg-zinc-400 rounded-full animate-bounce [animation-delay:150ms] inline-block" />
                  <span className="w-1 h-1 bg-zinc-400 rounded-full animate-bounce [animation-delay:300ms] inline-block" />
                </span>
              )}
            </p>
          </div>

          {isActive && (
            <button
              onClick={hangup}
              className="shrink-0 h-11 w-11 rounded-full bg-red-500 hover:bg-red-600 active:scale-90 transition-all flex items-center justify-center shadow-lg shadow-red-600/40"
            >
              <PhoneOff className="h-[18px] w-[18px] text-white" />
            </button>
          )}

          {isEnded && (
            <button
              onClick={dismiss}
              className="shrink-0 h-9 w-9 rounded-full bg-zinc-700/80 hover:bg-zinc-600 active:scale-90 transition-all flex items-center justify-center"
            >
              <X className="h-4 w-4 text-zinc-300" />
            </button>
          )}
        </div>

        {}
        <div className="grid grid-cols-4 gap-2 px-4 pb-4">
          {crmContact ? (
            <>
              {}
              <button
                onClick={() => togglePanel('funnel')}
                className={`h-[52px] rounded-xl backdrop-blur-md flex items-center justify-center transition-all duration-200 active:scale-90 ${
                  expandedAction === 'funnel'
                    ? 'bg-white/20 ring-1 ring-white/25'
                    : 'bg-white/[0.08] hover:bg-white/[0.14]'
                }`}
              >
                <span className="text-[20px] leading-none">
                  {crmContact.funnelStage?.emoji || '📁'}
                </span>
              </button>

              {}
              <button
                onClick={() => togglePanel('notes')}
                className={`h-[52px] rounded-xl backdrop-blur-md flex items-center justify-center transition-all duration-200 active:scale-90 ${
                  expandedAction === 'notes'
                    ? 'bg-white/20 ring-1 ring-white/25'
                    : 'bg-white/[0.08] hover:bg-white/[0.14]'
                }`}
              >
                <StickyNote className="h-[18px] w-[18px] text-zinc-300" />
              </button>

              {}
              <button
                onClick={() => togglePanel('agent')}
                className={`h-[52px] rounded-xl backdrop-blur-md flex items-center justify-center transition-all duration-200 active:scale-90 ${
                  expandedAction === 'agent'
                    ? 'bg-white/20 ring-1 ring-white/25'
                    : 'bg-white/[0.08] hover:bg-white/[0.14]'
                }`}
              >
                <UserRound className="h-[18px] w-[18px] text-zinc-300" />
              </button>

              {}
              <button
                onClick={toggleMute}
                disabled={status !== 'in-progress'}
                className={`h-[52px] rounded-xl backdrop-blur-md flex items-center justify-center transition-all duration-200 active:scale-90 ${
                  isMuted
                    ? 'bg-yellow-500/25 ring-1 ring-yellow-500/40'
                    : 'bg-white/[0.08] hover:bg-white/[0.14]'
                } ${status !== 'in-progress' ? 'opacity-40 cursor-not-allowed' : ''}`}
              >
                {isMuted ? (
                  <MicOff className="h-[18px] w-[18px] text-yellow-400" />
                ) : (
                  <Mic className="h-[18px] w-[18px] text-zinc-300" />
                )}
              </button>
            </>
          ) : (
            <>
              <div />
              <div />
              <div />
              <button
                onClick={toggleMute}
                disabled={status !== 'in-progress'}
                className={`h-[52px] rounded-xl backdrop-blur-md flex items-center justify-center transition-all duration-200 active:scale-90 ${
                  isMuted
                    ? 'bg-yellow-500/25 ring-1 ring-yellow-500/40'
                    : 'bg-white/[0.08] hover:bg-white/[0.14]'
                } ${status !== 'in-progress' ? 'opacity-40 cursor-not-allowed' : ''}`}
              >
                {isMuted ? (
                  <MicOff className="h-[18px] w-[18px] text-yellow-400" />
                ) : (
                  <Mic className="h-[18px] w-[18px] text-zinc-300" />
                )}
              </button>
            </>
          )}
        </div>

        {}
        <div
          className="grid transition-[grid-template-rows] duration-300 ease-out"
          style={{ gridTemplateRows: expandedAction ? '1fr' : '0fr' }}
        >
          <div className="overflow-hidden">
            {}
            {expandedAction === 'funnel' && funnelStages && (
              <div className="px-4 pb-3 animate-in fade-in slide-in-from-top-2 duration-200">
                <div className="rounded-xl bg-white/[0.06] backdrop-blur-md border border-white/[0.06] overflow-hidden">
                  {funnelStages.map((stage) => (
                    <button
                      key={stage.id}
                      onClick={() => handleSetStage(stage.id)}
                      className={`w-full flex items-center gap-2.5 px-3.5 py-2.5 text-[13px] transition-colors hover:bg-white/10 ${
                        crmContact?.funnelStage?.id === stage.id ? 'bg-white/10 text-white' : 'text-zinc-300'
                      }`}
                    >
                      <span className="text-sm">{stage.emoji}</span>
                      <span className="flex-1 text-left">{stage.name}</span>
                      {crmContact?.funnelStage?.id === stage.id && (
                        <Check className="h-3.5 w-3.5 text-green-400" />
                      )}
                    </button>
                  ))}
                  {crmContact?.funnelStage && (
                    <button
                      onClick={() => handleSetStage(null)}
                      className="w-full flex items-center gap-2.5 px-3.5 py-2.5 text-[13px] text-zinc-500 hover:bg-white/10 hover:text-zinc-300 border-t border-white/[0.06]"
                    >
                      <X className="h-3.5 w-3.5" />
                      <span>{t('funnel_no_stage')}</span>
                    </button>
                  )}
                </div>
              </div>
            )}

            {}
            {expandedAction === 'notes' && (
              <div className="px-4 pb-3 animate-in fade-in slide-in-from-top-2 duration-200">
                <div className="rounded-xl bg-white/[0.06] backdrop-blur-md border border-white/[0.06] overflow-hidden">
                  <textarea
                    value={noteText}
                    onChange={(e) => setNoteText(e.target.value)}
                    placeholder={t('call_note_placeholder')}
                    rows={3}
                    className="w-full bg-transparent text-[13px] text-zinc-200 placeholder:text-zinc-600 px-3.5 py-3 resize-none focus:outline-none"
                  />
                  <div className="flex justify-end px-3 pb-2.5">
                    <button
                      onClick={handleSaveNote}
                      disabled={savingNote || !noteText.trim()}
                      className="h-7 px-3.5 rounded-lg bg-white/10 text-zinc-300 hover:bg-white/20 text-[11px] font-medium flex items-center gap-1.5 transition-all disabled:opacity-40 disabled:cursor-not-allowed active:scale-95"
                    >
                      <Send className="h-3 w-3" />
                      {t('call_note_saved').split(' ')[0]}
                    </button>
                  </div>
                </div>
              </div>
            )}

            {}
            {expandedAction === 'agent' && (
              <div className="px-4 pb-3 animate-in fade-in slide-in-from-top-2 duration-200">
                <div className="rounded-xl bg-white/[0.06] backdrop-blur-md border border-white/[0.06] overflow-hidden max-h-[180px] overflow-y-auto">
                  {members.map((m) => (
                    <button
                      key={m.id}
                      onClick={() => handleAssignAgent(m.id)}
                      className={`w-full flex items-center gap-2.5 px-3.5 py-2.5 text-[13px] transition-colors hover:bg-white/10 ${
                        crmContact?.assignedUser?.id === m.id ? 'bg-white/10 text-white' : 'text-zinc-300'
                      }`}
                    >
                      <div className="w-6 h-6 rounded-full bg-zinc-600 flex items-center justify-center text-[11px] text-zinc-200 shrink-0 font-medium">
                        {(m.name || m.email)?.charAt(0).toUpperCase()}
                      </div>
                      <span className="flex-1 text-left truncate">{m.name || m.email}</span>
                      {crmContact?.assignedUser?.id === m.id && (
                        <Check className="h-3.5 w-3.5 text-green-400" />
                      )}
                    </button>
                  ))}
                  {crmContact?.assignedUser && (
                    <button
                      onClick={() => handleAssignAgent(null)}
                      className="w-full flex items-center gap-2.5 px-3.5 py-2.5 text-[13px] text-zinc-500 hover:bg-white/10 hover:text-zinc-300 border-t border-white/[0.06]"
                    >
                      <X className="h-3.5 w-3.5" />
                      <span>Remover</span>
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>

        {}
        {isEnded && (
          <div className="px-4 pb-4">
            <button
              onClick={dismiss}
              className="w-full h-10 rounded-xl bg-white/[0.08] backdrop-blur-md text-zinc-300 hover:bg-white/[0.14] flex items-center justify-center gap-2 text-[13px] font-medium transition-all active:scale-[0.98]"
            >
              <X className="h-4 w-4" />
              {t('cancel_btn')}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
