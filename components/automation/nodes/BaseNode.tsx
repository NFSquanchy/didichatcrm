import React from 'react';
import { Handle, Position, useReactFlow } from '@xyflow/react';
import { cn } from '@/lib/utils';
import { LucideIcon, X } from 'lucide-react';

interface BaseNodeProps {
  id?: string;
  selected?: boolean;
  title: string;
  icon: LucideIcon;
  children?: React.ReactNode;
  isStart?: boolean;
  disableSource?: boolean;
}

export function BaseNode({
  id,
  selected,
  title,
  icon: Icon,
  children,
  isStart = false,
  disableSource = false
}: BaseNodeProps) {
  const { deleteElements } = useReactFlow();

  const handleDelete = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (id && !isStart) {
      deleteElements({ nodes: [{ id }] });
    }
  };

  return (
    <div
      className={cn(
        "w-[280px] rounded-xl border bg-card text-card-foreground shadow-sm transition-all group",
        selected ? "border-primary ring-1 ring-primary" : "border-border hover:border-primary/50"
      )}
    >
      <div className="flex items-center gap-2 border-b bg-muted/50 px-4 py-3 rounded-t-xl">
        <Icon className="h-4 w-4 text-muted-foreground" />
        <span className="text-sm font-medium flex-1">{title}</span>
        {!isStart && (
          <button
            onClick={handleDelete}
            className="h-5 w-5 rounded-md flex items-center justify-center text-muted-foreground/0 group-hover:text-muted-foreground hover:!text-destructive hover:bg-destructive/10 transition-all"
          >
            <X className="h-3 w-3" />
          </button>
        )}
      </div>

      <div className="p-4">
        {children}
      </div>

      {!isStart && (
        <Handle
          type="target"
          position={Position.Left}
          className="!bg-muted-foreground !w-3 !h-3 !-ml-1.5"
        />
      )}

      {!disableSource && (
        <Handle
          type="source"
          position={Position.Right}
          className="!bg-primary !w-3 !h-3 !-mr-1.5"
        />
      )}
    </div>
  );
}
