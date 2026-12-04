import { useMemo } from "react";

import {
  type ColumnDef,
  functionalUpdate,
  type PaginationState,
  type SortingState,
  useTable,
} from "@tanstack/react-table";

import { dataTableFeatures } from "@/components/shared/data-table/features";
import { fromColumnFilters, toColumnFilters } from "@/lib/records/column-filters";
import { serializeFilters, targetsOfColumns } from "@/lib/records/filter-param";
import { SYSTEM_FILTER_COLUMNS } from "@/lib/records/filters";

import type { ViewerColumn } from "../columns";
import type { ViewerRow } from "../records-grid";
import type { RecordsPaging, RecordsQuery, SetRecordsQuery } from "./use-records-query";

export function useGridTable({
  columns,
  rows,
  query,
  setQuery,
  paging,
}: {
  columns: ViewerColumn[];
  rows: ViewerRow[];
  query: RecordsQuery;
  setQuery: SetRecordsQuery;
  paging: RecordsPaging;
}) {
  const columnDefs = useMemo<ColumnDef<typeof dataTableFeatures, ViewerRow>[]>(
    () =>
      columns.map((column) => ({
        id: column.key,
        accessorFn: (row) => row[column.key],
        header: column.name,
        enableSorting: column.sortable,
        enableColumnFilter: column.filterable,
        enableHiding: !column.title,
      })),
    [columns],
  );
  const initialVisibility = useMemo(
    () => Object.fromEntries(columns.map((column) => [column.key, !column.hiddenByDefault])),
    [columns],
  );

  const pagination = useMemo<PaginationState>(
    () => ({ pageIndex: query.page - 1, pageSize: query.pageSize }),
    [query.page, query.pageSize],
  );
  const targets = useMemo(
    () =>
      targetsOfColumns([
        ...columns
          .filter((column) => column.filterable)
          .map((column) => ({ columnName: column.key, name: column.name, format: column.format })),
        ...SYSTEM_FILTER_COLUMNS.map((column) => ({ ...column })),
      ]),
    [columns],
  );
  const filtersKey = JSON.stringify(query.filters);
  const columnFilters = useMemo(() => toColumnFilters(query.filters), [filtersKey]);

  const sorting = useMemo<SortingState>(
    () => (query.sortKey ? [{ id: query.sortKey, desc: query.order === "desc" }] : []),
    [query.sortKey, query.order],
  );

  return useTable(
    {
      features: dataTableFeatures,
      columns: columnDefs,
      data: rows,
      getRowId: (row) => String(row.id),
      manualPagination: true,
      manualSorting: true,
      manualFiltering: true,
      autoResetPageIndex: false,
      enableMultiSort: false,
      enableRowSelection: true,
      pageCount: query.page + (paging.canNext ? 1 : 0),
      initialState: { columnVisibility: initialVisibility },
      state: {
        pagination,
        sorting,
        columnFilters,
        globalFilter: query.q,
      },
      onPaginationChange: (updater) => {
        const next = functionalUpdate(updater, pagination);
        if (next.pageSize !== pagination.pageSize) {
          void setQuery({ pageSize: next.pageSize as RecordsQuery["pageSize"] });
          return;
        }
        if (next.pageIndex < pagination.pageIndex) paging.previous();
        else if (next.pageIndex > pagination.pageIndex) paging.next();
      },
      onSortingChange: (updater) => {
        const [next] = functionalUpdate(updater, sorting);
        const sortKey = next?.id ?? null;
        const order = next?.desc ? "desc" : "asc";
        if (sortKey === query.sortKey && (sortKey === null || order === query.order)) return;
        const sort = columns.find((column) => column.key === sortKey)?.name ?? null;
        void setQuery({ sort, order });
      },
      onColumnFiltersChange: (updater) => {
        const next = fromColumnFilters(functionalUpdate(updater, columnFilters), targets);
        if (JSON.stringify(next) === filtersKey) return;
        const names = new Map(columns.map((column) => [column.key, column.name]));
        void setQuery({
          filter: next.length ? serializeFilters(next, (key) => names.get(key) ?? key) : null,
        });
      },
      onGlobalFilterChange: (updater) => {
        const next = String(functionalUpdate(updater, query.q) ?? "");
        if (next === query.q) return;
        void setQuery({ q: next });
      },
    },
    (state) => ({
      columnVisibility: state.columnVisibility,
      columnOrder: state.columnOrder,
      rowSelection: state.rowSelection,
      pagination: state.pagination,
      columnFilters: state.columnFilters,
    }),
  );
}

export type GridTable = ReturnType<typeof useGridTable>;
