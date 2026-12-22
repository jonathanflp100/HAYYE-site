import React, { useCallback, useEffect, useMemo, useState } from 'react';
import type { ColumnDef } from '@tanstack/react-table';
import { Eye, Loader2, Pencil, Plus, Trash2, Upload } from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '../../lib/supabase';
import { formatDateTimeBR } from '../../lib/format';
import { uploadFileToBucket } from '../../lib/adminHelpers';
import type { AssistantConversation, AssistantMessage, Profile } from '../../types';
import { Button } from '../../components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '../../components/ui/dialog';
import { Input } from '../../components/ui/input';
import { Label } from '../../components/ui/label';
import { Switch } from '../../components/ui/switch';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../../components/ui/tabs';
import { DataTable } from '../../components/admin/DataTable';
import { StatusText } from '../../components/admin/StatusText';

interface KbDocumentRow {
  id: string;
  title: string;
  doc_type?: string | null;
  type?: string | null;
  file_path?: string | null;
  file_url?: string | null;
  approved: boolean;
  version?: string | null;
  created_at?: string;
}

interface AdminConversationRow extends AssistantConversation {
  user_name?: string;
}

interface AdminMessageRow extends AssistantMessage {
  unanswered?: boolean | null;
  needs_review?: boolean | null;
  is_unanswered?: boolean | null;
}

