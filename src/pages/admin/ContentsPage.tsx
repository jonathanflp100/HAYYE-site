import React, { useCallback, useEffect, useMemo, useState } from 'react';
import type { ColumnDef } from '@tanstack/react-table';
import { Loader2, Pencil, Plus, RefreshCw, Trash2, Upload } from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '../../lib/supabase';
import { formatDateBR } from '../../lib/format';
import { resolvePublicStorageUrl, uploadFileToBucket } from '../../lib/adminHelpers';
import type { ContentItem, ContentKind } from '../../types';
import { Button } from '../../components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '../../components/ui/dialog';
import { Input } from '../../components/ui/input';
import { Label } from '../../components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../../components/ui/select';
import { Switch } from '../../components/ui/switch';
import { Textarea } from '../../components/ui/textarea';
import { DataTable } from '../../components/admin/DataTable';
import { StatusText } from '../../components/admin/StatusText';

export const ContentsPage: React.FC = () => {
  const [contents, setContents] = useState<ContentItem[]>([]);
  const [loading, setLoading] = useState(true);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('Bem-estar');
  const [kind, setKind] = useState<ContentKind>('video');
  const [durationMin, setDurationMin] = useState('10');
  const [coverUrl, setCoverUrl] = useState('');
  const [youtubeUrl, setYoutubeUrl] = useState('');
  const [body, setBody] = useState('');
  const [published, setPublished] = useState(true);
  const [uploadingCover, setUploadingCover] = useState(false);
  const [saving, setSaving] = useState(false);

  const loadContents = useCallback(async () => {
    if (!supabase) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('contents')
        .select('*')
        .order('created_at', { ascending: false });
      if (error) {
        toast.error(error.message);
        return;
      }
      setContents(Array.isArray(data) ? (data as ContentItem[]) : []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadContents();
  }, [loadContents]);

  const openNew = () => {
    setEditingId(null);
    setTitle('');
    setDescription('');
    setCategory('Bem-estar');
    setKind('video');
    setDurationMin('10');
    setCoverUrl('');
    setYoutubeUrl('');
    setBody('');
    setPublished(true);
    setModalOpen(true);
  };

  const openEdit = (c: ContentItem) => {
    setEditingId(c.id);
    setTitle(c.title);
    setDescription(c.description || '');
    setCategory(c.category || 'Bem-estar');
    setKind((c.kind as ContentKind) || 'video');
    setDurationMin(c.duration_min ? String(c.duration_min) : '');
    setCoverUrl(c.cover_url || '');
    setYoutubeUrl(c.youtube_url || '');
    setBody(c.body || '');
    setPublished(c.published !== false);
    setModalOpen(true);
  };

  const handleCoverUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingCover(true);
    try {
      const res = await uploadFileToBucket('content-covers', file);
      if ('error' in res) {
        toast.error(res.error);
        return;
      }
      setCoverUrl(res.path);
      toast.success('Capa enviada para content-covers!');
    } finally {
      setUploadingCover(false);
      e.target.value = '';
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase) return;
    const payload = {
      title: title.trim(),
      description: description.trim() || null,
      category: category.trim() || 'Geral',
      kind,
      duration_min: durationMin ? Number.parseInt(durationMin, 10) || null : null,
      cover_url: coverUrl.trim() || null,
      youtube_url: youtubeUrl.trim() || null,
      body: body.trim() || null,
      published,
    };
    setSaving(true);
    try {
      const { error } = editingId
        ? await supabase.from('contents').update(payload).eq('id', editingId)
        : await supabase.from('contents').insert(payload);
      if (error) {
        toast.error(error.message);
        return;
      }
      toast.success(editingId ? 'Conteúdo atualizado!' : 'Conteúdo publicado!');
      setModalOpen(false);
      await loadContents();
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!supabase) return;
    const { error } = await supabase.from('contents').delete().eq('id', id);
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success('Conteúdo removido.');
    await loadContents();
  };

  const columns = useMemo<ColumnDef<ContentItem, unknown>[]>(
    () => [
      {
        accessorKey: 'title',
        header: 'Título',
        cell: ({ row }) => {
          const thumb = resolvePublicStorageUrl('content-covers', row.original.cover_url);
          return (
            <div className="flex items-center gap-2.5">
              <div className="w-12 h-8 rounded bg-[#F6EFE3] overflow-hidden shrink-0">
                {thumb && (
                  <img
                    src={thumb}
                    alt={row.original.title}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                )}
              </div>
              <span className="font-medium text-[#163A2B]">{row.original.title}</span>
            </div>
          );
        },
      },
      { accessorKey: 'category', header: 'Categoria' },
      { accessorKey: 'kind', header: 'Formato' },
      {
        accessorKey: 'published',
        header: 'Publicado',
        cell: ({ row }) => (
          <StatusText
            label={row.original.published ? 'Publicado' : 'Rascunho'}
            tone={row.original.published ? 'success' : 'neutral'}
          />
        ),
      },
      {
        accessorKey: 'created_at',
        header: 'Criado em',
        cell: ({ row }) => (
          <span className="tabular-nums">{formatDateBR(row.original.created_at)}</span>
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
              onClick={() => openEdit(row.original)}
            >
              <Pencil className="w-3.5 h-3.5" />
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="text-red-700"
              onClick={() => void handleDelete(row.original.id)}
            >
              <Trash2 className="w-3.5 h-3.5" />
            </Button>
          </div>
        ),
      },
    ],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  return (
    <div className="space-y-4">
      <DataTable
        data={contents}
        columns={columns}
        csvFilename="conteudos_hayye"
        loading={loading}
        toolbarExtra={
          <>
            <Button type="button" variant="outline" size="sm" onClick={() => void loadContents()}>
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              Atualizar
            </Button>
            <Button type="button" variant="gold" size="sm" onClick={openNew}>
              <Plus className="w-3.5 h-3.5" />
              Novo conteúdo
            </Button>
          </>
        }
      />

      <Dialog open={modalOpen} onOpenChange={setModalOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>{editingId ? 'Editar conteúdo' : 'Novo conteúdo'}</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSave} className="space-y-3">
            <div className="space-y-1">
              <Label>Título *</Label>
              <Input required value={title} onChange={(e) => setTitle(e.target.value)} />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="space-y-1">
                <Label>Categoria</Label>
                <Input value={category} onChange={(e) => setCategory(e.target.value)} />
              </div>
              <div className="space-y-1">
                <Label>Tipo</Label>
                <Select value={kind} onValueChange={(v) => setKind(v as ContentKind)}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="video">Vídeo</SelectItem>
                    <SelectItem value="aula">Aula</SelectItem>
                    <SelectItem value="receita">Receita</SelectItem>
                    <SelectItem value="material">Material</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1">
                <Label>Duração (min)</Label>
                <Input type="number" value={durationMin} onChange={(e) => setDurationMin(e.target.value)} />
              </div>
            </div>

            <div className="space-y-1">
              <Label>Capa (bucket content-covers ou URL)</Label>
              <div className="flex gap-2">
                <Input value={coverUrl} onChange={(e) => setCoverUrl(e.target.value)} />
                <label className="px-3 h-9 inline-flex items-center gap-1.5 rounded-lg border border-[#163A2B]/20 text-xs cursor-pointer hover:bg-[#F3ECE0]">
                  {uploadingCover ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Upload className="w-3.5 h-3.5" />}
                  Upload
                  <input type="file" accept="image/*" className="hidden" onChange={handleCoverUpload} />
                </label>
              </div>
            </div>

            <div className="space-y-1">
              <Label>Link do YouTube</Label>
              <Input
                value={youtubeUrl}
                onChange={(e) => setYoutubeUrl(e.target.value)}
                placeholder="https://www.youtube.com/watch?v=..."
              />
            </div>

            <div className="space-y-1">
              <Label>Descrição resumida</Label>
              <Textarea rows={2} value={description} onChange={(e) => setDescription(e.target.value)} />
            </div>

            <div className="space-y-1">
              <Label>Texto / Receita / Material completo</Label>
              <Textarea rows={5} value={body} onChange={(e) => setBody(e.target.value)} />
            </div>

            <label className="flex items-center gap-2 text-xs cursor-pointer">
              <Switch checked={published} onCheckedChange={setPublished} />
              Publicado no app
            </label>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>
                Cancelar
              </Button>
              <Button type="submit" disabled={saving}>
                {saving && <Loader2 className="w-4 h-4 animate-spin" />} Salvar
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
};
