import React from 'react';
import { XCircle, X } from 'lucide-react';
import { Handle, Position, useReactFlow } from '@xyflow/react';
import { cn } from '@/lib/utils';

export function EndNode({ id, selected }: { id: string; selected?: boolean }) {
  const { deleteElements } = useReactFlow();
  return (
    <div
      className={cn(
        "w-[150px] rounded-full border bg-destructive/10 text-destructive shadow-sm transition-all flex items-center justify-center py-2 px-4 gap-2 group",
        selected ? "border-destructive ring-1 ring-destructive" : "border-destructive/50"
      )}
    >
      <XCircle className="h-4 w-4" />
      <span className="text-sm font-bold flex-1">End Chat</span>
      <button
        onClick={(e) => { e.stopPropagation(); deleteElements({ nodes: [{ id }] }); }}
        className="h-4 w-4 rounded flex items-center justify-center opacity-0 group-hover:opacity-70 hover:!opacity-100 transition-opacity"
      >
        <X className="h-3 w-3" />
      </button>
      
      <Handle
        type="target"
        position={Position.Left}
        className="!bg-destructive !w-3 !h-3 !-ml-1.5"
      />
    </div>
  );
}