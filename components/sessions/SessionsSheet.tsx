'use client';

import { useState } from 'react';
import useSWR from 'swr';
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Activity, XCircle, Loader2, Zap, Bot } from 'lucide-react';
import { toast } from 'sonner';
import { useTranslations } from 'next-intl';

const fetcher = (url: string) => fetch(url).then((r) => r.json());

type Session = {
  id: number;
  chatId: number;
  status: string;
  contactName: string | null;
  contactPhone: string | null;
  profilePicUrl: string | null;
  automationName?: string | null;
  createdAt: string | null;
  updatedAt: string | null;
};

function formatDuration(dateStr: string | null) {
  if (!dateStr) return '—';
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 60) return `${mins}m`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ${mins % 60}m`;
  const days = Math.floor(hours / 24);
  return `${days}d ${hours % 24}h`;
}

interface SessionsSheetProps {
  type: 'ai' | 'automation';
}

export function SessionsSheet({ type }: SessionsSheetProps) {
  const t = useTranslations('Sessions');
  const endpoint = type === 'ai' ? '/api/sessions/ai' : '/api/sessions/automation';
  const { data, isLoading, mutate } = useSWR<{ sessions: Session[] }>(endpoint, fetcher, { refreshInterval: 15000 });
  const [loadingAction, setLoadingAction] = useState<string | null>(null);

  const sessions = data?.sessions || [];

  const handleAction = async (sessionId: number, action: 'pause' | 'resume' | 'cancel') => {
    const key = `${sessionId}-${action}`;
    setLoadingAction(key);
    try {
      const actionEndpoint = type === 'ai'
        ? `/api/sessions/ai/${sessionId}/action`
        : `/api/sessions/automation/${sessionId}/action`;

      const res = await fetch(actionEndpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action }),
      });

      if (!res.ok) throw new Error();

      toast.success(
        action === 'pause' ? t('paused_toast') :
        action === 'resume' ? t('resumed_toast') :
        t('cancelled_toast')
      );
      mutate();
    } catch {
      toast.error(t('action_error'));
    } finally {
      setLoadingAction(null);
    }
  };

  const Icon = type === 'ai' ? Bot : Zap;

  return (
    <Sheet>
      <SheetTrigger asChild>
        <button className="h-8 px-3 rounded-lg text-[13px] font-medium text-muted-foreground hover:text-foreground hover:bg-accent flex items-center gap-2 transition-colors">
          <Activity className="h-4 w-4" />
          {t('title')}
          {sessions.length > 0 && (
            <span className="bg-primary text-primary-foreground text-[10px] font-bold rounded-full h-4 min-w-[16px] flex items-center justify-center px-1">
              {sessions.length}
            </span>
          )}
        </button>
      </SheetTrigger>

      <SheetContent className="w-[380px] sm:w-[420px] p-0 flex flex-col">
        <SheetHeader className="px-5 pt-5 pb-4 border-b">
          <SheetTitle className="text-base flex items-center gap-2">
            <Activity className="h-4 w-4" />
            {t('title')}
          </SheetTitle>
        </SheetHeader>

        <div className="flex-1 overflow-y-auto">
          {isLoading ? (
            <div className="flex justify-center py-16">
              <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
            </div>
          ) : sessions.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-20 text-muted-foreground px-6">
              <Activity className="h-8 w-8 mb-3 opacity-20" />
              <p className="text-[13px]">{t('no_sessions')}</p>
            </div>
          ) : (
            <div className="divide-y">
              {sessions.map((session) => {
                const displayName = session.contactName || session.contactPhone || '—';
                const isActionLoading = (action: string) => loadingAction === `${session.id}-${action}`;

                return (
                  <div key={session.id} className="px-5 py-3.5 flex items-center gap-3">
                    {}
                    <div className="relative shrink-0">
                      <Avatar className="h-9 w-9">
                        <AvatarImage src={session.profilePicUrl || undefined} />
                        <AvatarFallback className="text-xs">{displayName.substring(0, 2).toUpperCase()}</AvatarFallback>
                      </Avatar>
                      <div className="absolute -bottom-0.5 -right-0.5 h-3.5 w-3.5 rounded-full border-2 border-background flex items-center justify-center bg-green-500">
                        <Icon className="h-2 w-2 text-white" />
                      </div>
                    </div>

                    {}
                    <div className="flex-1 min-w-0">
                      <p className="text-[13px] font-medium truncate">{displayName}</p>
                      <div className="flex items-center gap-1.5 mt-0.5">
                        {type === 'automation' && session.automationName && (
                          <>
                            <span className="text-[11px] text-muted-foreground truncate max-w-[100px]">{session.automationName}</span>
                            <span className="text-[11px] text-muted-foreground">·</span>
                          </>
                        )}
                        <span className="text-[11px] text-muted-foreground tabular-nums">{formatDuration(session.createdAt)}</span>
                      </div>
                    </div>

                    {}
                    <button
                      onClick={() => handleAction(session.id, 'cancel')}
                      disabled={!!loadingAction}
                      className="h-7 w-7 rounded-lg flex items-center justify-center text-red-500 hover:bg-red-500/10 transition-colors disabled:opacity-50 shrink-0"
                    >
                      {isActionLoading('cancel') ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <XCircle className="h-3.5 w-3.5" />
                      )}
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}
