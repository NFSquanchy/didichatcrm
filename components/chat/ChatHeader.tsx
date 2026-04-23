import { useState } from 'react';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Search, X, Loader2, Zap, ZapOff, Bot, BotOff, Phone, ChevronLeft, ChevronRight } from 'lucide-react';
import { ChatDetails } from './types';
import { useCall } from '@/providers/call-provider';
import { ServiceWindowTimer } from './ServiceWindowTimer';
import { toast } from 'sonner';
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
} from "@/components/ui/alert-dialog";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import useSWR, { useSWRConfig } from 'swr';
import { invalidateChats, updateChatsOptimistic } from '@/lib/chats-mutate';
import { useTranslations } from 'next-intl';

type FunnelStage = {
  id: number;
  name: string;
  emoji: string;
  order: number;
};

type ContactData = {
  id: number;
  funnelStage: FunnelStage | null;
};

interface ChatHeaderProps {
  chatDetails: ChatDetails;
  showSearch: boolean;
  setShowSearch: (show: boolean) => void;
  searchQuery: string;
  setSearchQuery: (query: string) => void;
  isSidebarCollapsed?: boolean;
  onToggleSidebar?: () => void;
  isGroup?: boolean;
}

const fetcher = (url: string) => fetch(url).then((res) => res.json());

