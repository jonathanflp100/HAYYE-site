import React, { useCallback, useEffect, useMemo, useState } from 'react';
import type { ColumnDef } from '@tanstack/react-table';
import { Check, ExternalLink, FileText, Loader2, RefreshCw, X } from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '../../lib/supabase';
import { formatDateBR } from '../../lib/format';
import { createSignedStorageUrl } from '../../lib/adminHelpers';
import type { Profile } from '../../types';
import { Button } from '../../components/ui/button';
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
import { Textarea } from '../../components/ui/textarea';
import { DataTable } from '../../components/admin/DataTable';
import { StatusText } from '../../components/admin/StatusText';

interface ProfessionalApplicationRow {
  id: string;
  user_id: string;
  profession?: string | null;
  council?: string | null;
  registration?: string | null;
  document_path?: string | null;
  status: string;
  reason?: string | null;
  review_note?: string | null;
  created_at: string;
  applicant_name?: string;
  applicant_email?: string;
}

export const ProfessionalsPage: React.FC = () => {
  const [applications, setApplications] = useState<ProfessionalApplicationRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<string>('pendente');

  const [reviewItem, setReviewItem] = useState<ProfessionalApplicationRow | null>(null);
  const [docSignedUrl, setDocSignedUrl] = useState<string | null>(null);
  const [loadingDoc, setLoadingDoc] = useState(false);
  const [reasonText, setReasonText] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const loadApplications = useCallback(async () => {
    if (!supabase) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const [appsRes, profsRes] = await Promise.all([
        supabase
          .from('professional_applications')
          .select('*')
          .order('created_at', { ascending: false }),
        supabase.from('profiles').select('id, full_name, email'),
      ]);

      if (appsRes.error) {
        toast.error(appsRes.error.message || 'Erro ao carregar solicitações profissionais.');
        return;
      }

      const profileMap = new Map<string, Pick<Profile, 'id' | 'full_name' | 'email'>>();
      if (Array.isArray(profsRes.data)) {
        profsRes.data.forEach((p) => {
          const item = p as Pick<Profile, 'id' | 'full_name' | 'email'>;
          profileMap.set(item.id, item);
        });
      }

      const rows = (Array.isArray(appsRes.data) ? appsRes.data : []).map((row) => {
        const app = row as ProfessionalApplicationRow;
        const prof = profileMap.get(app.user_id);
        return {
          ...app,
          applicant_name: prof?.full_name || 'Usuário',
          applicant_email: prof?.email || '',
        };
      });

      setApplications(rows);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadApplications();
  }, [loadApplications]);

  const filteredApps = useMemo(() => {
    if (statusFilter === 'todos') return applications;
    return applications.filter((a) => a.status === statusFilter);
  }, [applications, statusFilter]);

  const handleOpenReview = async (item: ProfessionalApplicationRow) => {
    setReviewItem(item);
    setReasonText(item.reason || item.review_note || '');
    setDocSignedUrl(null);
    if (!item.document_path) return;
    setLoadingDoc(true);
    try {
      const url = await createSignedStorageUrl('professional-docs', item.document_path, 300);
      setDocSignedUrl(url);
    } finally {
      setLoadingDoc(false);
    }
  };

  const handleReviewDecision = async (approve: boolean) => {
    if (!supabase || !reviewItem) return;
    const trimmedReason = reasonText.trim();
    if (!approve && !trimmedReason) {
      toast.error('Informe o motivo da recusa antes de prosseguir.');
      return;
    }

    setSubmitting(true);
    try {
      const { error } = await supabase.rpc('admin_review_professional', {
        p_user_id: reviewItem.user_id,
        p_approve: approve,
        p_reason: trimmedReason || null,
      });

      if (error) {
        toast.error(error.message || 'Não foi possível concluir a análise.');
        return;
      }

      toast.success(
        approve ? 'Profissional aprovado com sucesso!' : 'Solicitação recusada.'
      );
      setReviewItem(null);
      await loadApplications();
    } finally {
      setSubmitting(false);
    }
  };

  const columns = useMemo<ColumnDef<ProfessionalApplicationRow, unknown>[]>(
    () => [
      {
        accessorKey: 'applicant_name',
        header: 'Solicitante',
        cell: ({ row }) => (
          <div>
            <p className="font-medium text-[#163A2B]">{row.original.applicant_name}</p>
            <p className="text-[11px] text-[#163A2B]/60">{row.original.applicant_email}</p>
          </div>
        ),
      },
      {
        accessorKey: 'profession',
        header: 'Profissão',
        cell: ({ row }) => row.original.profession || '—',
      },
      {
        accessorKey: 'council',
        header: 'Conselho / Registro',
        cell: ({ row }) => (
          <span className="font-mono text-xs">
            {[row.original.council, row.original.registration].filter(Boolean).join(' ') || '—'}
          </span>
        ),
      },
      {
        accessorKey: 'status',
        header: 'Status',
        cell: ({ row }) => {
          const st = row.original.status;
          const tone =
            st === 'aprovado' ? 'success' : st === 'pendente' ? 'warning' : 'danger';
          return <StatusText label={st} tone={tone} />;
        },
      },
      {
        accessorKey: 'created_at',
        header: 'Enviado em',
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
            <FileText className="w-3.5 h-3.5" />
            Analisar
          </Button>
        ),
      },
    ],
    []
  );

  return (
    <div className="space-y-4">
      <DataTable
        data={filteredApps}
        columns={columns}
        csvFilename="aprovacao_profissionais"
        loading={loading}
        emptyTitle="Nenhuma solicitação nesta fila"
        emptyDescription="Não há cadastros profissionais correspondentes ao filtro selecionado."
        toolbarExtra={
          <>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-[180px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="pendente">Pendentes</SelectItem>
                <SelectItem value="aprovado">Aprovados</SelectItem>
                <SelectItem value="recusado">Recusados</SelectItem>
                <SelectItem value="todos">Todos</SelectItem>
              </SelectContent>
            </Select>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => void loadApplications()}
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              Atualizar
            </Button>
          </>
        }
      />

      <Dialog open={Boolean(reviewItem)} onOpenChange={(o) => !o && setReviewItem(null)}>
        <DialogContent className="max-w-2xl">
          {reviewItem && (
            <>
              <DialogHeader>
                <DialogTitle>Análise profissional · {reviewItem.applicant_name}</DialogTitle>
                <DialogDescription>
                  {reviewItem.applicant_email} · {reviewItem.profession} ({reviewItem.council}{' '}
                  {reviewItem.registration})
                </DialogDescription>
              </DialogHeader>

              <div className="space-y-4">
                <div className="rounded-lg border border-[#163A2B]/10 bg-[#FBF8F2] p-4 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-[#163A2B]">
                      Documento comprobatório (professional-docs)
                    </span>
                    {docSignedUrl && (
                      <a
                        href={docSignedUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-xs font-medium text-[#24533F] hover:underline"
                      >
                        Abrir em nova aba
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    )}
                  </div>

                  {loadingDoc ? (
                    <div className="flex items-center gap-2 text-xs text-[#163A2B]/65 py-6">
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Gerando URL assinada...
                    </div>
                  ) : docSignedUrl ? (
                    /\.pdf(\?|$)/i.test(reviewItem.document_path || '') ? (
                      <iframe
                        src={docSignedUrl}
                        title="Documento profissional"
                        className="w-full h-72 rounded-md border border-[#163A2B]/10 bg-white"
                      />
                    ) : (
                      <img
                        src={docSignedUrl}
                        alt="Documento profissional"
                        referrerPolicy="no-referrer"
                        className="max-h-80 w-full object-contain rounded-md border border-[#163A2B]/10 bg-white"
                      />
                    )
                  ) : (
                    <p className="text-xs text-[#163A2B]/60">
                      Nenhum documento anexado ou URL indisponível.
                    </p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="prof-reason">
                    Observação / Motivo (obrigatório em caso de recusa)
                  </Label>
                  <Textarea
                    id="prof-reason"
                    rows={3}
                    value={reasonText}
                    onChange={(e) => setReasonText(e.target.value)}
                    placeholder="Ex.: Registro conferido no conselho regional ou documento ilegível..."
                  />
                </div>
              </div>

              <DialogFooter className="gap-2">
                <Button
                  type="button"
                  variant="destructive"
                  disabled={submitting}
                  onClick={() => void handleReviewDecision(false)}
                >
                  {submitting ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <X className="w-4 h-4" />
                  )}
                  Recusar
                </Button>
                <Button
                  type="button"
                  variant="default"
                  disabled={submitting}
                  onClick={() => void handleReviewDecision(true)}
                >
                  {submitting ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Check className="w-4 h-4" />
                  )}
                  Aprovar profissional
                </Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};
