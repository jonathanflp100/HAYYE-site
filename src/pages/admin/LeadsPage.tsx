import React, { useCallback, useEffect, useMemo, useState } from 'react';
import type { ColumnDef } from '@tanstack/react-table';
import { Loader2, MessageCircle, RefreshCw, Save } from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '../../lib/supabase';
import { formatDateTimeBR } from '../../lib/format';
import { buildWhatsappHref } from '../../lib/adminHelpers';
import { Button } from '../../components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../components/ui/card';
import { Input } from '../../components/ui/input';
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

type LeadStatus = 'novo' | 'em_contato' | 'convertido' | 'descartado';

interface SiteLeadRow {
  id: string;
  name: string;
  email: string | null;
  phone: string | null;
  interest: string | null;
  message: string | null;
  ref_code: string | null;
  status: LeadStatus | string;
  created_at: string;
}

export const LeadsPage: React.FC = () => {
  const [leads, setLeads] = useState<SiteLeadRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('todos');

  // Textos do site (app_settings)
  const [heroTitle, setHeroTitle] = useState('');
  const [heroSubtitle, setHeroSubtitle] = useState('');
  const [siteAbout, setSiteAbout] = useState('');
  const [doctorBio, setDoctorBio] = useState('');
  const [appUrl, setAppUrl] = useState('');
  const [savingTexts, setSavingTexts] = useState(false);

  const loadData = useCallback(async () => {
    if (!supabase) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const [leadsRes, settingsRes] = await Promise.all([
        supabase.from('site_leads').select('*').order('created_at', { ascending: false }),
        supabase
          .from('app_settings')
          .select('key, value')
          .in('key', [
            'site_hero_title',
            'site_hero_subtitle',
            'site_about',
            'site_doctor_bio',
            'app_url',
          ]),
      ]);

      if (leadsRes.error) {
        toast.error(leadsRes.error.message);
      } else {
        setLeads(Array.isArray(leadsRes.data) ? (leadsRes.data as SiteLeadRow[]) : []);
      }

      if (Array.isArray(settingsRes.data)) {
        const map = new Map<string, unknown>();
        settingsRes.data.forEach((row) => {
          const r = row as { key: string; value: unknown };
          map.set(r.key, r.value);
        });
        setHeroTitle(String(map.get('site_hero_title') ?? ''));
        setHeroSubtitle(String(map.get('site_hero_subtitle') ?? ''));
        setSiteAbout(String(map.get('site_about') ?? ''));
        setDoctorBio(String(map.get('site_doctor_bio') ?? ''));
        setAppUrl(String(map.get('app_url') ?? ''));
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const filteredLeads = useMemo(() => {
    if (statusFilter === 'todos') return leads;
    return leads.filter((l) => l.status === statusFilter);
  }, [leads, statusFilter]);

  const handleStatusChange = async (id: string, nextStatus: LeadStatus) => {
    if (!supabase) return;
    const { error } = await supabase
      .from('site_leads')
      .update({ status: nextStatus })
      .eq('id', id);
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success('Status do lead atualizado!');
    setLeads((prev) => prev.map((l) => (l.id === id ? { ...l, status: nextStatus } : l)));
  };

  const handleSaveSiteTexts = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase) return;
    setSavingTexts(true);
    try {
      const rows = [
        { key: 'site_hero_title', value: heroTitle.trim() },
        { key: 'site_hero_subtitle', value: heroSubtitle.trim() },
        { key: 'site_about', value: siteAbout.trim() },
        { key: 'site_doctor_bio', value: doctorBio.trim() },
        { key: 'app_url', value: appUrl.trim() },
      ];
      const { error } = await supabase
        .from('app_settings')
        .upsert(rows, { onConflict: 'key' });
      if (error) {
        toast.error(error.message);
        return;
      }
      toast.success('Textos do site atualizados!');
    } finally {
      setSavingTexts(false);
    }
  };

  const leadColumns = useMemo<ColumnDef<SiteLeadRow, unknown>[]>(
    () => [
      {
        accessorKey: 'name',
        header: 'Lead',
        cell: ({ row }) => (
          <div>
            <p className="font-medium text-[#163A2B]">{row.original.name}</p>
            <p className="text-[11px] text-[#163A2B]/60">{row.original.email || '—'}</p>
          </div>
        ),
      },
      {
        accessorKey: 'phone',
        header: 'WhatsApp',
        cell: ({ row }) => {
          const href = buildWhatsappHref(row.original.phone);
          return href ? (
            <a
              href={href}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-2.5 h-8 rounded-md bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-medium hover:bg-emerald-100"
            >
              <MessageCircle className="w-3.5 h-3.5" />
              {row.original.phone}
            </a>
          ) : (
            '—'
          );
        },
      },
      { accessorKey: 'interest', header: 'Interesse' },
      {
        accessorKey: 'message',
        header: 'Mensagem',
        cell: ({ row }) => (
          <p className="max-w-xs truncate text-xs text-[#163A2B]/75">
            {row.original.message || '—'}
          </p>
        ),
      },
      {
        accessorKey: 'ref_code',
        header: 'Indicação',
        cell: ({ row }) => (
          <span className="font-mono text-xs">{row.original.ref_code || '—'}</span>
        ),
      },
      {
        accessorKey: 'status',
        header: 'Status',
        cell: ({ row }) => (
          <Select
            value={row.original.status}
            onValueChange={(v) => void handleStatusChange(row.original.id, v as LeadStatus)}
          >
            <SelectTrigger className="h-8 w-[140px] text-xs">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="novo">Novo</SelectItem>
              <SelectItem value="em_contato">Em contato</SelectItem>
              <SelectItem value="convertido">Convertido</SelectItem>
              <SelectItem value="descartado">Descartado</SelectItem>
            </SelectContent>
          </Select>
        ),
      },
      {
        accessorKey: 'created_at',
        header: 'Recebido em',
        cell: ({ row }) => (
          <span className="tabular-nums">{formatDateTimeBR(row.original.created_at)}</span>
        ),
      },
    ],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  return (
    <Tabs defaultValue="leads" className="space-y-4">
      <TabsList>
        <TabsTrigger value="leads">Leads do site ({leads.length})</TabsTrigger>
        <TabsTrigger value="textos">Textos do site (app_settings)</TabsTrigger>
      </TabsList>

      <TabsContent value="leads">
        <DataTable
          data={filteredLeads}
          columns={leadColumns}
          csvFilename="leads_site_hayye"
          loading={loading}
          toolbarExtra={
            <>
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className="w-[170px]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="todos">Todos os status</SelectItem>
                  <SelectItem value="novo">Novo</SelectItem>
                  <SelectItem value="em_contato">Em contato</SelectItem>
                  <SelectItem value="convertido">Convertido</SelectItem>
                  <SelectItem value="descartado">Descartado</SelectItem>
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

      <TabsContent value="textos">
        <Card className="max-w-3xl">
          <CardHeader>
            <CardTitle>Textos institucionais e URL do app</CardTitle>
            <CardDescription>
              Editados diretamente em app_settings para o site institucional da HAYYE.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSaveSiteTexts} className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="txt-hero-title">Título principal (site_hero_title)</Label>
                <Input
                  id="txt-hero-title"
                  value={heroTitle}
                  onChange={(e) => setHeroTitle(e.target.value)}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="txt-hero-sub">Subtítulo principal (site_hero_subtitle)</Label>
                <Textarea
                  id="txt-hero-sub"
                  rows={2}
                  value={heroSubtitle}
                  onChange={(e) => setHeroSubtitle(e.target.value)}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="txt-about">Sobre a HAYYE (site_about)</Label>
                <Textarea
                  id="txt-about"
                  rows={4}
                  value={siteAbout}
                  onChange={(e) => setSiteAbout(e.target.value)}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="txt-bio">Biografia Dra. Maryanne (site_doctor_bio)</Label>
                <Textarea
                  id="txt-bio"
                  rows={4}
                  value={doctorBio}
                  onChange={(e) => setDoctorBio(e.target.value)}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="txt-app-url">Endereço do app PWA (app_url)</Label>
                <Input
                  id="txt-app-url"
                  type="url"
                  value={appUrl}
                  onChange={(e) => setAppUrl(e.target.value)}
                  placeholder="https://app.hayye.com.br"
                />
              </div>

              <Button type="submit" disabled={savingTexts}>
                {savingTexts ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Save className="w-4 h-4" />
                )}
                Salvar textos do site
              </Button>
            </form>
          </CardContent>
        </Card>
      </TabsContent>
    </Tabs>
  );
};