export function ChatHeader({ chatDetails, showSearch, setShowSearch, searchQuery, setSearchQuery, isSidebarCollapsed, onToggleSidebar, isGroup }: ChatHeaderProps) {
  const t = useTranslations('Chat');
  const isWaba = chatDetails.integration === 'WHATSAPP-BUSINESS';
  const { mutate } = useSWRConfig();
  const [isClosing, setIsClosing] = useState(false);
  const [isTogglingAi, setIsTogglingAi] = useState(false);
  const [isSettingFunnel, setIsSettingFunnel] = useState(false);
  const callCtx = useCall();
  const openConfirmation = callCtx?.openConfirmation;

  const remoteJid = chatDetails.remoteJid;
  const { data: contact, mutate: mutateContact } = useSWR<ContactData | null>(
    remoteJid ? `/api/contacts/by-chat?jid=${remoteJid}` : null,
    fetcher
  );
  const { data: funnelStages } = useSWR<FunnelStage[]>('/api/funnel-stages', fetcher);

  const { data: chatsData } = useSWR<any>(
    chatDetails.remoteJid ? `/api/chats-lookup?remoteJid=${encodeURIComponent(chatDetails.remoteJid)}` : null,
    fetcher
  );
  const activeChat = Array.isArray(chatsData) ? chatsData.find(c => c.remoteJid === chatDetails.remoteJid) : undefined;
  
  const { data: sessionData, mutate: mutateSession } = useSWR<{ hasActiveSession: boolean }>(
    activeChat?.id ? `/api/chats/${activeChat.id}/session` : null,
    fetcher
  );

  const { data: aiData, mutate: mutateAi } = useSWR<{ isActive: boolean }>(
    activeChat?.id ? `/api/chats/${activeChat.id}/ai-status` : null,
    fetcher
  );

  const { data: voiceFeature } = useSWR<{ hasAccess: boolean }>(
    !isGroup ? '/api/features?name=isVoiceCallsEnabled' : null,
    fetcher
  );

  const handleEndChat = async () => {
    if (!activeChat?.id) return;
    setIsClosing(true);
    try {
        const res = await fetch(`/api/chats/${activeChat.id}/close`, { method: 'POST' });
        if (!res.ok) throw new Error();
        toast.success(t('chat_ended_success_toast'));
        invalidateChats();
        mutateSession();
    } catch (e) {
        toast.error(t('failed_to_end_chat_toast'));
    } finally {
        setIsClosing(false);
    }
  };

  const handleToggleAi = async () => {
      if (!activeChat?.id) return;
      setIsTogglingAi(true);
      const newStatus = aiData?.isActive ? 'paused' : 'active';
      try {
          const res = await fetch(`/api/chats/${activeChat.id}/ai-status`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ status: newStatus })
          });
          if (!res.ok) throw new Error();
          mutateAi();
          toast.success(newStatus === 'active' ? t('ai_activated_toast') : t('ai_paused_toast'));
      } catch (e) {
          toast.error(t('failed_to_toggle_ai_toast'));
      } finally {
          setIsTogglingAi(false);
      }
  };

  const handleSetFunnelStage = async (stageId: string) => {
    if (!contact) return;
    const newStageId = stageId === 'null' ? null : parseInt(stageId, 10);
    const oldStage = contact.funnelStage;
    mutateContact((prev) => {
      if (!prev) return prev;
      const newStage = funnelStages?.find(s => s.id === newStageId) || null;
      return { ...prev, funnelStage: newStage };
    }, false);
    setIsSettingFunnel(true);
    try {
      const res = await fetch(`/api/contacts/${contact.id}/funnel-stage`, {
        method: 'PUT',
        body: JSON.stringify({ stageId: newStageId }),
      });
      if (!res.ok) throw new Error();
      toast.success(t('funnel_stage_updated'));
    } catch {
      toast.error(t('funnel_stage_error'));
      mutateContact((prev) => ({ ...prev!, funnelStage: oldStage }), false);
    } finally {
      setIsSettingFunnel(false);
      mutateContact();
      const newStage = funnelStages?.find(s => s.id === newStageId) || null;
      updateChatsOptimistic<any>((chats) =>
        chats.map(c => c.contact?.id === contact.id ? { ...c, contact: { ...c.contact, funnelStage: newStage } } : c)
      );
      invalidateChats();
    }
  };

  return (
    <header className="flex items-center justify-between p-3 border-b bg-card shadow-sm z-10 shrink-0 h-[60px]">
      <div className="flex items-center gap-3">
        <Avatar>
          <AvatarImage src={chatDetails?.profilePicUrl || undefined} alt={chatDetails?.name ?? undefined} />
          <AvatarFallback>{chatDetails?.name?.substring(0, 2).toUpperCase() || '?'}</AvatarFallback>
        </Avatar>
        <div className="flex flex-col">
          <span className="font-medium truncate text-sm">{chatDetails?.name || t('loading_chat_name')}</span>
          <span className="text-xs text-muted-foreground">{isGroup ? t('group_label') : (chatDetails.remoteJid ? `+${chatDetails.remoteJid.split('@')[0]}` : '')}</span>
        </div>
      </div>

      <div className="flex items-center gap-2">
        {!isGroup && isWaba && chatDetails.lastCustomerInteraction && (
            <ServiceWindowTimer lastInteraction={chatDetails.lastCustomerInteraction} />
        )}

        {!isGroup && voiceFeature?.hasAccess && openConfirmation && (
          <Button
            size="sm"
            className="h-8 gap-1.5 bg-green-600 hover:bg-green-700 text-white shadow-sm rounded-lg"
            onClick={() => openConfirmation({
              name: chatDetails?.name || '',
              number: chatDetails.remoteJid ? `+${chatDetails.remoteJid.split('@')[0]}` : '',
              avatar: chatDetails?.profilePicUrl || undefined,
              jid: chatDetails.remoteJid || undefined,
              chatId: activeChat?.id,
            })}
          >
            <Phone className="h-3.5 w-3.5" />
            {t('voice_call')}
          </Button>
        )}

        {}
        {!isGroup && contact && funnelStages && funnelStages.length > 0 && (
          <Select
            onValueChange={handleSetFunnelStage}
            value={contact.funnelStage?.id?.toString() || 'null'}
            disabled={isSettingFunnel}
          >
            <SelectTrigger className="h-8 w-auto max-w-[150px] border-none shadow-none bg-transparent hover:bg-accent px-2 text-[13px] font-medium gap-1 focus:ring-0 rounded-lg">
              <SelectValue placeholder={t('funnel_stage_placeholder')} />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="null">{t('funnel_no_stage')}</SelectItem>
              {funnelStages.map((stage) => (
                <SelectItem key={stage.id} value={stage.id.toString()}>
                  {stage.emoji} {stage.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}

        {}
        {!isGroup && (
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <button
                  onClick={handleToggleAi}
                  disabled={isTogglingAi || !activeChat}
                  className={`h-8 w-8 rounded-lg flex items-center justify-center transition-colors disabled:opacity-50 disabled:cursor-not-allowed ${
                    aiData?.isActive
                      ? 'bg-purple-500/10 text-purple-600 hover:bg-purple-500/20 dark:text-purple-400'
                      : 'text-muted-foreground hover:bg-accent hover:text-foreground'
                  }`}
                >
                  {isTogglingAi ? <Loader2 className="h-4 w-4 animate-spin" /> : (
                    aiData?.isActive ? <Bot className="h-4 w-4" /> : <BotOff className="h-4 w-4" />
                  )}
                </button>
              </TooltipTrigger>
              <TooltipContent>
                <p>{aiData?.isActive ? t('disable_ai_agent_tooltip') : t('enable_ai_agent_tooltip')}</p>
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>
        )}

        {}
        {!isGroup && sessionData?.hasActiveSession ? (
          <AlertDialog>
            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger asChild>
                  <AlertDialogTrigger asChild>
                    <button
                      disabled={isClosing || !activeChat}
                      className="h-8 w-8 rounded-lg flex items-center justify-center bg-blue-500/10 text-blue-600 hover:bg-blue-500/20 dark:text-blue-400 transition-colors disabled:opacity-50"
                    >
                      {isClosing ? <Loader2 className="h-4 w-4 animate-spin" /> : <Zap className="h-4 w-4" />}
                    </button>
                  </AlertDialogTrigger>
                </TooltipTrigger>
                <TooltipContent>
                  <p>{t('end_automation_session_tooltip')}</p>
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>{t('end_automation_dialog_title')}</AlertDialogTitle>
                <AlertDialogDescription>{t('end_automation_dialog_desc')}</AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>{t('cancel_btn')}</AlertDialogCancel>
                <AlertDialogAction onClick={handleEndChat} className="bg-green-600 hover:bg-green-700">{t('confirm_btn')}</AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        ) : !isGroup ? (
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <button disabled className="h-8 w-8 rounded-lg flex items-center justify-center text-muted-foreground/40 cursor-not-allowed">
                  <ZapOff className="h-4 w-4" />
                </button>
              </TooltipTrigger>
              <TooltipContent>
                <p>{t('no_active_automation_tooltip')}</p>
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>
        ) : null}

        {}
        {showSearch ? (
          <div className="flex items-center bg-muted/50 rounded-lg px-2.5 py-1 animate-in slide-in-from-right-5">
            <Search className="h-3.5 w-3.5 text-muted-foreground mr-2" />
            <input
              autoFocus
              type="text"
              placeholder={t('search_placeholder')}
              className="bg-transparent border-none focus:outline-none text-[13px] text-foreground w-32"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
            <button onClick={() => { setShowSearch(false); setSearchQuery(''); }} className="ml-1 text-muted-foreground hover:text-foreground">
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        ) : (
          <button onClick={() => setShowSearch(true)} className="h-8 w-8 rounded-lg flex items-center justify-center text-muted-foreground hover:bg-accent hover:text-foreground transition-colors">
            <Search className="h-4 w-4" />
          </button>
        )}

        {}
        <button onClick={onToggleSidebar} className="h-8 w-8 rounded-lg flex items-center justify-center text-muted-foreground hover:bg-accent hover:text-foreground transition-colors">
          {isSidebarCollapsed ? <ChevronLeft className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
        </button>
      </div>

    </header>
  );
}