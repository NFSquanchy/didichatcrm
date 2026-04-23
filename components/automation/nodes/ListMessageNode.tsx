import React from 'react';
import { ListChecks } from 'lucide-react';
import { Handle, Position } from '@xyflow/react';
import { BaseNode } from './BaseNode';

interface ListItem {
  id: string;
  title: string;
  description?: string;
}

interface ListMessageData {
  bodyText?: string;
  buttonText?: string;
  items?: ListItem[];
}

export function ListMessageNode({ id, data, selected }: { id: string; data: ListMessageData, selected?: boolean }) {
  const items = data.items || [];

  return (
    <BaseNode
      id={id}
      title="List Message"
      icon={ListChecks}
      selected={selected}
      disableSource={true}
    >
      <div className="flex flex-col gap-2">
        <div className="text-sm text-foreground line-clamp-2">
          {data.bodyText || "Enter body text..."}
        </div>
        <div className="bg-muted p-1.5 rounded text-xs text-center font-medium border border-border">
          {data.buttonText || "Menu"}
        </div>
        <div className="space-y-0.5 mt-1">
          {items.map((item, index) => (
            <div key={item.id || index} className="relative flex items-center bg-card border border-border px-2 py-1.5 rounded text-xs hover:border-primary/50 transition-colors">
              <span className="font-medium truncate flex-1 pr-2">{item.title || `Option ${index + 1}`}</span>
              <Handle
                type="source"
                position={Position.Right}
                id={`list-${item.id || index}`}
                className="!bg-primary !w-3 !h-3"
                style={{
                  position: 'absolute',
                  right: '-21px',
                  top: '50%',
                  transform: 'translateY(-50%)'
                }}
              />
            </div>
          ))}
        </div>
      </div>
    </BaseNode>
  );
}
