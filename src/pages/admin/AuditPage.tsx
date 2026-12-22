import React, { useCallback, useEffect, useMemo, useState } from 'react';
import type { ColumnDef } from '@tanstack/react-table';
import { Eye, RefreshCw, Search } from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '../../lib/supabase';
import { formatDateTimeBR } from '../../lib/format';
import type { Profile } from '../../types';
import { Button } from '../../components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '../../components/ui/dialog';
import { Input } from '../../components/ui/input';
import { DataTable } from '../../components/admin/DataTable';

interface AuditLogRow {
  id: string;
  actor_id?: string | null;
  user_id?: string | null;
  action: string;
  entity?: string | null;
  table_name?: string | null;
  entity_id?: string | null;
  details?: unknown;
  metadata?: unknown;
  old_data?: unknown;
  new_data?: unknown;
  created_at: string;
  actor_name?: string;
}

export const AuditPage: React.FC = () => {
  const [logs, setLogs] = useState<AuditLogRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [selectedLog, setSelectedLog] = useState<AuditLogRow | null>(null);

  const loadLogs = useCallback(async () => {
    if (!supabase) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const [logRes, profRes] = await Promise.all([
        supabase
          .from('audit_logs')
          .select('*')
          .order('created_at', { ascending: false })
          .limit(500),
        supabase.from('profiles').select('id, full_name, email'),
      ]);

      if (logRes.error) {
        toast.error(logRes.error.message);
        return;
      }

      const profMap = new Map<string, string>();
      if (Array.isArray(profRes.data)) {
        profRes.data.forEach((p) => {
          const item = p as Pick<Profile, 'id' | 'full_name' | 'email'>;
          profMap.set(item.id, item.full_name || item.email);
        });
      }

      const list = (Array.isArray(logRes.data) ? logRes.data : []).map((row) => {
        const l = row as AuditLogRow;
        const actor = l.actor_id || l.user_id || '';
        return {
          ...l,
          actor_name: (actor && profMap.get(actor)) || actor || 'Sistema',
        };
      });
      setLogs(list);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadLogs();
  }, [loadLogs]);

  const filteredLogs = useMemo(() => {
    const q = search.trim().toLowerCase();
    return logs.filter((l) => {
      const day = l.created_at ? l.created_at.slice(0, 10) : '';
      if (fromDate && day && day < fromDate) return false;
      if (toDate && day && day > toDate) return false;
      if (q) {
        const hay = [l.action, l.entity, l.table_name, l.actor_name, l.entity_id]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [logs, search, fromDate, toDate]);

  const columns = useMemo<ColumnDef<AuditLogRow, unknown>[]>(
    () => [
      {
        accessorKey: 'created_at',
        header: 'Data / Hora',
        cell: ({ row }) => (
          <span className="tabular-nums">{formatDateTimeBR(row.original.created_at)}</span>
        ),
      },
      { accessorKey: 'actor_name', header: 'Responsável' },
      { accessorKey: 'action', header: 'Ação' },
      {
        id: 'entity',
        header: 'Entidade',
        cell: ({ row }) => row.original.entity || row.original.table_name || '—',
      },
      {
        accessorKey: 'entity_id',
        header: 'Registro ID',
        cell: ({ row }) => (
          <span className="font-mono text-[11px]">{row.original.entity_id || '—'}</span>
        ),
      },
      {
        id: 'actions',
        header: 'Detalhes',
        enableSorting: false,
        cell: ({ row }) => (
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setSelectedLog(row.original)}
          >
            <Eye className="w-3.5 h-3.5" />
            JSON
          </Button>
        ),
      },
    ],
    []
  );

  return (
    <div className="space-y-4">
      <DataTable
        data={filteredLogs}
        columns={columns}
        csvFilename="auditoria_hayye"
        loading={loading}
        toolbarExtra={
          <>
            <div className="relative w-full sm:w-64">
              <Search className="w-3.5 h-3.5 text-[#163A2B]/45 absolute left-3 top-1/2 -translate-y-1/2" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Filtrar ação, entidade ou usuário..."
                className="pl-8"
              />
            </div>
            <Input
              type="date"
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
              className="w-[145px]"
            />
            <Input
              type="date"
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
              className="w-[145px]"
            />
            <Button type="button" variant="outline" size="sm" onClick={() => void loadLogs()}>
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              Atualizar
            </Button>
          </>
        }
      />

      <Dialog open={Boolean(selectedLog)} onOpenChange={(o) => !o && setSelectedLog(null)}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Log de auditoria (somente leitura)</DialogTitle>
            <DialogDescription>
              {selectedLog?.action} · {formatDateTimeBR(selectedLog?.created_at)}
            </DialogDescription>
          </DialogHeader>
          <pre className="rounded-lg bg-[#F6EFE3] p-4 text-xs overflow-auto max-h-[60vh] font-mono text-[#163A2B]">
            {JSON.stringify(selectedLog, null, 2)}
          </pre>
        </DialogContent>
      </Dialog>
    </div>
  );
};
