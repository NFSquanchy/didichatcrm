import React, { useState } from 'react';
import { Zap, MessageSquare, Variable, Copy, Check, ChevronDown } from 'lucide-react';
import { BaseNode } from './BaseNode';
import useSWR from 'swr';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';

interface StartNodeData {
  label: string;
  triggerType: string;
  keywords: string[];
  conditions?: {
    funnelStageId?: string;
    tagId?: string;
    assignedUserId?: string;
  };
}

const BUILTIN_VARS = [
  { key: 'contact.name', label: 'Nome' },
  { key: 'contact.phone', label: 'Telefone' },
  { key: 'pushName', label: 'Push Name' },
  { key: 'contact.agent', label: 'Agente' },
  { key: 'contact.department', label: 'Departamento' },
  { key: 'contact.funnel', label: 'Funil' },
  { key: 'contact.tags', label: 'Tags' },
];

function CopyableVar({ varKey }: { varKey: string }) {
  const [copied, setCopied] = useState(false);
  const text = `{{${varKey}}}`;

  const handleCopy = (e: React.MouseEvent) => {
    e.stopPropagation();
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <button
      onClick={handleCopy}
      className="flex items-center gap-1.5 w-full bg-primary/5 px-2 py-1 rounded border border-primary/10 hover:bg-primary/10 transition-colors text-left group"
    >
      <code className="text-[10px] font-mono text-foreground flex-1 truncate">{text}</code>
      {copied ? (
        <Check className="h-2.5 w-2.5 text-green-500 shrink-0" />
      ) : (
        <Copy className="h-2.5 w-2.5 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity shrink-0" />
      )}
    </button>
  );
}

const fetcher = (url: string) => fetch(url).then((r) => r.json());

function VarSection({ title, children, defaultOpen = false }: { title: string; children: React.ReactNode; defaultOpen?: boolean }) {
  return (
    <details open={defaultOpen} className="group/section">
      <summary className="flex items-center gap-1 text-[10px] uppercase font-bold text-muted-foreground cursor-pointer list-none select-none hover:text-foreground transition-colors py-1">
        <ChevronDown className="h-2.5 w-2.5 transition-transform group-open/section:rotate-180" />
        {title}
      </summary>
      <div className="grid gap-1 pt-1">{children}</div>
    </details>
  );
}

export function StartNode({ data, selected }: { data: StartNodeData, selected?: boolean }) {
  const { data: customFields } = useSWR<{ id: number; name: string; key: string }[]>('/api/custom-fields', fetcher);

  const triggerTypeLabel = {
    exact_match: 'Exact Match',
    contains: 'Message Contains',
    first_message: 'First Message',
    fallback: 'Fallback (Default)'
  }[data.triggerType] || 'Message Contains';

  return (
    <BaseNode title="Start Trigger" icon={Zap} selected={selected} isStart>
      <div className="space-y-3">
        <div className="flex items-center gap-2 text-xs text-muted-foreground bg-muted/50 p-2 rounded">
          <MessageSquare className="h-3 w-3" />
          <span className="font-medium">Type: {triggerTypeLabel}</span>
        </div>

        {data.keywords && data.keywords.length > 0 && (
          <div className="space-y-1">
            <span className="text-[10px] uppercase font-bold text-muted-foreground">Keywords</span>
            <div className="flex flex-wrap gap-1">
              {data.keywords.slice(0, 3).map((k, i) => (
                <Badge key={i} variant="secondary" className="text-[10px] px-1 h-5">{k}</Badge>
              ))}
              {data.keywords.length > 3 && (
                <Badge variant="secondary" className="text-[10px] px-1 h-5">+{data.keywords.length - 3}</Badge>
              )}
            </div>
          </div>
        )}

        <Separator className="my-2" />

        <div className="space-y-1.5">
          <div className="flex items-center gap-1.5">
            <Variable className="h-3 w-3 text-primary" />
            <span className="text-[10px] uppercase font-bold text-muted-foreground">Variables</span>
          </div>

          <VarSection title="Contact">
            {BUILTIN_VARS.map((v) => (
              <CopyableVar key={v.key} varKey={v.key} />
            ))}
          </VarSection>

          {customFields && customFields.length > 0 && (
            <VarSection title="Custom Fields">
              {customFields.map((cf) => (
                <CopyableVar key={cf.key} varKey={`custom_${cf.key}`} />
              ))}
            </VarSection>
          )}
        </div>
      </div>
    </BaseNode>
  );
}
