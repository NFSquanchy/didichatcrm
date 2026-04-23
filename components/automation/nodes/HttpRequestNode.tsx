import React from 'react';
import { Globe } from 'lucide-react';
import { Handle, Position } from '@xyflow/react';
import { BaseNode } from './BaseNode';

interface HttpRequestData {
  method?: string;
  url?: string;
  responseMapping?: { jsonPath: string; variableName: string }[];
}

const METHOD_COLORS: Record<string, string> = {
  GET: 'bg-green-500/15 text-green-600 dark:text-green-400',
  POST: 'bg-blue-500/15 text-blue-600 dark:text-blue-400',
  PUT: 'bg-orange-500/15 text-orange-600 dark:text-orange-400',
  DELETE: 'bg-red-500/15 text-red-600 dark:text-red-400',
  PATCH: 'bg-yellow-500/15 text-yellow-600 dark:text-yellow-400',
};

export function HttpRequestNode({ id, data, selected }: { id: string; data: HttpRequestData; selected?: boolean }) {
  const method = (data.method || 'GET').toUpperCase();
  const url = data.url || 'https://...';
  const mappings = data.responseMapping || [];

  return (
    <BaseNode
      id={id}
      title="HTTP Request"
      icon={Globe}
      selected={selected}
      disableSource
    >
      <div className="flex flex-col gap-2">
        <div className="flex items-center gap-2">
          <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${METHOD_COLORS[method] || METHOD_COLORS.GET}`}>
            {method}
          </span>
          <span className="text-xs text-muted-foreground truncate flex-1">{url}</span>
        </div>

        {mappings.length > 0 && (
          <p className="text-[10px] text-muted-foreground">
            {mappings.length} variable{mappings.length > 1 ? 's' : ''} mapped
          </p>
        )}
      </div>

      {}
      <div className="absolute right-0 top-[60%] flex items-center -mr-[9px]">
        <Handle
          type="source"
          position={Position.Right}
          id="success"
          className="!bg-green-500 !w-3 !h-3"
        />
      </div>
      <span className="absolute right-4 top-[57%] text-[8px] text-green-600 dark:text-green-400 font-medium">2xx</span>

      {}
      <div className="absolute right-0 top-[85%] flex items-center -mr-[9px]">
        <Handle
          type="source"
          position={Position.Right}
          id="error"
          className="!bg-red-500 !w-3 !h-3"
        />
      </div>
      <span className="absolute right-4 top-[82%] text-[8px] text-red-500 dark:text-red-400 font-medium">err</span>
    </BaseNode>
  );
}
