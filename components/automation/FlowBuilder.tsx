'use client';

import React, { useCallback, useState, useRef, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useTheme } from 'next-themes';
import {
  ReactFlow,
  MiniMap,
  Controls,
  Background,
  useNodesState,
  useEdgesState,
  addEdge,
  Connection,
  BackgroundVariant,
  ReactFlowProvider,
  useReactFlow,
  Node,
  Edge,
  ProOptions,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { ArrowLeft, Save, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { StartNode } from './nodes/StartNode';
import { MessageNode } from './nodes/MessageNode';
import { OptionsNode } from './nodes/OptionsNode';
import { DelayNode } from './nodes/DelayNode';
import { CollectNode } from './nodes/CollectNode';
import { SaveContactNode } from './nodes/SaveContactNode'; 
import { MediaNode } from './nodes/MediaNode';
import { EndNode } from './nodes/EndNode';
import { ButtonMessageNode } from './nodes/ButtonMessageNode';
import { ListMessageNode } from './nodes/ListMessageNode';
import { CallToActionNode } from './nodes/CallToActionNode';
import { AiControlNode } from './nodes/AiControlNode';
import { ConditionNode } from './nodes/ConditionNode';
import { HttpRequestNode } from './nodes/HttpRequestNode';

import { Sidebar } from './Sidebar';
import { PropertiesPanel } from './PropertiesPanel';
import { DeletableEdge } from './edges/DeletableEdge';
import { saveAutomation, toggleAutomationStatus } from '@/app/[locale]/(dashboard)/automation/actions';
import { useTranslations } from 'next-intl';

const nodeTypes = {
  start: StartNode,
  message: MessageNode,
  options: OptionsNode,
  delay: DelayNode,
  collect: CollectNode, 
  save_contact: SaveContactNode, 
  media: MediaNode, 
  end: EndNode,
  button_message: ButtonMessageNode,
  list_message: ListMessageNode,
  call_to_action: CallToActionNode,
  ai_control: AiControlNode,
  condition: ConditionNode,
  http_request: HttpRequestNode,
};

const edgeTypes = {
  default: DeletableEdge,
};

interface FlowBuilderProps {
  automationId: number;
  initialNodes: Node[];
  initialEdges: Edge[];
  initialActive: boolean;
  integration?: string;
}

const proOptions: ProOptions = { hideAttribution: true };

function FlowBuilderContent({ automationId, initialNodes, initialEdges, initialActive, integration }: FlowBuilderProps) {
  const t = useTranslations('Automation');
  const router = useRouter();
  const { resolvedTheme } = useTheme();
  const [isDarkMode, setIsDarkMode] = useState(false);
  const reactFlowWrapper = useRef<HTMLDivElement>(null);
  const [nodes, setNodes, onNodesChange] = useNodesState<Node>(initialNodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState(initialEdges);
  
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [isActive, setIsActive] = useState(initialActive);
  
  const { screenToFlowPosition, toObject } = useReactFlow();

  useEffect(() => {
    setIsDarkMode(resolvedTheme === 'dark');
  }, [resolvedTheme]);

  const onConnect = useCallback(
    (params: Connection) => setEdges((eds) => addEdge(params, eds)),
    [setEdges],
  );

  const onDragOver = useCallback((event: React.DragEvent) => {
    event.preventDefault();
    event.dataTransfer.dropEffect = 'move';
  }, []);

  const onDrop = useCallback(
    (event: React.DragEvent) => {
      event.preventDefault();
      const type = event.dataTransfer.getData('application/reactflow');
      
      if (typeof type === 'undefined' || !type) return;

      const position = screenToFlowPosition({
        x: event.clientX,
        y: event.clientY,
      });

      const newNode: Node = {
        id: `${type}-${Date.now()}`,
        type,
        position,
        data: { label: 'New Node' },
      };

      setNodes((nds) => [...nds, newNode]);
    },
    [screenToFlowPosition, setNodes],
  );

  const onNodeClick = useCallback((_: React.MouseEvent, node: Node) => {
    setSelectedNodeId(node.id);
  }, []);

  const onPaneClick = useCallback(() => {
    setSelectedNodeId(null);
  }, []);

  const updateNodeData = (id: string, data: any) => {
    setNodes((nds) =>
      nds.map((node) => {
        if (node.id === id) {
          return { ...node, data: { ...node.data, ...data } };
        }
        return node;
      })
    );
  };

  const handleSave = async () => {
    setIsSaving(true);
    const flow = toObject();
    try {
      await saveAutomation(automationId, flow.nodes, flow.edges);
    } catch (error) {
      toast.error('Failed to save flow');
    } finally {
      setIsSaving(false);
    }
  };

  
  const autoSaveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isFirstRender = useRef(true);

  useEffect(() => {
    
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }

    if (autoSaveTimer.current) clearTimeout(autoSaveTimer.current);
    autoSaveTimer.current = setTimeout(() => {
      handleSave();
    }, 2000);

    return () => {
      if (autoSaveTimer.current) clearTimeout(autoSaveTimer.current);
    };
  }, [nodes, edges]);

  const toggleActive = async () => {
    const newState = !isActive;
    setIsActive(newState);
    try {
      await toggleAutomationStatus(automationId, newState);
      toast.success(t('toast_status_changed'));
    } catch (error) {
      setIsActive(!newState);
      toast.error("Failed to change status");
    }
  };

  const selectedNode = nodes.find((node) => node.id === selectedNodeId) || null;

  const bgColor = isDarkMode ? '#020617' : '#f8fafc';
  const dotColor = isDarkMode ? '#334155' : '#cbd5e1';
  
  const controlsStyle = {
    backgroundColor: isDarkMode ? '#0f172a' : '#ffffff',
    color: isDarkMode ? '#f8fafc' : '#0f172a',
    borderColor: isDarkMode ? '#1e293b' : '#e2e8f0',
  };

  const miniMapStyle = {
    backgroundColor: isDarkMode ? '#0f172a' : '#ffffff', 
    height: 120, 
  };

  return (
    <div className="flex flex-col h-screen overflow-hidden">
      <header className="flex justify-between items-center px-6 py-3 bg-background border-b border-border shrink-0 z-10">
        <div className="flex items-center gap-4">
          <button onClick={() => router.back()} className="h-8 w-8 rounded-lg flex items-center justify-center text-muted-foreground hover:bg-accent hover:text-foreground transition-colors">
            <ArrowLeft className="h-4 w-4" />
          </button>
          <div>
            <h1 className="text-[15px] font-semibold text-foreground">{t('header_title')}</h1>
            <p className="text-xs text-muted-foreground">ID: {automationId}</p>
          </div>
        </div>
        <div className="flex items-center gap-4">
          <button
            onClick={handleSave}
            disabled={isSaving}
            className="h-8 px-3 rounded-lg text-[13px] font-medium text-muted-foreground hover:text-foreground hover:bg-accent flex items-center gap-1.5 transition-colors disabled:opacity-50"
          >
            {isSaving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
            {t('save_btn')}
          </button>
          <div className="flex items-center gap-2">
            <Switch
              id="flow-active"
              checked={isActive}
              onCheckedChange={toggleActive}
            />
            <Label htmlFor="flow-active" className="text-[13px] font-medium cursor-pointer">
              {isActive ? t('status_active') : t('status_draft')}
            </Label>
          </div>
        </div>
      </header>

      <div className="flex-1 flex w-full h-full">
        <Sidebar integration={integration} />
        
        <div className="flex-1 h-full relative bg-slate-50 dark:bg-slate-950" ref={reactFlowWrapper}>
          <ReactFlow
            nodes={nodes}
            edges={edges}
            onNodesChange={onNodesChange}
            onEdgesChange={onEdgesChange}
            onConnect={onConnect}
            nodeTypes={nodeTypes}
            edgeTypes={edgeTypes}
            defaultEdgeOptions={{ type: 'default' }}
            onDrop={onDrop}
            onDragOver={onDragOver}
            onNodeClick={onNodeClick}
            onPaneClick={onPaneClick}
            proOptions={proOptions}
            fitView
          >
            <Controls 
              style={controlsStyle} 
              className="[&>button]:!bg-transparent [&>button]:!border-none [&>button]:!text-current hover:[&>button]:!bg-slate-100 dark:hover:[&>button]:!bg-slate-800 [&>button]:p-1 [&>button]:rounded-sm border shadow-sm" 
            />
            <MiniMap 
              style={miniMapStyle} 
              className="border shadow-sm"
              maskColor={isDarkMode ? 'rgba(2, 6, 23, 0.7)' : 'rgba(248, 250, 252, 0.7)'}
              nodeColor={isDarkMode ? '#334155' : '#cbd5e1'}
            />
            <Background 
              variant={BackgroundVariant.Dots} 
              gap={12} 
              size={1} 
              color={dotColor}
              bgColor={bgColor}
            />
          </ReactFlow>
        </div>

        <PropertiesPanel 
          selectedNode={selectedNode} 
          onUpdateNode={updateNodeData}
          onClose={() => setSelectedNodeId(null)}
        />
      </div>
    </div>
  );
}

export default function FlowBuilder(props: FlowBuilderProps) {
  return (
    <ReactFlowProvider>
      <FlowBuilderContent {...props} />
    </ReactFlowProvider>
  );
}