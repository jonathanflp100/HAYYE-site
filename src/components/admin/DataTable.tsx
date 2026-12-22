import React, { useMemo, useState } from 'react';
import {
  flexRender,
  getCoreRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  useReactTable,
  type ColumnDef,
  type SortingState,
} from '@tanstack/react-table';
import {
  ArrowDownUp,
  ChevronLeft,
  ChevronRight,
  Download,
  Inbox,
} from 'lucide-react';
import { exportRowsToCsv, type CsvColumnDef } from '../../lib/adminCsv';
import { Button } from '../ui/button';
import { Skeleton } from '../ui/skeleton';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../ui/select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '../ui/table';

interface DataTableProps<TData> {
  data: TData[];
  columns: ColumnDef<TData, unknown>[];
  csvFilename: string;
  csvColumns?: CsvColumnDef<TData>[];
  loading?: boolean;
  emptyTitle?: string;
  emptyDescription?: string;
  initialPageSize?: number;
  toolbarExtra?: React.ReactNode;
  onRowClick?: (row: TData) => void;
}

export function DataTable<TData>({
  data,
  columns,
  csvFilename,
  csvColumns,
  loading = false,
  emptyTitle = 'Nenhum registro encontrado',
  emptyDescription = 'Ajuste os filtros ou aguarde novos lançamentos.',
  initialPageSize = 10,
  toolbarExtra,
  onRowClick,
}: DataTableProps<TData>) {
  const [sorting, setSorting] = useState<SortingState>([]);

  const table = useReactTable({
    data,
    columns,
    state: { sorting },
    onSortingChange: setSorting,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    initialState: {
      pagination: { pageIndex: 0, pageSize: initialPageSize },
    },
  });

  const derivedCsvCols = useMemo<CsvColumnDef<TData>[]>(() => {
    if (csvColumns && csvColumns.length > 0) return csvColumns;
    return columns
      .filter((c) => 'accessorKey' in c && typeof c.accessorKey === 'string')
      .map((c) => {
        const key = (c as { accessorKey: string }).accessorKey;
        const headerText = typeof c.header === 'string' ? c.header : key;
        return {
          header: headerText,
          accessor: (row: TData) => (row as Record<string, unknown>)[key],
        };
      });
  }, [csvColumns, columns]);

  const handleExportCsv = () => {
    exportRowsToCsv(csvFilename, derivedCsvCols, data);
  };

  const pageIndex = table.getState().pagination.pageIndex;
  const pageSize = table.getState().pagination.pageSize;
  const pageCount = Math.max(1, table.getPageCount());

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2 flex-1 min-w-0">
          {toolbarExtra}
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <span className="text-xs text-[#163A2B]/65 tabular-nums">
            {data.length} {data.length === 1 ? 'registro' : 'registros'}
          </span>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleExportCsv}
            disabled={loading || data.length === 0 || derivedCsvCols.length === 0}
          >
            <Download className="w-3.5 h-3.5" />
            Exportar CSV
          </Button>
        </div>
      </div>

      <div className="rounded-xl border border-[#163A2B]/10 bg-white overflow-hidden">
        {loading ? (
          <div className="p-4 space-y-2.5">
            {Array.from({ length: 6 }).map((_, idx) => (
              <Skeleton key={idx} className="h-10 w-full" />
            ))}
          </div>
        ) : data.length === 0 ? (
          <div className="py-12 px-6 text-center space-y-2">
            <Inbox className="w-8 h-8 text-[#163A2B]/30 mx-auto" strokeWidth={1.5} />
            <p className="text-sm font-semibold text-[#163A2B]">{emptyTitle}</p>
            <p className="text-xs text-[#163A2B]/60 max-w-md mx-auto">{emptyDescription}</p>
          </div>
        ) : (
          <Table>
            <TableHeader>
              {table.getHeaderGroups().map((headerGroup) => (
                <TableRow key={headerGroup.id} className="hover:bg-transparent">
                  {headerGroup.headers.map((header) => {
                    const canSort = header.column.getCanSort();
                    return (
                      <TableHead key={header.id}>
                        {header.isPlaceholder ? null : canSort ? (
                          <button
                            type="button"
                            onClick={header.column.getToggleSortingHandler()}
                            className="inline-flex items-center gap-1 hover:text-[#163A2B] transition-colors cursor-pointer"
                          >
                            {flexRender(
                              header.column.columnDef.header,
                              header.getContext()
                            )}
                            <ArrowDownUp className="w-3 h-3 opacity-45" />
                          </button>
                        ) : (
                          flexRender(
                            header.column.columnDef.header,
                            header.getContext()
                          )
                        )}
                      </TableHead>
                    );
                  })}
                </TableRow>
              ))}
            </TableHeader>
            <TableBody>
              {table.getRowModel().rows.map((row) => (
                <TableRow
                  key={row.id}
                  onClick={onRowClick ? () => onRowClick(row.original) : undefined}
                  className={onRowClick ? 'cursor-pointer' : undefined}
                >
                  {row.getVisibleCells().map((cell) => (
                    <TableCell key={cell.id}>
                      {flexRender(cell.column.columnDef.cell, cell.getContext())}
                    </TableCell>
                  ))}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </div>

      {!loading && data.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <div className="flex items-center gap-2 text-xs text-[#163A2B]/70">
            <span>Por página</span>
            <Select
              value={String(pageSize)}
              onValueChange={(val) => table.setPageSize(Number(val))}
            >
              <SelectTrigger className="h-8 w-[76px] text-xs">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="10">10</SelectItem>
                <SelectItem value="25">25</SelectItem>
                <SelectItem value="50">50</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs text-[#163A2B]/70 tabular-nums">
              Página {pageIndex + 1} de {pageCount}
            </span>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => table.previousPage()}
              disabled={!table.getCanPreviousPage()}
            >
              <ChevronLeft className="w-3.5 h-3.5" />
              Anterior
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => table.nextPage()}
              disabled={!table.getCanNextPage()}
            >
              Próxima
              <ChevronRight className="w-3.5 h-3.5" />
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
