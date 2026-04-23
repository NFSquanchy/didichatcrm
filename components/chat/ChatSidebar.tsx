'use client';

import React, { useState, useMemo, useEffect } from 'react';
import { ActivityTimeline } from './ActivityTimeline';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from '@/components/ui/switch';
import {
  User,
  Phone,
  Plus,
  Tag,
  Users,
  Image as ImageIcon,
  Video as VideoIcon,
  Mic,
  FileText,
  MapPin,
  Contact,
  HardDrive,
  ScrollText,
  Loader2,
  Check,
  X,
  ChevronDown,
  Save,
  Download,
  Play,
  ExternalLink,
  Settings2,
  MoreVertical,
  Building2
} from 'lucide-react';
import useSWR, { mutate as globalMutate } from 'swr';
import { invalidateChats, updateChatsOptimistic } from '@/lib/chats-mutate';
import { toast } from 'sonner';
import { TeamDataWithMembers, Message } from '@/lib/db/schema';
import Lightbox from "yet-another-react-lightbox";
import Zoom from "yet-another-react-lightbox/plugins/zoom";
import Video from "yet-another-react-lightbox/plugins/video";
import "yet-another-react-lightbox/styles.css";
import { useTranslations } from 'next-intl';
import { useSearchParams } from 'next/navigation';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from '@/lib/utils';

type Agent = Pick<import('@/lib/db/schema').User, 'id' | 'name' | 'email'>;

type ChatDetails = {
    remoteJid: string | null;
    name?: string | null;
    profilePicUrl?: string | null;
};

interface ChatSidebarProps {
    chatDetails: ChatDetails;
    isCollapsed?: boolean;
    onToggleCollapse?: () => void;
    isGroup?: boolean;
    onSyncMessages?: () => void;
    isSyncingMessages?: boolean;
}

type Tag = {
  id: number;
  name: string;
  color: string;
};

const TAG_COLORS = [
  { value: 'gray', label: 'Gray', dot: 'bg-gray-400', bg: 'bg-gray-500/10 text-gray-700 dark:text-gray-300 border-gray-500/20' },
  { value: 'red', label: 'Red', dot: 'bg-red-500', bg: 'bg-red-500/10 text-red-700 dark:text-red-300 border-red-500/20' },
  { value: 'orange', label: 'Orange', dot: 'bg-orange-500', bg: 'bg-orange-500/10 text-orange-700 dark:text-orange-300 border-orange-500/20' },
  { value: 'yellow', label: 'Yellow', dot: 'bg-yellow-500', bg: 'bg-yellow-500/10 text-yellow-700 dark:text-yellow-300 border-yellow-500/20' },
  { value: 'green', label: 'Green', dot: 'bg-green-500', bg: 'bg-green-500/10 text-green-700 dark:text-green-300 border-green-500/20' },
  { value: 'blue', label: 'Blue', dot: 'bg-blue-500', bg: 'bg-blue-500/10 text-blue-700 dark:text-blue-300 border-blue-500/20' },
  { value: 'purple', label: 'Purple', dot: 'bg-purple-500', bg: 'bg-purple-500/10 text-purple-700 dark:text-purple-300 border-purple-500/20' },
  { value: 'pink', label: 'Pink', dot: 'bg-pink-500', bg: 'bg-pink-500/10 text-pink-700 dark:text-pink-300 border-pink-500/20' },
];

function getTagClasses(color: string) {
  return TAG_COLORS.find(c => c.value === color) || TAG_COLORS[0];
}
function getTagDot(color: string) {
  return TAG_COLORS.find(c => c.value === color)?.dot || 'bg-gray-400';
}

type FunnelStage = {
  id: number;
  name: string;
  emoji: string;
  order: number;
};

type CustomField = {
    id: number;
    name: string;
    key: string;
    type: 'text' | 'boolean';
};

type DepartmentRef = {
  id: number;
  name: string;
};

type ContactData = {
  id: number;
  chatId?: number;
  name: string;
  assignedUser: Agent | null;
  assignedDepartment: DepartmentRef | null;
  funnelStage: FunnelStage | null;
  tags: Tag[];
  notes: string | null;
  customData?: Record<string, any>;
};

const fetcher = (url: string) => fetch(url).then((res) => res.json());

