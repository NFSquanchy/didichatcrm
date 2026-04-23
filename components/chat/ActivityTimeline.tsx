'use client';

import { useState } from 'react';
import useSWR from 'swr';
import { Bot, Zap, Globe, AlertCircle, Check, ArrowRight, ChevronDown, Loader2 } from 'lucide-react';
import { useTranslations } from 'next-intl';

const fetcher = (url: string) => fetch(url).then((r) => r.json());

type LogEntry = {
  id: number;
  source: string;
  eventType: string;
  nodeType: string | null;
  inputData: any;
  outputData: any;
  metadata: any;
  durationMs: number | null;
  status: string;
  errorMessage: string | null;
  createdAt: string;
};

function formatTime(dateStr: string) {
  const d = new Date(dateStr);
  const diff = Date.now() - d.getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'now';
  if (mins < 60) return `${mins}m`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h`;
  return d.toLocaleDateString();
}

function getIcon(source: string, eventType: string) {
  if (source === 'ai') return <Bot className="h-3 w-3" />;
  if (eventType === 'node_executed' && source === 'automation') return <Zap className="h-3 w-3" />;
  return <Globe className="h-3 w-3" />;
}

function getDotColor(source: string, status: string) {
  if (status === 'error') return 'bg-red-500';
  if (source === 'ai') return 'bg-purple-500';
  if (source === 'automation') return 'bg-blue-500';
  return 'bg-zinc-400';
}

function getSummary(log: LogEntry): string {
  const { source, eventType, nodeType, outputData, metadata, inputData } = log;

  if (eventType === 'session_started') return `Automation started: ${metadata?.automationName || ''}`;
  if (eventType === 'session_completed') return 'Automation completed';
  if (eventType === 'ai_request') return `AI processing: "${inputData?.message?.substring(0, 60) || ''}..."`;
  if (eventType === 'ai_response') return `AI responded${outputData?.hasToolCalls ? ' (with tools)' : ''}`;
  if (eventType === 'ai_tool_call') return `Tool: ${inputData?.tool || 'unknown'}`;
  if (eventType === 'ai_handover') return `Handover to human${metadata?.reason ? `: ${metadata.reason}` : ''}`;

  if (eventType === 'node_executed') {
    switch (nodeType) {
      case 'message': return `Sent: "${outputData?.sent?.substring(0, 50) || ''}"`;
      case 'condition': return `Condition → ${outputData?.matched || 'fallback'}`;
      case 'delay': return `Delay ${outputData?.delaySeconds || 0}s`;
      case 'collect': return `Collecting: {{${outputData?.collecting || ''}}}`;
      case 'save_contact': return 'Updated contact';
      case 'http_request': return `${inputData?.method || 'GET'} ${inputData?.url?.substring(0, 40) || ''} → ${outputData?.statusCode || 'err'}`;
      case 'ai_control': return `AI ${outputData?.aiAction || 'toggle'}`;
      case 'media': return `Sent ${outputData?.mediaType || 'media'}`;
      case 'options': return `Menu sent`;
      case 'button_message': return 'Buttons sent';
      case 'list_message': return 'List sent';
      case 'end': return 'Flow ended';
      default: return `${nodeType || 'node'} executed`;
    }
  }

  return eventType;
}

export function ActivityTimeline({ chatId }: { chatId: number }) {
  const t = useTranslations('chat_Sidebar');
  const [limit, setLimit] = useState(20);
  const { data, isLoading } = useSWR<{ logs: LogEntry[] }>(
    chatId ? `/api/chats/${chatId}/logs?limit=${limit}` : null,
    fetcher,
    { revalidateOnFocus: false, revalidateOnReconnect: false },
  );
  const [expandedId, setExpandedId] = useState<number | null>(null);

  const logs = data?.logs || [];
  const hasMore = logs.length === limit;

  if (isLoading) {
    return (
      <div className="flex justify-center py-6">
        <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (logs.length === 0) {
    return <p className="text-[12px] text-muted-foreground/60 text-center py-4">{t('activity.no_activity')}</p>;
  }

  return (
    <div className="space-y-0">
      {logs.map((log) => {
        const isExpanded = expandedId === log.id;
        const isError = log.status === 'error';

        return (
          <button
            key={log.id}
            onClick={() => setExpandedId(isExpanded ? null : log.id)}
            className="w-full text-left flex gap-2.5 py-2 px-1 hover:bg-muted/30 rounded-lg transition-colors"
          >
            {}
            <div className="flex flex-col items-center shrink-0 pt-1">
              <div className={`h-2 w-2 rounded-full ${getDotColor(log.source, log.status)}`} />
              <div className="w-px flex-1 bg-border mt-1" />
            </div>

            {}
            <div className="flex-1 min-w-0 pb-1">
              <div className="flex items-center gap-1.5">
                <span className={`${isError ? 'text-red-500' : 'text-muted-foreground'}`}>
                  {isError ? <AlertCircle className="h-3 w-3" /> : getIcon(log.source, log.eventType)}
                </span>
                <span className={`text-[11px] truncate flex-1 ${isError ? 'text-red-500' : 'text-foreground'}`}>
                  {getSummary(log)}
                </span>
                <span className="text-[10px] text-muted-foreground/60 tabular-nums shrink-0">{formatTime(log.createdAt)}</span>
              </div>

              {log.durationMs != null && (
                <span className="text-[10px] text-muted-foreground/50 tabular-nums">{log.durationMs}ms</span>
              )}

              {}
              {isExpanded && (
                <div className="mt-1.5 space-y-1 text-[10px] text-muted-foreground bg-muted/40 rounded p-2 animate-in fade-in duration-150">
                  {log.inputData && (
                    <div>
                      <span className="font-medium text-muted-foreground/80">Input:</span>
                      <pre className="whitespace-pre-wrap break-all font-mono mt-0.5">{JSON.stringify(log.inputData, null, 2)}</pre>
                    </div>
                  )}
                  {log.outputData && (
                    <div>
                      <span className="font-medium text-muted-foreground/80">Output:</span>
                      <pre className="whitespace-pre-wrap break-all font-mono mt-0.5">{JSON.stringify(log.outputData, null, 2)}</pre>
                    </div>
                  )}
                  {log.metadata && (
                    <div>
                      <span className="font-medium text-muted-foreground/80">Context:</span>
                      <pre className="whitespace-pre-wrap break-all font-mono mt-0.5">{JSON.stringify(log.metadata, null, 2)}</pre>
                    </div>
                  )}
                  {log.errorMessage && (
                    <div className="text-red-500">
                      <span className="font-medium">Error:</span> {log.errorMessage}
                    </div>
                  )}
                </div>
              )}
            </div>
          </button>
        );
      })}

      {hasMore && (
        <button
          onClick={() => setLimit((l) => l + 20)}
          className="w-full text-center text-[11px] text-muted-foreground hover:text-foreground py-2 transition-colors"
        >
          {t('activity.load_more')}
        </button>
      )}
    </div>
  );
}
