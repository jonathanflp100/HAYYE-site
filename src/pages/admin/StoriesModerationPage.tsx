import React, { useCallback, useEffect, useMemo, useState } from 'react';
import type { ColumnDef } from '@tanstack/react-table';
import {
  Check,
  ExternalLink,
  Eye,
  Flag,
  Loader2,
  RefreshCw,
  ShieldCheck,
  Star,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '../../lib/supabase';
import { formatDateBR, formatDateTimeBR } from '../../lib/format';
import { createSignedStorageUrl } from '../../lib/adminHelpers';
import type { Profile } from '../../types';
import { Button } from '../../components/ui/button';
import { Checkbox } from '../../components/ui/checkbox';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '../../components/ui/dialog';
import { Label } from '../../components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../../components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../../components/ui/tabs';
import { Textarea } from '../../components/ui/textarea';
import { DataTable } from '../../components/admin/DataTable';
import { StatusText } from '../../components/admin/StatusText';

interface AdminTestimonialRow {
  id: string;
  user_id: string;
  title?: string | null;
  body: string;
  category?: string | null;
  period?: string | null;
  display_mode?: string | null;
  media_path?: string | null;
  media_paths?: string[] | null;
  media_type?: string | null;
  consent_app?: boolean;
  consent_ads?: boolean;
  status: string;
  moderation_note?: string | null;
  is_featured?: boolean;
  created_at: string;
  author_name?: string;
}

interface TestimonialReportRow {
  id: string;
  testimonial_id: string;
  user_id?: string | null;
  reason: string;
  status?: string | null;
  created_at: string;
  testimonial_body?: string;
}

export const StoriesModerationPage: React.FC = () => {
  const [stories, setStories] = useState<AdminTestimonialRow[]>([]);
  const [reports, setReports] = useState<TestimonialReportRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('pendente');

  const [reviewStory, setReviewStory] = useState<AdminTestimonialRow | null>(null);
  const [mediaSignedUrl, setMediaSignedUrl] = useState<string | null>(null);
  const [loadingMedia, setLoadingMedia] = useState(false);
  const [modNote, setModNote] = useState('');
  const [checkNoCure, setCheckNoCure] = useState(false);
  const [checkNoTherapy, setCheckNoTherapy] = useState(false);
  const [checkNoThirdParty, setCheckNoThirdParty] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const loadData = useCallback(async () => {
    if (!supabase) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const [testRes, repRes, profRes] = await Promise.all([
        supabase.from('testimonials').select('*').order('created_at', { ascending: false }),
        supabase
          .from('testimonial_reports')
          .select('*')
          .order('created_at', { ascending: false }),
        supabase.from('profiles').select('id, full_name'),
      ]);

      const profMap = new Map<string, string>();
      if (Array.isArray(profRes.data)) {
        profRes.data.forEach((p) => {
          const item = p as Pick<Profile, 'id' | 'full_name'>;
          profMap.set(item.id, item.full_name);
        });
      }

      const storyList = (Array.isArray(testRes.data) ? testRes.data : []).map((row) => {
        const s = row as AdminTestimonialRow;
        return {
          ...s,
          author_name: profMap.get(s.user_id) || 'Usuário',
        };
      });
      setStories(storyList);

      const storyMap = new Map<string, string>();
      storyList.forEach((s) => storyMap.set(s.id, s.body));

      const reportList = (Array.isArray(repRes.data) ? repRes.data : []).map((row) => {
        const r = row as TestimonialReportRow;
        return {
          ...r,
          testimonial_body: storyMap.get(r.testimonial_id) || '',
        };
      });
      setReports(reportList);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const filteredStories = useMemo(() => {
    if (statusFilter === 'todos') return stories;
    return stories.filter((s) => s.status === statusFilter);
  }, [stories, statusFilter]);

  const handleOpenReview = async (story: AdminTestimonialRow) => {
    setReviewStory(story);
    setModNote(story.moderation_note || '');
    setCheckNoCure(false);
    setCheckNoTherapy(false);
    setCheckNoThirdParty(false);
    setMediaSignedUrl(null);

    const path = story.media_path || story.media_paths?.[0];
    if (!path) return;

    setLoadingMedia(true);
    try {
      const url = await createSignedStorageUrl('testimonials', path, 300);
      setMediaSignedUrl(url);
    } finally {
      setLoadingMedia(false);
    }
  };

  const handleModerate = async (status: 'aprovado' | 'reprovado' | 'ajuste') => {
    if (!supabase || !reviewStory) return;
    if (status === 'aprovado' && (!checkNoCure || !checkNoTherapy || !checkNoThirdParty)) {
      toast.error('Marque os 3 itens do checklist antes de aprovar a história.');
      return;
    }
    if ((status === 'reprovado' || status === 'ajuste') && !modNote.trim()) {
      toast.error('Informe uma observação para reprovação ou solicitação de ajuste.');
      return;
    }

    setSubmitting(true);
    try {
      const { error } = await supabase.rpc('admin_moderate_testimonial', {
        p_id: reviewStory.id,
        p_status: status,
        p_note: modNote.trim() || null,
      });
      if (error) {
        toast.error(error.message || 'Erro ao moderar história.');
        return;
      }
      toast.success(`História marcada como "${status}".`);
      setReviewStory(null);
      await loadData();
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleFeatured = async (story: AdminTestimonialRow) => {
    if (!supabase) return;
    const nextVal = !story.is_featured;
    const { error } = await supabase
      .from('testimonials')
      .update({ is_featured: nextVal })
      .eq('id', story.id);
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success(nextVal ? 'Marcada como destaque!' : 'Removida dos destaques.');
    await loadData();
  };

  const handleUpdateReportStatus = async (reportId: string, nextStatus: string) => {
    if (!supabase) return;
    const { error } = await supabase
      .from('testimonial_reports')
      .update({ status: nextStatus })
      .eq('id', reportId);
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success('Denúncia atualizada.');
    await loadData();
  };

  const storyColumns = useMemo<ColumnDef<AdminTestimonialRow, unknown>[]>(
    () => [
      {
        accessorKey: 'author_name',
        header: 'Autor / Título',
        cell: ({ row }) => (
          <div>
            <p className="font-medium text-[#163A2B]">{row.original.title || 'Relato HAYYE'}</p>
            <p className="text-[11px] text-[#163A2B]/60">
              {row.original.author_name} · Exibição: {row.original.display_mode || 'nome'}
            </p>
          </div>
        ),
      },
      {
        accessorKey: 'consent_app',
        header: 'Consentimentos',
        cell: ({ row }) => (
          <div className="text-[11px] space-y-0.5">
            <p>App: {row.original.consent_app ? 'Sim' : 'Não'}</p>
            <p>Anúncios: {row.original.consent_ads ? 'Sim' : 'Não'}</p>
          </div>
        ),
      },
      {
        accessorKey: 'status',
        header: 'Status',
        cell: ({ row }) => {
          const st = row.original.status;
          const tone =
            st === 'aprovado'
              ? 'success'
              : st === 'pendente' || st === 'ajuste'
              ? 'warning'
              : 'danger';
          return <StatusText label={st} tone={tone} />;
        },
      },
      {
        accessorKey: 'is_featured',
        header: 'Destaque',
        cell: ({ row }) => (
          <Button
            type="button"
            variant={row.original.is_featured ? 'gold' : 'outline'}
            size="sm"
            onClick={() => void handleToggleFeatured(row.original)}
          >
            <Star className="w-3.5 h-3.5" />
            {row.original.is_featured ? 'Destaque' : 'Destacar'}
          </Button>
        ),
      },
      {
        accessorKey: 'created_at',
        header: 'Data',
        cell: ({ row }) => (
          <span className="tabular-nums">{formatDateBR(row.original.created_at)}</span>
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
            onClick={() => void handleOpenReview(row.original)}
          >
            <Eye className="w-3.5 h-3.5" />
            Moderar
          </Button>
        ),
      },
    ],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  const reportColumns = useMemo<ColumnDef<TestimonialReportRow, unknown>[]>(
    () => [
      {
        accessorKey: 'reason',
        header: 'Motivo da denúncia',
      },
      {
        accessorKey: 'testimonial_body',
        header: 'Trecho da história',
        cell: ({ row }) => (
          <p className="max-w-xs truncate text-xs text-[#163A2B]/75">
            {row.original.testimonial_body || row.original.testimonial_id}
          </p>
        ),
      },
      {
        accessorKey: 'status',
        header: 'Status',
        cell: ({ row }) => (
          <StatusText
            label={row.original.status || 'aberta'}
            tone={row.original.status === 'resolvida' ? 'success' : 'warning'}
          />
        ),
      },
      {
        accessorKey: 'created_at',
        header: 'Recebida em',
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
            onClick={() => void handleUpdateReportStatus(row.original.id, 'resolvida')}
          >
            <Check className="w-3.5 h-3.5" />
            Marcar resolvida
          </Button>
        ),
      },
    ],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  return (
    <Tabs defaultValue="moderacao" className="space-y-4">
      <TabsList>
        <TabsTrigger value="moderacao">Fila de moderação ({stories.length})</TabsTrigger>
        <TabsTrigger value="denuncias">
          <Flag className="w-3.5 h-3.5 mr-1.5" />
          Denúncias ({reports.length})
        </TabsTrigger>
      </TabsList>

      <TabsContent value="moderacao">
        <DataTable
          data={filteredStories}
          columns={storyColumns}
          csvFilename="historias_moderacao"
          loading={loading}
          toolbarExtra={
            <>
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className="w-[175px]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="pendente">Pendentes</SelectItem>
                  <SelectItem value="ajuste">Em ajuste</SelectItem>
                  <SelectItem value="aprovado">Aprovadas</SelectItem>
                  <SelectItem value="reprovado">Reprovadas</SelectItem>
                  <SelectItem value="todos">Todas</SelectItem>
                </SelectContent>
              </Select>
              <Button type="button" variant="outline" size="sm" onClick={() => void loadData()}>
                <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
                Atualizar
              </Button>
            </>
          }
        />
      </TabsContent>

      <TabsContent value="denuncias">
        <DataTable
          data={reports}
          columns={reportColumns}
          csvFilename="denuncias_historias"
          loading={loading}
          emptyTitle="Nenhuma denúncia registrada"
          emptyDescription="Denúncias enviadas pelos usuários aparecerão aqui."
        />
      </TabsContent>

      <Dialog open={Boolean(reviewStory)} onOpenChange={(o) => !o && setReviewStory(null)}>
        <DialogContent className="max-w-2xl">
          {reviewStory && (
            <>
              <DialogHeader>
                <DialogTitle>{reviewStory.title || 'Moderação de História HAYYE'}</DialogTitle>
                <DialogDescription>
                  Autor: {reviewStory.author_name} · Categoria: {reviewStory.category || '—'} ·
                  Período: {reviewStory.period || '—'}
                </DialogDescription>
              </DialogHeader>

              <div className="space-y-4 text-xs">
                {/* Consentimentos */}
                <div className="rounded-lg border border-[#163A2B]/10 bg-[#FBF8F2] p-3 flex flex-wrap gap-6">
                  <span>
                    Consentimento App (<strong>consent_app</strong>):{' '}
                    <strong>{reviewStory.consent_app ? 'Concedido' : 'Não'}</strong>
                  </span>
                  <span>
                    Consentimento Publicidade (<strong>consent_ads</strong>):{' '}
                    <strong>{reviewStory.consent_ads ? 'Concedido' : 'Não'}</strong>
                  </span>
                  <span>
                    Modo exibição: <strong>{reviewStory.display_mode || 'nome'}</strong>
                  </span>
                </div>

                <div className="rounded-lg border border-[#163A2B]/10 p-4 text-sm text-[#163A2B] whitespace-pre-line leading-relaxed">
                  {reviewStory.body}
                </div>

                {/* Mídia assinada */}
                {(reviewStory.media_path || reviewStory.media_paths?.[0]) && (
                  <div className="rounded-lg border border-[#163A2B]/10 p-3 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold">Mídia anexada (bucket testimonials)</span>
                      {mediaSignedUrl && (
                        <a
                          href={mediaSignedUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-[#24533F] hover:underline"
                        >
                          Abrir mídia <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                      )}
                    </div>
                    {loadingMedia ? (
                      <div className="flex items-center gap-2 py-4 text-[#163A2B]/65">
                        <Loader2 className="w-4 h-4 animate-spin" /> Gerando URL assinada...
                      </div>
                    ) : mediaSignedUrl ? (
                      reviewStory.media_type === 'video' ? (
                        <video src={mediaSignedUrl} controls className="max-h-72 w-full rounded" />
                      ) : (
                        <img
                          src={mediaSignedUrl}
                          alt="Mídia da história"
                          referrerPolicy="no-referrer"
                          className="max-h-72 w-full object-contain rounded"
                        />
                      )
                    ) : (
                      <p className="text-[#163A2B]/60">Não foi possível gerar a URL da mídia.</p>
                    )}
                  </div>
                )}

                {/* Checklist de conformidade */}
                <div className="rounded-lg border border-[#C9A35A]/40 bg-[#F6EFE3] p-4 space-y-2.5">
                  <p className="font-semibold text-[#163A2B] flex items-center gap-1.5">
                    <ShieldCheck className="w-4 h-4 text-[#24533F]" />
                    Checklist obrigatório para aprovação
                  </p>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <Checkbox
                      checked={checkNoCure}
                      onCheckedChange={(v) => setCheckNoCure(Boolean(v))}
                    />
                    <span>Sem promessa de cura</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <Checkbox
                      checked={checkNoTherapy}
                      onCheckedChange={(v) => setCheckNoTherapy(Boolean(v))}
                    />
                    <span>Sem alegação terapêutica ou medicamentosa</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <Checkbox
                      checked={checkNoThirdParty}
                      onCheckedChange={(v) => setCheckNoThirdParty(Boolean(v))}
                    />
                    <span>Sem dados pessoais ou exposição de terceiros</span>
                  </label>
                </div>

                <div className="space-y-1">
                  <Label htmlFor="mod-note">Observação ao usuário (obrigatória para ajuste/reprovação)</Label>
                  <Textarea
                    id="mod-note"
                    rows={2}
                    value={modNote}
                    onChange={(e) => setModNote(e.target.value)}
                    placeholder="Motivo ou instrução de ajuste..."
                  />
                </div>
              </div>

              <DialogFooter className="gap-2">
                <Button
                  type="button"
                  variant="destructive"
                  disabled={submitting}
                  onClick={() => void handleModerate('reprovado')}
                >
                  <X className="w-4 h-4" />
                  Reprovar
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  disabled={submitting}
                  onClick={() => void handleModerate('ajuste')}
                >
                  Solicitar ajuste
                </Button>
                <Button
                  type="button"
                  variant="default"
                  disabled={submitting}
                  onClick={() => void handleModerate('aprovado')}
                >
                  {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
                  Aprovar
                </Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>
    </Tabs>
  );
};