function MediaGrid({ type, remoteJid, instanceId }: { type: string, remoteJid: string, instanceId: string | null }) {
    const t = useTranslations('chat_Sidebar');
    const [lightboxIndex, setLightboxIndex] = useState(-1);
    
    const url = instanceId 
      ? `/api/chats/media?jid=${remoteJid}&type=${type}&instanceId=${instanceId}`
      : `/api/chats/media?jid=${remoteJid}&type=${type}`;

    const { data: mediaItems, isLoading } = useSWR<Message[]>(url, fetcher);

    if (isLoading) return <div className="flex justify-center p-4"><Loader2 className="h-6 w-6 animate-spin text-muted-foreground"/></div>;
    if (!mediaItems || mediaItems.length === 0) return <p className="text-sm text-center text-muted-foreground p-4">{t('media.no_items')}</p>;

    const slides = mediaItems.map((item) => {
        if (type === 'videos') {
            return {
                type: "video" as const,
                width: 1280,
                height: 720,
                sources: [
                    {
                        src: item.mediaUrl || "",
                        type: item.mediaMimetype || "video/mp4"
                    }
                ]
            };
        }
        return { src: item.mediaUrl || "" };
    });

    return (
        <>
            <div className="grid grid-cols-3 gap-2 p-1">
                {mediaItems.map((item, index) => (
                    <div 
                        key={item.id} 
                        className="relative aspect-square bg-muted rounded overflow-hidden border cursor-pointer hover:opacity-90 transition-opacity"
                        onClick={() => setLightboxIndex(index)}
                    >
                        {type === 'videos' ? (
                           <>
                                <video src={item.mediaUrl || undefined} className="w-full h-full object-cover opacity-80 pointer-events-none" />
                                <div className="absolute inset-0 flex items-center justify-center">
                                    <Play className="h-6 w-6 text-white fill-white opacity-80" />
                                </div>
                            </>
                        ) : (
                            <img src={item.mediaUrl || undefined} alt="Media" className="w-full h-full object-cover" />
                        )}
                    </div>
                ))}
            </div>

            <Lightbox
                open={lightboxIndex >= 0}
                index={lightboxIndex}
                close={() => setLightboxIndex(-1)}
                slides={slides}
                plugins={[Zoom, Video]}
            />
        </>
    );
}

function MediaList({ type, remoteJid, instanceId }: { type: string, remoteJid: string, instanceId: string | null }) {
    const t = useTranslations('chat_Sidebar');
    
    const url = instanceId 
      ? `/api/chats/media?jid=${remoteJid}&type=${type}&instanceId=${instanceId}`
      : `/api/chats/media?jid=${remoteJid}&type=${type}`;

    const { data: mediaItems, isLoading } = useSWR<Message[]>(url, fetcher);

    if (isLoading) return <div className="flex justify-center p-4"><Loader2 className="h-6 w-6 animate-spin text-muted-foreground"/></div>;
    if (!mediaItems || mediaItems.length === 0) return <p className="text-sm text-center text-muted-foreground p-4">{t('media.no_items')}</p>;

    return (
        <div className="space-y-2 p-1">
            {mediaItems.map((item) => (
                <div key={item.id} className="flex items-center p-2 bg-card border rounded-md hover:bg-muted transition-colors">
                    <div className="h-10 w-10 flex items-center justify-center bg-muted rounded-full shrink-0 mr-3 text-muted-foreground">
                        {type === 'audio' && <Mic className="h-5 w-5" />}
                        {type === 'docs' && <FileText className="h-5 w-5" />}
                        {type === 'location' && <MapPin className="h-5 w-5" />}
                        {type === 'contacts' && <Contact className="h-5 w-5" />}
                    </div>
                    <div className="flex-1 min-w-0 overflow-hidden">
                        <p className="text-sm font-medium truncate">
                             {item.text || item.mediaCaption || item.contactName || item.locationName || (type === 'audio' ? t('media.audio') : t('media.file'))}
                        </p>
                        <p className="text-xs text-muted-foreground">
                            {new Date(item.timestamp).toLocaleDateString()}
                        </p>
                    </div>
                    {(item.mediaUrl || item.locationLatitude) && (
                         <a 
                            href={item.mediaUrl || `http://googleusercontent.com/maps.google.com/?q=${item.locationLatitude},${item.locationLongitude}`} 
                            target="_blank" 
                            rel="noreferrer"
                            className="p-2 text-muted-foreground hover:text-primary"
                         >
                             {type === 'location' ? <ExternalLink className="h-4 w-4"/> : <Download className="h-4 w-4"/>}
                         </a>
                    )}
                </div>
            ))}
        </div>
    );
}

interface SaveContactDialogProps {
  chatDetails: ChatDetails;
  onContactSaved: () => void;
  agents: Agent[];
}

