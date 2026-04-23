'use client';

import { useState } from 'react';
import useSWR from 'swr';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { Pause, Play, XCircle, Bot, Zap, Loader2, Inbox } from 'lucide-react';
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

interface ActiveSessionsPanelProps {
  type: 'ai' | 'automation';
}

export function ActiveSessionsPanel({ type }: ActiveSessionsPanelProps) {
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

  if (isLoading) {
    return (
      <div className="flex justify-center py-12">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (sessions.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-16 text-muted-foreground">
        <Inbox className="h-10 w-10 mb-3 opacity-30" />
        <p className="text-sm">{t('no_sessions')}</p>
      </div>
    );
  }

  return (
    <div className="rounded-md border">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>{t('contact')}</TableHead>
            {type === 'automation' && <TableHead>{t('flow')}</TableHead>}
            <TableHead>{t('duration')}</TableHead>
            <TableHead>{t('status')}</TableHead>
            <TableHead className="text-right">{t('actions')}</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {sessions.map((session) => {
            const isPaused = session.status === 'paused';
            const displayName = session.contactName || session.contactPhone || '—';
            const isActionLoading = (action: string) => loadingAction === `${session.id}-${action}`;

            return (
              <TableRow key={session.id}>
                <TableCell>
                  <div className="flex items-center gap-2.5">
                    <Avatar className="h-8 w-8">
                      <AvatarImage src={session.profilePicUrl || undefined} />
                      <AvatarFallback className="text-xs">{displayName.substring(0, 2).toUpperCase()}</AvatarFallback>
                    </Avatar>
                    <div className="min-w-0">
                      <p className="text-sm font-medium truncate">{displayName}</p>
                      {session.contactPhone && session.contactName && (
                        <p className="text-[11px] text-muted-foreground font-mono">+{session.contactPhone}</p>
                      )}
                    </div>
                  </div>
                </TableCell>

                {type === 'automation' && (
                  <TableCell>
                    <div className="flex items-center gap-1.5">
                      <Zap className="h-3 w-3 text-muted-foreground" />
                      <span className="text-sm truncate">{session.automationName || '—'}</span>
                    </div>
                  </TableCell>
                )}

                <TableCell className="text-sm tabular-nums text-muted-foreground">
                  {formatDuration(session.createdAt)}
                </TableCell>

                <TableCell>
                  <Badge variant={isPaused ? 'secondary' : 'default'} className="text-[11px]">
                    {isPaused ? t('status_paused') : t('status_active')}
                  </Badge>
                </TableCell>

                <TableCell className="text-right">
                  <div className="flex items-center justify-end gap-1">
                    {}
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-7 w-7"
                      disabled={!!loadingAction}
                      onClick={() => handleAction(session.id, isPaused ? 'resume' : 'pause')}
                    >
                      {isActionLoading(isPaused ? 'resume' : 'pause') ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : isPaused ? (
                        <Play className="h-3.5 w-3.5 text-green-600" />
                      ) : (
                        <Pause className="h-3.5 w-3.5 text-yellow-600" />
                      )}
                    </Button>

                    {}
                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <Button variant="ghost" size="icon" className="h-7 w-7" disabled={!!loadingAction}>
                          <XCircle className="h-3.5 w-3.5 text-red-500" />
                        </Button>
                      </AlertDialogTrigger>
                      <AlertDialogContent>
                        <AlertDialogHeader>
                          <AlertDialogTitle>{t('cancel_title')}</AlertDialogTitle>
                          <AlertDialogDescription>
                            {t('cancel_desc', { name: displayName })}
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel>{t('cancel_no')}</AlertDialogCancel>
                          <AlertDialogAction
                            onClick={() => handleAction(session.id, 'cancel')}
                            className="bg-red-600 hover:bg-red-700"
                          >
                            {isActionLoading('cancel') ? <Loader2 className="h-4 w-4 animate-spin" /> : t('cancel_yes')}
                          </AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                  </div>
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </div>
  );
}