export const AssistantAdminPage: React.FC = () => {
  const [docs, setDocs] = useState<KbDocumentRow[]>([]);
  const [conversations, setConversations] = useState<AdminConversationRow[]>([]);
  const [messages, setMessages] = useState<AdminMessageRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [onlyUnanswered, setOnlyUnanswered] = useState(true);

  const [docOpen, setDocOpen] = useState(false);
  const [docId, setDocId] = useState<string | null>(null);
  const [docTitle, setDocTitle] = useState('');
  const [docType, setDocType] = useState('protocolo');
  const [docFilePath, setDocFilePath] = useState('');
  const [docVersion, setDocVersion] = useState('v1');
  const [docApproved, setDocApproved] = useState(true);
  const [uploadingFile, setUploadingFile] = useState(false);
  const [savingDoc, setSavingDoc] = useState(false);

  const [selectedConv, setSelectedConv] = useState<AdminConversationRow | null>(null);

  const loadData = useCallback(async () => {
    if (!supabase) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const [kbRes, convRes, msgRes, profRes] = await Promise.all([
        supabase.from('kb_documents').select('*').order('created_at', { ascending: false }),
        supabase.from('conversations').select('*').order('created_at', { ascending: false }),
        supabase.from('messages').select('*').order('created_at', { ascending: false }),
        supabase.from('profiles').select('id, full_name'),
      ]);

      const profMap = new Map<string, string>();
      if (Array.isArray(profRes.data)) {
        profRes.data.forEach((p) => {
          const item = p as Pick<Profile, 'id' | 'full_name'>;
          profMap.set(item.id, item.full_name);
        });
      }

      setDocs(Array.isArray(kbRes.data) ? (kbRes.data as KbDocumentRow[]) : []);
      setConversations(
        (Array.isArray(convRes.data) ? convRes.data : []).map((c) => {
          const item = c as AdminConversationRow;
          return {
            ...item,
            user_name: (item.user_id && profMap.get(item.user_id)) || 'Usuário',
          };
        })
      );
      setMessages(Array.isArray(msgRes.data) ? (msgRes.data as AdminMessageRow[]) : []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleUploadKbFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingFile(true);
    try {
      const res = await uploadFileToBucket('knowledge-base', file);
      if ('error' in res) {
        toast.error(res.error);
        return;
      }
      setDocFilePath(res.path);
      toast.success('Arquivo enviado para knowledge-base!');
    } finally {
      setUploadingFile(false);
      e.target.value = '';
    }
  };

  const handleSaveDoc = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase) return;
    const payload = {
      title: docTitle.trim(),
      doc_type: docType.trim() || 'material',
      file_path: docFilePath.trim() || null,
      approved: docApproved,
      version: docVersion.trim() || 'v1',
    };
    setSavingDoc(true);
    try {
      const { error } = docId
        ? await supabase.from('kb_documents').update(payload).eq('id', docId)
        : await supabase.from('kb_documents').insert(payload);
      if (error) {
        toast.error(error.message);
        return;
      }
      toast.success('Documento salvo!');
      setDocOpen(false);
      await loadData();
    } finally {
      setSavingDoc(false);
    }
  };

  const handleDeleteDoc = async (id: string) => {
    if (!supabase) return;
    const { error } = await supabase.from('kb_documents').delete().eq('id', id);
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success('Documento removido.');
    await loadData();
  };

  const filteredMessages = useMemo(() => {
    if (!onlyUnanswered) return messages;
    return messages.filter(
      (m) =>
        m.unanswered === true ||
        m.needs_review === true ||
        m.is_unanswered === true
    );
  }, [messages, onlyUnanswered]);

  const selectedConvMessages = useMemo(() => {
    if (!selectedConv) return [];
    return messages
      .filter((m) => m.conversation_id === selectedConv.id)
      .sort((a, b) => a.created_at.localeCompare(b.created_at));
  }, [messages, selectedConv]);

  const kbColumns = useMemo<ColumnDef<KbDocumentRow, unknown>[]>(
    () => [
      { accessorKey: 'title', header: 'Título' },
      {
        id: 'type',
        header: 'Tipo',
        cell: ({ row }) => row.original.doc_type || row.original.type || '—',
      },
      { accessorKey: 'version', header: 'Versão' },
      {
        accessorKey: 'approved',
        header: 'Aprovado',
        cell: ({ row }) => (
          <StatusText
            label={row.original.approved ? 'Aprovado' : 'Pendente'}
            tone={row.original.approved ? 'success' : 'warning'}
          />
        ),
      },
      {
        id: 'actions',
        header: 'Ações',
        enableSorting: false,
        cell: ({ row }) => (
          <div className="flex items-center gap-1.5">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                const d = row.original;
                setDocId(d.id);
                setDocTitle(d.title);
                setDocType(d.doc_type || d.type || 'protocolo');
                setDocFilePath(d.file_path || d.file_url || '');
                setDocVersion(d.version || 'v1');
                setDocApproved(Boolean(d.approved));
                setDocOpen(true);
              }}
            >
              <Pencil className="w-3.5 h-3.5" />
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="text-red-700"
              onClick={() => void handleDeleteDoc(row.original.id)}
            >
              <Trash2 className="w-3.5 h-3.5" />
            </Button>
          </div>
        ),
      },
    ],
    []
  );

  const convColumns = useMemo<ColumnDef<AdminConversationRow, unknown>[]>(
    () => [
      { accessorKey: 'user_name', header: 'Usuário' },
      {
        accessorKey: 'title',
        header: 'Assunto',
        cell: ({ row }) => row.original.title || 'Conversa com Assistente HAYYE',
      },
      {
        accessorKey: 'created_at',
        header: 'Data',
        cell: ({ row }) => (
          <span className="tabular-nums">{formatDateTimeBR(row.original.created_at)}</span>
        ),
      },
      {
        id: 'actions',
        header: 'Ações',
        enableSorting: false,
        cell: ({ row }) => (
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setSelectedConv(row.original)}
          >
            <Eye className="w-3.5 h-3.5" />
            Ver conversa
          </Button>
        ),
      },
    ],
    []
  );

  const msgColumns = useMemo<ColumnDef<AdminMessageRow, unknown>[]>(
    () => [
      { accessorKey: 'role', header: 'Papel' },
      {
        accessorKey: 'content',
        header: 'Mensagem',
        cell: ({ row }) => (
          <p className="max-w-lg truncate text-xs">{row.original.content}</p>
        ),
      },
      {
        id: 'flag',
        header: 'Marcação',
        cell: ({ row }) => {
          const flagged =
            row.original.unanswered || row.original.needs_review || row.original.is_unanswered;
          return (
            <StatusText
              label={flagged ? 'Sem resposta' : 'Respondida'}
              tone={flagged ? 'warning' : 'success'}
            />
          );
        },
      },
      {
        accessorKey: 'created_at',
        header: 'Data',
        cell: ({ row }) => (
          <span className="tabular-nums">{formatDateTimeBR(row.original.created_at)}</span>
        ),
      },
    ],
    []
  );

  return (
    <Tabs defaultValue="kb" className="space-y-4">
      <TabsList>
        <TabsTrigger value="kb">Base de conhecimento ({docs.length})</TabsTrigger>
        <TabsTrigger value="mensagens">Mensagens sem resposta</TabsTrigger>
        <TabsTrigger value="conversas">Conversas ({conversations.length})</TabsTrigger>
      </TabsList>

      <TabsContent value="kb">
        <DataTable
          data={docs}
          columns={kbColumns}
          csvFilename="kb_documents_hayye"
          loading={loading}
          toolbarExtra={
            <Button
              type="button"
              variant="gold"
              size="sm"
              onClick={() => {
                setDocId(null);
                setDocTitle('');
                setDocType('protocolo');
                setDocFilePath('');
                setDocVersion('v1');
                setDocApproved(true);
                setDocOpen(true);
              }}
            >
              <Plus className="w-3.5 h-3.5" />
              Novo documento
            </Button>
          }
        />
      </TabsContent>

      <TabsContent value="mensagens">
        <DataTable
          data={filteredMessages}
          columns={msgColumns}
          csvFilename="mensagens_assistente"
          loading={loading}
          emptyTitle="Nenhuma mensagem pendente"
          emptyDescription="Mensagens marcadas como sem resposta aparecerão aqui."
          toolbarExtra={
            <label className="flex items-center gap-2 text-xs cursor-pointer">
              <Switch checked={onlyUnanswered} onCheckedChange={setOnlyUnanswered} />
              Mostrar somente marcadas como sem resposta
            </label>
          }
        />
      </TabsContent>

      <TabsContent value="conversas">
        <DataTable
          data={conversations}
          columns={convColumns}
          csvFilename="conversas_assistente"
          loading={loading}
        />
      </TabsContent>

      <Dialog open={docOpen} onOpenChange={setDocOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>{docId ? 'Editar documento' : 'Novo documento da base'}</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSaveDoc} className="space-y-3">
            <div className="space-y-1">
              <Label>Título *</Label>
              <Input required value={docTitle} onChange={(e) => setDocTitle(e.target.value)} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label>Tipo</Label>
                <Input value={docType} onChange={(e) => setDocType(e.target.value)} />
              </div>
              <div className="space-y-1">
                <Label>Versão</Label>
                <Input value={docVersion} onChange={(e) => setDocVersion(e.target.value)} />
              </div>
            </div>
            <div className="space-y-1">
              <Label>Arquivo (bucket knowledge-base)</Label>
              <div className="flex gap-2">
                <Input value={docFilePath} onChange={(e) => setDocFilePath(e.target.value)} />
                <label className="px-3 h-9 inline-flex items-center gap-1.5 rounded-lg border border-[#163A2B]/20 text-xs cursor-pointer">
                  {uploadingFile ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Upload className="w-3.5 h-3.5" />}
                  Upload
                  <input type="file" className="hidden" onChange={handleUploadKbFile} />
                </label>
              </div>
            </div>
            <label className="flex items-center gap-2 text-xs cursor-pointer">
              <Switch checked={docApproved} onCheckedChange={setDocApproved} />
              Aprovado para uso da IA
            </label>
            <DialogFooter>
              <Button type="submit" disabled={savingDoc}>
                {savingDoc && <Loader2 className="w-4 h-4 animate-spin" />} Salvar
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={Boolean(selectedConv)} onOpenChange={(o) => !o && setSelectedConv(null)}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Conversa · {selectedConv?.user_name}</DialogTitle>
            <DialogDescription>{selectedConv?.title}</DialogDescription>
          </DialogHeader>
          <div className="space-y-2 max-h-[60vh] overflow-y-auto text-xs">
            {selectedConvMessages.map((m) => (
              <div
                key={m.id}
                className={`rounded-lg p-3 ${
                  m.role === 'user'
                    ? 'bg-[#163A2B] text-[#FBF8F2] ml-8'
                    : 'bg-[#F6EFE3] text-[#163A2B] mr-8'
                }`}
              >
                <p className="font-semibold mb-1 opacity-75">
                  {m.role === 'user' ? 'Usuário' : 'Assistente'} · {formatDateTimeBR(m.created_at)}
                </p>
                <p className="whitespace-pre-line">{m.content}</p>
              </div>
            ))}
          </div>
        </DialogContent>
      </Dialog>
    </Tabs>
  );
};