function SaveContactDialog({ chatDetails, onContactSaved, agents }: SaveContactDialogProps) {
  const t = useTranslations('chat_Sidebar');
  const [isOpen, setIsOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  
  const [name, setName] = useState(chatDetails.name || chatDetails.remoteJid?.split('@')[0] || '');
  const [agentId, setAgentId] = useState<string | null>(null);
  const [stageId, setStageId] = useState<string | null>(null);
  const [selectedTags, setSelectedTags] = useState<Set<number>>(new Set());
  const [notes, setNotes] = useState('');
  const [customData, setCustomData] = useState<Record<string, any>>({});

  const { data: allTags } = useSWR<Tag[]>('/api/tags', fetcher);
  const { data: funnelStages } = useSWR<FunnelStage[]>('/api/funnel-stages', fetcher);
  const { data: customFields } = useSWR<CustomField[]>('/api/custom-fields', fetcher);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatDetails.remoteJid || !name.trim()) {
      toast.error(t('contact_dialog.error_name_required'));
      return;
    }
    setIsSaving(true);

    try {
      const body = {
        jid: chatDetails.remoteJid,
        name: name.trim(),
        assignedUserId: agentId ? parseInt(agentId) : null,
        funnelStageId: stageId ? parseInt(stageId) : null,
        notes: notes.trim(),
        tagIds: Array.from(selectedTags),
        customData: customData
      };

      const res = await fetch('/api/contacts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || t('contact_dialog.error_save_failed'));
      }

      toast.success(t('contact_dialog.success_saved'));
      onContactSaved();
      setIsOpen(false);
    
    } catch (error: any) {
      toast.error(error.message);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        <Button className="w-full" variant="outline">
          <Save className="h-4 w-4 mr-2" />
          {t('contact_dialog.trigger_btn')}
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[500px] max-h-[90vh] overflow-y-auto">
        <form onSubmit={handleSubmit}>
          <DialogHeader>
            <DialogTitle>{t('contact_dialog.title')}</DialogTitle>
            <DialogDescription>
              {t('contact_dialog.description')}
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            
            <div className="grid gap-2">
              <Label htmlFor="name">{t('contact_dialog.name_label')}</Label>
              <Input id="name" value={name} onChange={(e) => setName(e.target.value)} required />
            </div>

            <div className="grid grid-cols-2 gap-4">
                <div className="grid gap-2">
                    <Label htmlFor="agent">{t('contact_dialog.agent_label')}</Label>
                    <Select onValueChange={setAgentId} value={agentId || 'null'}>
                        <SelectTrigger><SelectValue placeholder={t('contact_dialog.nobody_option')} /></SelectTrigger>
                        <SelectContent>
                        <SelectItem value="null">{t('contact_dialog.nobody_option')}</SelectItem>
                        {agents?.map((agent) => (<SelectItem key={agent.id} value={agent.id.toString()}>{agent.name || agent.email}</SelectItem>))}
                        </SelectContent>
                    </Select>
                </div>
                <div className="grid gap-2">
                    <Label htmlFor="funnel">{t('contact_dialog.funnel_label')}</Label>
                    <Select onValueChange={setStageId} value={stageId || 'null'}>
                        <SelectTrigger><SelectValue placeholder={t('contact_dialog.no_stage_option')} /></SelectTrigger>
                        <SelectContent>
                        <SelectItem value="null">{t('contact_dialog.no_stage_option')}</SelectItem>
                        {funnelStages?.map((stage) => (<SelectItem key={stage.id} value={stage.id.toString()}>{stage.name}</SelectItem>))}
                        </SelectContent>
                    </Select>
                </div>
            </div>

            <div className="grid gap-2">
              <Label htmlFor="tags">{t('contact_dialog.tags_label')}</Label>
              <Popover>
                  <PopoverTrigger asChild>
                    <Button variant="outline" className="w-full justify-start font-normal">
                      <Tag className="h-4 w-4 mr-2" />
                      {selectedTags.size > 0 ? t('contact_dialog.tags_selected', {count: selectedTags.size}) : t('contact_dialog.select_tags')}
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-[300px] p-0" align="start">
                    <Command>
                      <CommandInput placeholder={t('contact_dialog.search_tags')} />
                      <CommandList>
                        <CommandEmpty>{t('contact_dialog.no_tags_found')}</CommandEmpty>
                        <CommandGroup>
                          {allTags?.map((tag) => (
                            <CommandItem key={tag.id} onSelect={() => {
                                setSelectedTags(prev => {
                                  const newSet = new Set(prev);
                                  if (newSet.has(tag.id)) newSet.delete(tag.id); else newSet.add(tag.id);
                                  return newSet;
                                });
                              }}>
                              <Check className={`mr-2 h-4 w-4 ${selectedTags.has(tag.id) ? "opacity-100" : "opacity-0"}`} />
                              {tag.name}
                            </CommandItem>
                          ))}
                        </CommandGroup>
                      </CommandList>
                    </Command>
                  </PopoverContent>
                </Popover>
            </div>

            <div className="grid gap-2">
              <Label htmlFor="notes">{t('contact_dialog.notes_label')}</Label>
              <Textarea id="notes" value={notes} onChange={(e) => setNotes(e.target.value)} placeholder={t('contact_dialog.notes_placeholder')} />
            </div>

             {customFields && customFields.length > 0 && (
                <div className="space-y-4 pt-2">
                    <div className="flex items-center gap-2">
                        <div className="h-px bg-border flex-1"></div>
                        <span className="text-xs font-semibold text-muted-foreground uppercase">Custom Fields</span>
                        <div className="h-px bg-border flex-1"></div>
                    </div>
                    {customFields.map((cf) => (
                        <div key={cf.id} className="grid gap-2">
                            <Label htmlFor={`cf-${cf.key}`}>{cf.name}</Label>
                            <div>
                                {cf.type === 'boolean' ? (
                                    <div className="flex items-center space-x-2 border p-2 rounded-md">
                                        <Switch 
                                            id={`cf-${cf.key}`}
                                            checked={!!customData[cf.key]} 
                                            onCheckedChange={(checked) => setCustomData(prev => ({ ...prev, [cf.key]: checked }))} 
                                        />
                                        <span className="text-sm text-muted-foreground">
                                            {customData[cf.key] ? 'Sim' : 'Não'}
                                        </span>
                                    </div>
                                ) : (
                                    <Input 
                                        id={`cf-${cf.key}`}
                                        value={customData[cf.key] || ''} 
                                        onChange={e => setCustomData(prev => ({ ...prev, [cf.key]: e.target.value }))}
                                        placeholder={cf.name}
                                    />
                                )}
                            </div>
                        </div>
                    ))}
                </div>
            )}
          </div>
          <DialogFooter>
            <Button type="button" variant="ghost" onClick={() => setIsOpen(false)}>{t('contact_dialog.cancel_btn')}</Button>
            <Button type="submit" disabled={isSaving}>
              {isSaving ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Save className="h-4 w-4 mr-2" />}
              {t('contact_dialog.save_btn')}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function ChatSidebar({ chatDetails, isCollapsed = false, onToggleCollapse, isGroup = false, onSyncMessages, isSyncingMessages }: ChatSidebarProps) {
  const t = useTranslations('chat_Sidebar');
  const searchParams = useSearchParams();
  const instanceId = searchParams.get('instanceId');

  const [isAssigningAgent, setIsAssigningAgent] = useState(false);
  const [isAssigningDepartment, setIsAssigningDepartment] = useState(false);
  const [isSettingFunnel, setIsSettingFunnel] = useState(false);
  const [isTagPopoverOpen, setIsTagPopoverOpen] = useState(false);
  const [newTagName, setNewTagName] = useState("");
  const [newTagColor, setNewTagColor] = useState("gray");
  const [localNotes, setLocalNotes] = useState("");
  const [isSavingNotes, setIsSavingNotes] = useState(false);
  const [activeMediaTab, setActiveMediaTab] = useState('images');
  
  const [localCustomData, setLocalCustomData] = useState<Record<string, any>>({});

  const number = chatDetails.remoteJid ? chatDetails.remoteJid.split('@')[0] : '...';
  const name = chatDetails.name || number;
  const remoteJid = chatDetails.remoteJid;

  const { data: teamData } = useSWR<TeamDataWithMembers>('/api/team', fetcher);
  const agents: Agent[] = teamData?.teamMembers.map(tm => tm.user) || [];

  const swrKey = remoteJid 
    ? (instanceId ? `/api/contacts/by-chat?jid=${remoteJid}&instanceId=${instanceId}` : `/api/contacts/by-chat?jid=${remoteJid}`) 
    : null;
    
  const { data: contact, error: contactError, mutate: mutateContact, isLoading } = useSWR<ContactData | null>(swrKey, fetcher);

  const { data: allTags, mutate: mutateTags } = useSWR<Tag[]>('/api/tags', fetcher);
  const { data: funnelStages } = useSWR<FunnelStage[]>('/api/funnel-stages', fetcher);
  const { data: departments } = useSWR<DepartmentRef[]>('/api/departments', fetcher);
  const { data: customFields } = useSWR<CustomField[]>('/api/custom-fields', fetcher);

  useEffect(() => {
    if (contact) {
        setLocalNotes(contact.notes || "");
        setLocalCustomData(contact.customData || {});
    } else {
        setLocalNotes("");
        setLocalCustomData({});
    }
  }, [contact]);

  const handleSaveNotes = async () => {
    if (!contact) return;
    setIsSavingNotes(true);
    mutateContact((prevData) => { if (!prevData) return prevData; return { ...prevData, notes: localNotes }; }, false);

    try {
      const res = await fetch(`/api/contacts/${contact.id}/notes`, {
        method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ notes: localNotes }),
      });
      if (!res.ok) throw new Error(t('toasts.notes_save_failed'));
      toast.success(t('toasts.notes_updated'));
    } catch (error) {
      toast.error(t('toasts.notes_save_failed'));
      mutateContact();
    } finally { setIsSavingNotes(false); }
  };

  const handleUpdateCustomData = async (key: string, value: any) => {
    if (!contact) return;
    const newData = { ...localCustomData, [key]: value };
    setLocalCustomData(newData);
    
    mutateContact(prev => prev ? ({ ...prev, customData: newData }) : null, false);

    try {
        await fetch(`/api/contacts/${contact.id}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ customData: newData })
        });
        toast.success(t('toasts.update_success') || "Updated");
    } catch(e) {
        toast.error(t('toasts.update_error') || "Error updating");
        mutateContact();
    }
  };

  const handleAssignAgent = async (agentId: string) => {
    if (!contact) return;
    const newAgentId = agentId === 'null' ? null : parseInt(agentId, 10);
    const oldAgent = contact.assignedUser;
    mutateContact((prev) => { if (!prev) return prev; const newAgent = agents.find(a => a.id === newAgentId) || null; return { ...prev, assignedUser: newAgent }; }, false);
    setIsAssigningAgent(true);
    try {
      const res = await fetch(`/api/contacts/${contact.id}/assign-agent`, { method: 'PUT', body: JSON.stringify({ agentId: newAgentId }), });
      if (!res.ok) throw new Error();
      toast.success(newAgentId ? t('toasts.agent_assigned') : t('toasts.agent_removed'));
    } catch (error) {
      toast.error(t('toasts.agent_save_error'));
      mutateContact((prev) => ({ ...prev!, assignedUser: oldAgent }), false);
    } finally { setIsAssigningAgent(false); mutateContact(); }
  };

  const handleAssignDepartment = async (deptId: string) => {
    if (!contact) return;
    const newDeptId = deptId === 'null' ? null : parseInt(deptId, 10);
    const oldDept = contact.assignedDepartment;
    mutateContact((prev) => {
      if (!prev) return prev;
      const newDept = departments?.find(d => d.id === newDeptId) || null;
      return { ...prev, assignedDepartment: newDept };
    }, false);
    setIsAssigningDepartment(true);
    try {
      const res = await fetch(`/api/contacts/${contact.id}/assign-department`, {
        method: 'PUT',
        body: JSON.stringify({ departmentId: newDeptId }),
      });
      if (!res.ok) throw new Error();
    } catch {
      mutateContact((prev) => ({ ...prev!, assignedDepartment: oldDept }), false);
    } finally {
      setIsAssigningDepartment(false);
      mutateContact();
    }
  };

  const handleSetFunnelStage = async (stageId: string) => {
    if (!contact) return;
    const newStageId = stageId === 'null' ? null : parseInt(stageId, 10);
    const oldStage = contact.funnelStage;
    mutateContact((prev) => { if (!prev) return prev; const newStage = funnelStages?.find(s => s.id === newStageId) || null; return { ...prev, funnelStage: newStage }; }, false);
    setIsSettingFunnel(true);
    try {
      const res = await fetch(`/api/contacts/${contact.id}/funnel-stage`, { method: 'PUT', body: JSON.stringify({ stageId: newStageId }), });
      if (!res.ok) throw new Error();
      toast.success(t('toasts.stage_updated'));
    } catch (error) {
      toast.error(t('toasts.stage_save_error'));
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

  const handleToggleTag = async (tag: Tag, forceRemove = false) => {
    if (!contact) return;
    const contactHasTag = contact.tags.some(t => t.id === tag.id);
    const shouldRemove = contactHasTag || forceRemove;
    mutateContact((prev) => { if (!prev) return prev; const newTags = shouldRemove ? prev.tags.filter(t => t.id !== tag.id) : [...prev.tags, tag]; return { ...prev, tags: newTags }; }, false);
    try {
      const url = `/api/contacts/${contact.id}/tags/${shouldRemove ? tag.id : ''}`;
      const method = shouldRemove ? 'DELETE' : 'POST';
      const res = await fetch(url, { method: method, body: shouldRemove ? null : JSON.stringify({ tagId: tag.id }), });
      if (!res.ok) throw new Error();
      toast.success(shouldRemove ? t('toasts.tag_removed', {name: tag.name}) : t('toasts.tag_added', {name: tag.name}));
    } catch (error) {
      toast.error(t('toasts.tag_update_error'));
      mutateContact();
    } finally { mutateContact(); }
  };

  const handleCreateAndAddTag = async (tagName: string, color: string = 'gray') => {
    if (!contact || !tagName.trim()) return;
    setNewTagName("");
    setNewTagColor("gray");
    setIsTagPopoverOpen(false);
    try {
      const resCreate = await fetch('/api/tags', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: tagName, color }) });
      const newTag: Tag = await resCreate.json();
      if (!resCreate.ok) {
         if (resCreate.status === 409) {
            const existingTag = allTags?.find(t => t.name === tagName);
            if (existingTag) await handleToggleTag(existingTag);
         } else throw new Error((newTag as any).error || t('toasts.tag_create_failed'));
      } else {
        mutateTags((prevTags = []) => [...prevTags, newTag], false);
        await handleToggleTag(newTag);
      }
    } catch (error: any) {
      toast.error(error.message || t('toasts.tag_create_error'));
      mutateTags();
    }
  };

  const availableTags = useMemo(() => {
    const contactTagIds = new Set(contact?.tags.map(t => t.id));
    return allTags?.filter(t => !contactTagIds.has(t.id)) || [];
  }, [allTags, contact]);

  const renderLoading = () => (<div className="flex-1 overflow-y-auto p-4 space-y-6 flex items-center justify-center"><Loader2 className="h-8 w-8 animate-spin text-muted-foreground" /></div>);
  const renderError = (message: string) => (<div className="flex-1 overflow-y-auto p-4 space-y-6"><p className="text-center text-destructive">{message}</p></div>);
  
  const renderGroupSidebar = () => {
    if (!remoteJid) return <div className="p-4 text-center text-sm text-muted-foreground">{t('main.select_chat_hint')}</div>;
    return (
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        <div className="p-3 border rounded-lg bg-muted/30 flex items-center gap-3">
          <Avatar className="h-12 w-12 border">
            <AvatarImage src={chatDetails.profilePicUrl || undefined} alt={name} />
            <AvatarFallback>{name.substring(0, 2).toUpperCase()}</AvatarFallback>
          </Avatar>
          <div className="overflow-hidden min-w-0 flex-1">
            <h3 className="font-medium text-base truncate" title={name}>{name}</h3>
            <div className="flex items-center text-xs text-muted-foreground mt-0.5">
              <Users className="h-3 w-3 mr-1" />
              <span>{t('main.group_label') || 'Grupo'}</span>
            </div>
          </div>
          {onSyncMessages && (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" className="h-8 w-8 shrink-0 text-muted-foreground hover:text-foreground">
                  <MoreVertical className="h-4 w-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem onClick={onSyncMessages} disabled={isSyncingMessages}>
                  {isSyncingMessages ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Download className="h-4 w-4 mr-2" />}
                  {t('sync_messages_menu_btn')}
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          )}
        </div>

        <div className="space-y-2">
          <h3 className="font-medium flex items-center mb-2"><HardDrive className="h-4 w-4 mr-2 text-muted-foreground" /> {t('media.assets_title')}</h3>
          <Tabs value={activeMediaTab} onValueChange={setActiveMediaTab}>
            <TabsList className="grid w-full grid-cols-6 h-12">
              <TabsTrigger value="images" className="h-10"><ImageIcon className="h-5 w-5" /></TabsTrigger>
              <TabsTrigger value="videos" className="h-10"><VideoIcon className="h-5 w-5" /></TabsTrigger>
              <TabsTrigger value="audio" className="h-10"><Mic className="h-5 w-5" /></TabsTrigger>
              <TabsTrigger value="docs" className="h-10"><FileText className="h-5 w-5" /></TabsTrigger>
              <TabsTrigger value="location" className="h-10"><MapPin className="h-5 w-5" /></TabsTrigger>
              <TabsTrigger value="contacts" className="h-10"><Contact className="h-5 w-5" /></TabsTrigger>
            </TabsList>
            <div className="mt-2 border rounded-md min-h-[100px] max-h-[300px] overflow-y-auto">
              {['images', 'videos'].includes(activeMediaTab)
                ? <MediaGrid type={activeMediaTab} remoteJid={remoteJid} instanceId={instanceId} />
                : <MediaList type={activeMediaTab} remoteJid={remoteJid} instanceId={instanceId} />
              }
            </div>
          </Tabs>
        </div>
      </div>
    );
  };

  const renderSidebarContent = () => {
    if (isGroup) return renderGroupSidebar();
    if (!remoteJid) return <div className="p-4 text-center text-sm text-muted-foreground">{t('main.select_chat_hint')}</div>;
    if (isLoading) return renderLoading();
    if (contactError) return renderError(t('main.error_loading'));

    if (!contact) {
      return (
        <div className="flex-1 flex flex-col p-4">
          <div className="p-4 border rounded-lg bg-muted/50 mb-4">
            <div className="flex items-center justify-between">
              <div className="flex-1 min-w-0 text-center">
                <h3 className="font-medium text-lg">{name}</h3>
                <p className="text-sm text-muted-foreground">+{number}</p>
              </div>
              {onSyncMessages && (
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="ghost" size="icon" className="h-8 w-8 shrink-0 text-muted-foreground hover:text-foreground">
                      <MoreVertical className="h-4 w-4" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuItem onClick={onSyncMessages} disabled={isSyncingMessages}>
                      {isSyncingMessages ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Download className="h-4 w-4 mr-2" />}
                      {t('sync_messages_menu_btn')}
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              )}
            </div>
            <p className="text-sm text-muted-foreground mt-2 text-center">{t('main.not_in_crm')}</p>
          </div>
          <SaveContactDialog chatDetails={chatDetails} onContactSaved={() => mutateContact()} agents={agents} />
          
          <div className="space-y-2 mt-auto pt-6">
              <h3 className="font-medium flex items-center mb-2"><HardDrive className="h-4 w-4 mr-2 text-muted-foreground" /> {t('media.assets_title')}</h3>
              <Tabs value={activeMediaTab} onValueChange={setActiveMediaTab}>
                <TabsList className="grid w-full grid-cols-6 h-12">
                  <TabsTrigger value="images" className="h-10"><ImageIcon className="h-5 w-5" /></TabsTrigger>
                  <TabsTrigger value="videos" className="h-10"><VideoIcon className="h-5 w-5" /></TabsTrigger>
                  <TabsTrigger value="audio" className="h-10"><Mic className="h-5 w-5" /></TabsTrigger>
                  <TabsTrigger value="docs" className="h-10"><FileText className="h-5 w-5" /></TabsTrigger>
                  <TabsTrigger value="location" className="h-10"><MapPin className="h-5 w-5" /></TabsTrigger>
                  <TabsTrigger value="contacts" className="h-10"><Contact className="h-5 w-5" /></TabsTrigger>
                </TabsList>
                <div className="mt-2 border rounded-md min-h-[100px] max-h-[300px] overflow-y-auto">
                    {['images', 'videos'].includes(activeMediaTab) 
                        ? <MediaGrid type={activeMediaTab} remoteJid={remoteJid} instanceId={instanceId} />
                        : <MediaList type={activeMediaTab} remoteJid={remoteJid} instanceId={instanceId} />
                    }
                </div>
              </Tabs>
          </div>
        </div>
      );
    }

    const displayName = contact.name || name;

    return (
      <div className="flex-1 overflow-y-auto">
        {}
        <div className="p-5 flex items-center gap-3.5">
          <Avatar className="h-11 w-11">
            <AvatarImage src={chatDetails.profilePicUrl || undefined} alt={displayName} />
            <AvatarFallback className="text-sm font-medium">{displayName.substring(0, 2).toUpperCase()}</AvatarFallback>
          </Avatar>
          <div className="overflow-hidden min-w-0 flex-1">
            <h3 className="font-semibold text-[15px] truncate leading-tight" title={displayName}>{displayName}</h3>
            <p className="text-[13px] text-muted-foreground mt-0.5 font-mono">+{number}</p>
          </div>
          {onSyncMessages && (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" className="h-8 w-8 shrink-0 text-muted-foreground hover:text-foreground rounded-lg">
                  <MoreVertical className="h-4 w-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem onClick={onSyncMessages} disabled={isSyncingMessages}>
                  {isSyncingMessages ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Download className="h-4 w-4 mr-2" />}
                  {t('sync_messages_menu_btn')}
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          )}
        </div>

        <div className="mx-5 border-t" />

        {}
        <div className="px-5 py-3 space-y-1">
          {}
          <div className="flex items-center justify-between h-10">
            <span className="text-[13px] text-muted-foreground">{t('main.funnel_stage_title')}</span>
            <Select onValueChange={handleSetFunnelStage} value={contact.funnelStage?.id?.toString() || 'null'} disabled={isSettingFunnel || !funnelStages}>
              <SelectTrigger className="h-7 w-auto max-w-[170px] border-none shadow-none bg-transparent hover:bg-accent px-2 text-[13px] font-medium gap-1 focus:ring-0 rounded-lg">
                <SelectValue placeholder={t('main.define_stage_placeholder')} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="null">{t('contact_dialog.no_stage_option')}</SelectItem>
                {funnelStages?.map((stage) => (
                  <SelectItem key={stage.id} value={stage.id.toString()}>
                    {stage.emoji} {stage.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {}
          <div className="flex items-center justify-between h-10">
            <span className="text-[13px] text-muted-foreground">{t('main.assign_agent_title')}</span>
            <Select onValueChange={handleAssignAgent} value={contact.assignedUser?.id?.toString() || 'null'} disabled={isAssigningAgent}>
              <SelectTrigger className="h-7 w-auto max-w-[170px] border-none shadow-none bg-transparent hover:bg-accent px-2 text-[13px] font-medium gap-1 focus:ring-0 rounded-lg">
                <SelectValue placeholder={t('main.agents_placeholder')} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="null">{t('contact_dialog.nobody_option')}</SelectItem>
                {agents.map((agent) => (
                  <SelectItem key={agent.id} value={agent.id.toString()}>{agent.name || agent.email}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {}
          <div className="flex items-center justify-between h-10">
            <span className="text-[13px] text-muted-foreground">{t('main.assign_department_title')}</span>
            <Select onValueChange={handleAssignDepartment} value={contact.assignedDepartment?.id?.toString() || 'null'} disabled={isAssigningDepartment}>
              <SelectTrigger className="h-7 w-auto max-w-[170px] border-none shadow-none bg-transparent hover:bg-accent px-2 text-[13px] font-medium gap-1 focus:ring-0 rounded-lg">
                <SelectValue placeholder={t('main.departments_placeholder')} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="null">{t('main.no_department')}</SelectItem>
                {departments?.map((dept) => (
                  <SelectItem key={dept.id} value={dept.id.toString()}>{dept.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="mx-5 border-t" />

        {}
        <div className="px-5 py-4">
          <div className="flex items-center justify-between mb-2.5">
            <span className="text-[13px] text-muted-foreground">{t('main.tags_title')}</span>
            <Popover open={isTagPopoverOpen} onOpenChange={(open) => { setIsTagPopoverOpen(open); if (!open) { setNewTagName(''); setNewTagColor('gray'); } }}>
              <PopoverTrigger asChild>
                <button className="text-[12px] text-muted-foreground hover:text-foreground flex items-center gap-0.5 transition-colors">
                  <Plus className="h-3.5 w-3.5" />
                </button>
              </PopoverTrigger>
              <PopoverContent className="w-72 p-0">
                <Command>
                  <CommandInput placeholder={t('contact_dialog.search_tags')} value={newTagName} onValueChange={setNewTagName} />
                  <CommandList>
                    <CommandEmpty>
                      <div className="px-2 py-2 space-y-2">
                        {}
                        <div className="flex items-center gap-1 justify-center">
                          {TAG_COLORS.map((c) => (
                            <button
                              key={c.value}
                              onClick={() => setNewTagColor(c.value)}
                              className={`h-5 w-5 rounded-full flex items-center justify-center transition-all ${c.dot} ${newTagColor === c.value ? 'ring-2 ring-offset-2 ring-offset-background ring-primary scale-110' : 'opacity-60 hover:opacity-100'}`}
                            >
                              {newTagColor === c.value && <Check className="h-3 w-3 text-white" />}
                            </button>
                          ))}
                        </div>
                        <Button variant="ghost" size="sm" className="w-full" onClick={() => handleCreateAndAddTag(newTagName, newTagColor)}>
                          {t('main.create_and_add', { name: newTagName })}
                        </Button>
                      </div>
                    </CommandEmpty>
                    <CommandGroup heading={t('main.existing_tags')}>
                      {availableTags.map((tag) => (
                        <CommandItem key={tag.id} onSelect={() => { handleToggleTag(tag); setIsTagPopoverOpen(false); }}>
                          <span className={`h-2.5 w-2.5 rounded-full mr-2 shrink-0 ${getTagDot(tag.color)}`} />
                          {tag.name}
                          <Check className={`ml-auto h-4 w-4 ${contact.tags.some(t => t.id === tag.id) ? "opacity-100" : "opacity-0"}`} />
                        </CommandItem>
                      ))}
                    </CommandGroup>
                  </CommandList>
                </Command>
              </PopoverContent>
            </Popover>
          </div>
          <div className="flex flex-wrap gap-1.5 min-h-[22px]">
            {contact.tags.length > 0 ? (
              contact.tags.map((tag) => {
                const tc = getTagClasses(tag.color);
                return (
                  <span key={tag.id} className={`group inline-flex items-center rounded-md text-[12px] font-medium h-6 px-2 border ${tc.bg}`}>
                    <span className={`h-1.5 w-1.5 rounded-full mr-1.5 ${tc.dot}`} />
                    {tag.name}
                    <button onClick={() => handleToggleTag(tag, true)} className="ml-1.5 opacity-0 group-hover:opacity-70 hover:!opacity-100 transition-opacity">
                      <X className="h-3 w-3" />
                    </button>
                  </span>
                );
              })
            ) : (
              <span className="text-[12px] text-muted-foreground/60">{t('main.no_tags')}</span>
            )}
          </div>
        </div>

        <div className="mx-5 border-t" />

        {}
        <div className="px-5 py-4">
          <div className="flex items-center justify-between mb-2.5">
            <span className="text-[13px] text-muted-foreground">{t('main.notes_title')}</span>
            {localNotes !== (contact.notes || "") && (
              <button
                onClick={handleSaveNotes}
                disabled={isSavingNotes}
                className="text-[12px] text-primary hover:text-primary/80 font-medium flex items-center gap-1 transition-colors disabled:opacity-50"
              >
                {isSavingNotes ? <Loader2 className="h-3 w-3 animate-spin" /> : <Save className="h-3 w-3" />}
                {t('main.save_notes_btn')}
              </button>
            )}
          </div>
          <Textarea
            value={localNotes}
            onChange={(e) => setLocalNotes(e.target.value)}
            className="min-h-[72px] resize-none border-transparent bg-muted/40 hover:bg-muted/60 focus:bg-muted/60 focus:border-border text-[13px] rounded-lg shadow-none transition-colors"
            placeholder={t('main.notes_placeholder')}
          />
        </div>

        {}
        {customFields && customFields.length > 0 && (
          <>
            <div className="mx-5 border-t" />
            <div className="px-5 py-4 space-y-3">
              <span className="text-[12px] font-medium uppercase tracking-wider text-muted-foreground/70">Custom Fields</span>
              {customFields.map(cf => (
                <div key={cf.id}>
                  {cf.type === 'boolean' ? (
                    <div className="flex items-center justify-between h-8">
                      <span className="text-[13px] text-muted-foreground">{cf.name}</span>
                      <Switch
                        checked={!!localCustomData[cf.key]}
                        onCheckedChange={(checked) => handleUpdateCustomData(cf.key, checked)}
                      />
                    </div>
                  ) : (
                    <div className="space-y-1">
                      <Label className="text-[12px] font-normal text-muted-foreground">{cf.name}</Label>
                      <Input
                        value={localCustomData[cf.key] || ''}
                        onChange={(e) => setLocalCustomData(prev => ({ ...prev, [cf.key]: e.target.value }))}
                        onBlur={(e) => handleUpdateCustomData(cf.key, e.target.value)}
                        className="h-8 text-[13px] border-transparent bg-muted/40 hover:bg-muted/60 focus:bg-muted/60 focus:border-border rounded-lg shadow-none transition-colors"
                      />
                    </div>
                  )}
                </div>
              ))}
            </div>
          </>
        )}

        <div className="mx-5 border-t" />

        {contact.chatId != null && (
          <>
            <div className="mx-5 border-t" />
            <details className="px-5 py-3 group">
              <summary className="text-[13px] text-muted-foreground flex items-center gap-1.5 cursor-pointer list-none select-none hover:text-foreground transition-colors">
                <ScrollText className="h-3.5 w-3.5" />
                {t('activity.title')}
                <ChevronDown className="h-3 w-3 ml-auto transition-transform group-open:rotate-180" />
              </summary>
              <div className="pt-2">
                <ActivityTimeline chatId={contact.chatId} />
              </div>
            </details>
          </>
        )}

        <div className="mx-5 border-t" />

        {}
        <div className="px-5 py-4">
          <span className="text-[13px] text-muted-foreground mb-2.5 block">{t('media.assets_title')}</span>
          <Tabs value={activeMediaTab} onValueChange={setActiveMediaTab}>
            <TabsList className="grid w-full grid-cols-6 h-9 rounded-lg">
              <TabsTrigger value="images" className="h-7 rounded-md px-0"><ImageIcon className="h-4 w-4" /></TabsTrigger>
              <TabsTrigger value="videos" className="h-7 rounded-md px-0"><VideoIcon className="h-4 w-4" /></TabsTrigger>
              <TabsTrigger value="audio" className="h-7 rounded-md px-0"><Mic className="h-4 w-4" /></TabsTrigger>
              <TabsTrigger value="docs" className="h-7 rounded-md px-0"><FileText className="h-4 w-4" /></TabsTrigger>
              <TabsTrigger value="location" className="h-7 rounded-md px-0"><MapPin className="h-4 w-4" /></TabsTrigger>
              <TabsTrigger value="contacts" className="h-7 rounded-md px-0"><Contact className="h-4 w-4" /></TabsTrigger>
            </TabsList>
            <div className="mt-2 border rounded-lg min-h-[80px] max-h-[260px] overflow-y-auto">
              {['images', 'videos'].includes(activeMediaTab)
                ? <MediaGrid type={activeMediaTab} remoteJid={remoteJid} instanceId={instanceId} />
                : <MediaList type={activeMediaTab} remoteJid={remoteJid} instanceId={instanceId} />
              }
            </div>
          </Tabs>
        </div>
      </div>
    );
  };

  return (
    <aside className={cn(
      "flex flex-col border-l bg-card shrink-0 h-screen transition-all duration-300 ease-in-out overflow-hidden",
      isCollapsed ? "w-0 border-l-0" : "w-80"
    )}>
      {!isCollapsed && renderSidebarContent()}
    </aside>
  );
}