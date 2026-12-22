import React, { useCallback, useEffect, useMemo, useState } from 'react';
import type { ColumnDef } from '@tanstack/react-table';
import { CalendarPlus, Loader2, Pencil, Plus, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '../../lib/supabase';
import { formatDateTimeBR } from '../../lib/format';
import { toDateInputValue } from '../../lib/adminHelpers';
import type { CareAppointment, CareProfessional, CareSlot, Profile } from '../../types';
import { Button } from '../../components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/card';
import { Checkbox } from '../../components/ui/checkbox';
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../../components/ui/tabs';
import { Textarea } from '../../components/ui/textarea';
import { DataTable } from '../../components/admin/DataTable';
import { StatusText } from '../../components/admin/StatusText';

interface AdminAppointmentRow extends CareAppointment {
  patient_name?: string;
}

const WEEKDAYS = [
  { key: 1, label: 'Seg' },
  { key: 2, label: 'Ter' },
  { key: 3, label: 'Qua' },
  { key: 4, label: 'Qui' },
  { key: 5, label: 'Sex' },
  { key: 6, label: 'Sáb' },
  { key: 0, label: 'Dom' },
];

export const HayyeCareAdminPage: React.FC = () => {
  const [professionals, setProfessionals] = useState<CareProfessional[]>([]);
  const [slots, setSlots] = useState<CareSlot[]>([]);
  const [appointments, setAppointments] = useState<AdminAppointmentRow[]>([]);
  const [loading, setLoading] = useState(true);

  // Professional modal
  const [profOpen, setProfOpen] = useState(false);
  const [profId, setProfId] = useState<string | null>(null);
  const [profName, setProfName] = useState('');
  const [profSpec, setProfSpec] = useState('');
  const [profCred, setProfCred] = useState('');
  const [profBio, setProfBio] = useState('');
  const [profPhoto, setProfPhoto] = useState('');
  const [profRating, setProfRating] = useState('5.0');
  const [profOnline, setProfOnline] = useState(true);
  const [profPresencial, setProfPresencial] = useState(false);
  const [profActive, setProfActive] = useState(true);
  const [savingProf, setSavingProf] = useState(false);

  // Weekly slot generator state
  const [genProfId, setGenProfId] = useState('');
  const [genWeekStart, setGenWeekStart] = useState(() => toDateInputValue(new Date()));
  const [genDays, setGenDays] = useState<number[]>([1, 2, 3, 4, 5]);
  const [genStartHour, setGenStartHour] = useState('09:00');
  const [genEndHour, setGenEndHour] = useState('17:00');
  const [genDurationMin, setGenDurationMin] = useState('60');
  const [genMode, setGenMode] = useState('online');
  const [generatingSlots, setGeneratingSlots] = useState(false);

  const loadData = useCallback(async () => {
    if (!supabase) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const [pRes, sRes, aRes, userRes] = await Promise.all([
        supabase.from('care_professionals').select('*').order('name'),
        supabase.from('care_slots').select('*').order('starts_at', { ascending: true }),
        supabase.from('appointments').select('*').order('created_at', { ascending: false }),
        supabase.from('profiles').select('id, full_name'),
      ]);

      const profs = Array.isArray(pRes.data) ? (pRes.data as CareProfessional[]) : [];
      setProfessionals(profs);
      if (profs.length > 0 && !genProfId) {
        setGenProfId(profs[0].id);
      }

      const profMap = new Map<string, string>();
      profs.forEach((p) => profMap.set(p.id, p.name));

      const userMap = new Map<string, string>();
      if (Array.isArray(userRes.data)) {
        userRes.data.forEach((u) => {
          const item = u as Pick<Profile, 'id' | 'full_name'>;
          userMap.set(item.id, item.full_name);
        });
      }

      setSlots(Array.isArray(sRes.data) ? (sRes.data as CareSlot[]) : []);
      setAppointments(
        (Array.isArray(aRes.data) ? aRes.data : []).map((row) => {
          const a = row as AdminAppointmentRow;
          return {
            ...a,
            professional_name:
              a.professional_name ||
              (a.professional_id ? profMap.get(a.professional_id) : '') ||
              'Profissional',
            patient_name: (a.user_id && userMap.get(a.user_id)) || 'Paciente',
          };
        })
      );
    } finally {
      setLoading(false);
    }
  }, [genProfId]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const profMap = useMemo(() => {
    const m = new Map<string, string>();
    professionals.forEach((p) => m.set(p.id, p.name));
    return m;
  }, [professionals]);

  const handleSaveProf = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase) return;
    const modalities: string[] = [];
    if (profOnline) modalities.push('online');
    if (profPresencial) modalities.push('presencial');

    const payload = {
      name: profName.trim(),
      specialty: profSpec.trim() || null,
      credentials: profCred.trim() || null,
      bio: profBio.trim() || null,
      photo_url: profPhoto.trim() || null,
      rating: Number.parseFloat(profRating) || 5,
      modalities: modalities.length > 0 ? modalities : ['online'],
      active: profActive,
    };

    setSavingProf(true);
    try {
      const { error } = profId
        ? await supabase.from('care_professionals').update(payload).eq('id', profId)
        : await supabase.from('care_professionals').insert(payload);
      if (error) {
        toast.error(error.message);
        return;
      }
      toast.success('Profissional salvo!');
      setProfOpen(false);
      await loadData();
    } finally {
      setSavingProf(false);
    }
  };

  const handleGenerateWeeklySlots = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase || !genProfId) {
      toast.error('Selecione o profissional.');
      return;
    }

    const [y, m, d] = genWeekStart.split('-').map(Number);
    const [sh, sm] = genStartHour.split(':').map(Number);
    const [eh, em] = genEndHour.split(':').map(Number);
    const interval = Math.max(15, Number.parseInt(genDurationMin, 10) || 60);

    const startMin = sh * 60 + sm;
    const endMin = eh * 60 + em;
    if (endMin <= startMin) {
      toast.error('O horário final deve ser maior que o inicial.');
      return;
    }

    const toInsert: Array<{
      professional_id: string;
      starts_at: string;
      ends_at: string;
      is_booked: boolean;
      mode: string;
    }> = [];

    for (let offset = 0; offset < 7; offset += 1) {
      const dayDate = new Date(y, m - 1, d + offset);
      if (!genDays.includes(dayDate.getDay())) continue;

      for (let t = startMin; t + interval <= endMin; t += interval) {
        const sDate = new Date(y, m - 1, d + offset, Math.floor(t / 60), t % 60, 0);
        const eDate = new Date(sDate.getTime() + interval * 60_000);
        toInsert.push({
          professional_id: genProfId,
          starts_at: sDate.toISOString(),
          ends_at: eDate.toISOString(),
          is_booked: false,
          mode: genMode,
        });
      }
    }

    if (toInsert.length === 0) {
      toast.info('Nenhum horário gerado para os dias selecionados.');
      return;
    }

    setGeneratingSlots(true);
    try {
      const { error } = await supabase.from('care_slots').insert(toInsert);
      if (error) {
        toast.error(error.message);
        return;
      }
      toast.success(`${toInsert.length} horários gerados para a semana!`);
      await loadData();
    } finally {
      setGeneratingSlots(false);
    }
  };

  const handleDeleteSlot = async (id: string) => {
    if (!supabase) return;
    const { error } = await supabase.from('care_slots').delete().eq('id', id);
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success('Horário removido.');
    await loadData();
  };

  const handleChangeAppointmentStatus = async (id: string, status: string) => {
    if (!supabase) return;
    const { error } = await supabase.from('appointments').update({ status }).eq('id', id);
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success(`Consulta atualizada para "${status}".`);
    await loadData();
  };

  const profColumns = useMemo<ColumnDef<CareProfessional, unknown>[]>(
    () => [
      { accessorKey: 'name', header: 'Nome' },
      { accessorKey: 'specialty', header: 'Especialidade' },
      { accessorKey: 'credentials', header: 'Registro' },
      {
        accessorKey: 'active',
        header: 'Status',
        cell: ({ row }) => (
          <StatusText
            label={row.original.active !== false ? 'Ativo' : 'Inativo'}
            tone={row.original.active !== false ? 'success' : 'neutral'}
          />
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
            onClick={() => {
              const p = row.original;
              const modes = p.modalities || p.modes || ['online'];
              setProfId(p.id);
              setProfName(p.name);
              setProfSpec(p.specialty || '');
              setProfCred(p.credentials || '');
              setProfBio(p.bio || '');
              setProfPhoto(p.photo_url || '');
              setProfRating(String(p.rating ?? 5));
              setProfOnline(modes.includes('online'));
              setProfPresencial(modes.includes('presencial'));
              setProfActive(p.active !== false);
              setProfOpen(true);
            }}
          >
            <Pencil className="w-3.5 h-3.5" />
            Editar
          </Button>
        ),
      },
    ],
    []
  );

  const slotColumns = useMemo<ColumnDef<CareSlot, unknown>[]>(
    () => [
      {
        accessorKey: 'professional_id',
        header: 'Profissional',
        cell: ({ row }) => profMap.get(row.original.professional_id) || '—',
      },
      {
        accessorKey: 'starts_at',
        header: 'Início',
        cell: ({ row }) => (
          <span className="tabular-nums">{formatDateTimeBR(row.original.starts_at)}</span>
        ),
      },
      { accessorKey: 'mode', header: 'Modalidade' },
      {
        accessorKey: 'is_booked',
        header: 'Disponibilidade',
        cell: ({ row }) => (
          <StatusText
            label={row.original.is_booked ? 'Reservado' : 'Livre'}
            tone={row.original.is_booked ? 'warning' : 'success'}
          />
        ),
      },
      {
        id: 'actions',
        header: 'Ações',
        enableSorting: false,
        cell: ({ row }) =>
          !row.original.is_booked ? (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="text-red-700"
              onClick={() => void handleDeleteSlot(row.original.id)}
            >
              <Trash2 className="w-3.5 h-3.5" />
            </Button>
          ) : (
            <span className="text-xs text-[#163A2B]/50">Em uso</span>
          ),
      },
    ],
    [profMap]
  );

  const appointmentColumns = useMemo<ColumnDef<AdminAppointmentRow, unknown>[]>(
    () => [
      { accessorKey: 'patient_name', header: 'Paciente' },
      { accessorKey: 'professional_name', header: 'Profissional' },
      {
        accessorKey: 'starts_at',
        header: 'Data / Hora',
        cell: ({ row }) => (
          <span className="tabular-nums">
            {formatDateTimeBR(row.original.starts_at || row.original.scheduled_at || row.original.created_at)}
          </span>
        ),
      },
      { accessorKey: 'mode', header: 'Modalidade' },
      {
        accessorKey: 'status',
        header: 'Status',
        cell: ({ row }) => (
          <Select
            value={row.original.status}
            onValueChange={(v) => void handleChangeAppointmentStatus(row.original.id, v)}
          >
            <SelectTrigger className="h-8 w-[140px] text-xs">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="solicitada">Solicitada</SelectItem>
              <SelectItem value="confirmada">Confirmada</SelectItem>
              <SelectItem value="realizada">Realizada</SelectItem>
              <SelectItem value="cancelada">Cancelada</SelectItem>
            </SelectContent>
          </Select>
        ),
      },
    ],
    []
  );

  return (
    <Tabs defaultValue="consultas" className="space-y-4">
      <TabsList>
        <TabsTrigger value="consultas">Consultas ({appointments.length})</TabsTrigger>
        <TabsTrigger value="horarios">Horários semanais ({slots.length})</TabsTrigger>
        <TabsTrigger value="profissionais">Profissionais ({professionals.length})</TabsTrigger>
      </TabsList>

      <TabsContent value="consultas">
        <DataTable
          data={appointments}
          columns={appointmentColumns}
          csvFilename="consultas_hayye_care"
          loading={loading}
        />
      </TabsContent>

      <TabsContent value="horarios" className="space-y-4">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <CalendarPlus className="w-4 h-4 text-[#C9A35A]" />
              Gerador de horários por semana
            </CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleGenerateWeeklySlots} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-6 gap-3">
                <div className="space-y-1 sm:col-span-2">
                  <Label>Profissional</Label>
                  <Select value={genProfId} onValueChange={setGenProfId}>
                    <SelectTrigger>
                      <SelectValue placeholder="Selecione" />
                    </SelectTrigger>
                    <SelectContent>
                      {professionals.map((p) => (
                        <SelectItem key={p.id} value={p.id}>
                          {p.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1">
                  <Label>Início da semana</Label>
                  <Input
                    type="date"
                    value={genWeekStart}
                    onChange={(e) => setGenWeekStart(e.target.value)}
                  />
                </div>
                <div className="space-y-1">
                  <Label>Das</Label>
                  <Input
                    type="time"
                    value={genStartHour}
                    onChange={(e) => setGenStartHour(e.target.value)}
                  />
                </div>
                <div className="space-y-1">
                  <Label>Até</Label>
                  <Input
                    type="time"
                    value={genEndHour}
                    onChange={(e) => setGenEndHour(e.target.value)}
                  />
                </div>
                <div className="space-y-1">
                  <Label>Duração (min)</Label>
                  <Select value={genDurationMin} onValueChange={setGenDurationMin}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="30">30 min</SelectItem>
                      <SelectItem value="45">45 min</SelectItem>
                      <SelectItem value="60">60 min</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex flex-wrap items-center gap-3">
                  {WEEKDAYS.map((wd) => (
                    <label key={wd.key} className="flex items-center gap-1.5 text-xs cursor-pointer">
                      <Checkbox
                        checked={genDays.includes(wd.key)}
                        onCheckedChange={(chk) =>
                          setGenDays((prev) =>
                            chk
                              ? [...prev, wd.key]
                              : prev.filter((k) => k !== wd.key)
                          )
                        }
                      />
                      {wd.label}
                    </label>
                  ))}
                  <Select value={genMode} onValueChange={setGenMode}>
                    <SelectTrigger className="w-[130px] h-8 text-xs">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="online">Online</SelectItem>
                      <SelectItem value="presencial">Presencial</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <Button type="submit" variant="gold" disabled={generatingSlots}>
                  {generatingSlots && <Loader2 className="w-4 h-4 animate-spin" />}
                  Gerar horários da semana
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>

        <DataTable
          data={slots}
          columns={slotColumns}
          csvFilename="horarios_hayye_care"
          loading={loading}
        />
      </TabsContent>

      <TabsContent value="profissionais">
        <DataTable
          data={professionals}
          columns={profColumns}
          csvFilename="profissionais_hayye_care"
          loading={loading}
          toolbarExtra={
            <Button
              type="button"
              variant="gold"
              size="sm"
              onClick={() => {
                setProfId(null);
                setProfName('');
                setProfSpec('');
                setProfCred('');
                setProfBio('');
                setProfPhoto('');
                setProfRating('5.0');
                setProfOnline(true);
                setProfPresencial(false);
                setProfActive(true);
                setProfOpen(true);
              }}
            >
              <Plus className="w-3.5 h-3.5" />
              Novo profissional
            </Button>
          }
        />
      </TabsContent>

      <Dialog open={profOpen} onOpenChange={setProfOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>{profId ? 'Editar profissional' : 'Novo profissional HAYYE Care'}</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSaveProf} className="space-y-3">
            <div className="space-y-1">
              <Label>Nome *</Label>
              <Input required value={profName} onChange={(e) => setProfName(e.target.value)} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label>Especialidade</Label>
                <Input value={profSpec} onChange={(e) => setProfSpec(e.target.value)} />
              </div>
              <div className="space-y-1">
                <Label>Registro / Conselho</Label>
                <Input value={profCred} onChange={(e) => setProfCred(e.target.value)} />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label>URL da foto</Label>
                <Input value={profPhoto} onChange={(e) => setProfPhoto(e.target.value)} />
              </div>
              <div className="space-y-1">
                <Label>Nota (rating)</Label>
                <Input type="number" step="0.1" max="5" value={profRating} onChange={(e) => setProfRating(e.target.value)} />
              </div>
            </div>
            <div className="space-y-1">
              <Label>Biografia</Label>
              <Textarea rows={3} value={profBio} onChange={(e) => setProfBio(e.target.value)} />
            </div>
            <div className="flex flex-wrap gap-5 pt-1 text-xs">
              <label className="flex items-center gap-2">
                <Checkbox checked={profOnline} onCheckedChange={(v) => setProfOnline(Boolean(v))} />
                Online
              </label>
              <label className="flex items-center gap-2">
                <Checkbox checked={profPresencial} onCheckedChange={(v) => setProfPresencial(Boolean(v))} />
                Presencial
              </label>
              <label className="flex items-center gap-2">
                <Switch checked={profActive} onCheckedChange={setProfActive} />
                Ativo
              </label>
            </div>
            <DialogFooter>
              <Button type="submit" disabled={savingProf}>
                {savingProf && <Loader2 className="w-4 h-4 animate-spin" />} Salvar
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </Tabs>
  );
};
