import { useOptimistic, useState, useTransition } from "react";

import { eq, useDbClient, useLiveSuspenseQuery } from "@tanstack/react-db";
import { useMutation } from "@tanstack/react-query";
import { notFound } from "@tanstack/react-router";

import { PlusIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import { toastManager } from "@/components/ui/toast";
import {
  createColumnMutationOptions,
  reorderColumnsMutationOptions,
  updateColumnMutationOptions,
  type ColumnRow,
  columnsCollection,
} from "@/data/workspace/columns";
import { recordsCollection } from "@/data/workspace/records";
import { tablesCollection } from "@/data/workspace/tables";

import { columnPatch, columnToDraft, type ColumnDraft } from "./column-draft";
import { ColumnSheet } from "./column-sheet";
import { ColumnsList } from "./columns-list";
import { DeleteColumnDialog } from "./delete-column-dialog";

type EditorColumn = ColumnRow;

export function ColumnsEditor({
  workspace,
  tableId,
  actions,
}: {
  workspace: string;
  tableId: number;
  actions?: React.ReactNode;
}) {
  const dbClient = useDbClient();
  const { data: table } = useLiveSuspenseQuery((q) =>
    q
      .from({ table: tablesCollection })
      .where(({ table }) => eq(table.id, tableId))
      .findOne(),
  );
  if (!table) throw notFound();
  const { data: tableColumns } = useLiveSuspenseQuery((q) =>
    q.from({ column: columnsCollection(tableId) }).orderBy(({ column }) => column.position),
  );
  const [columns, setColumns] = useOptimistic<EditorColumn[], EditorColumn[]>(
    tableColumns,
    (_current, next) => next,
  );
  const [, startTransition] = useTransition();

  const [sheet, setSheet] = useState<{ open: boolean; column: EditorColumn | null; key: number }>({
    open: false,
    column: null,
    key: 0,
  });
  const [removing, setRemoving] = useState<EditorColumn | null>(null);

  const columnRows = dbClient.collection(columnsCollection(tableId));
  const tableRows = dbClient.collection(tablesCollection);

  const createColumn = useMutation({
    ...createColumnMutationOptions,
    onSuccess: ({ column, table }) => {
      columnRows.utils.writeUpsert(column);
      tableRows.utils.writeUpsert(table);
      void dbClient
        .collection(recordsCollection(tableId))
        .utils.pull({ full: true })
        .catch(() => undefined);
    },
  });
  const updateColumn = useMutation({
    ...updateColumnMutationOptions,
    onSuccess: ({ column, table }) => {
      if (column) columnRows.utils.writeUpsert(column);
      tableRows.utils.writeUpsert(table);
    },
  });
  const reorderColumns = useMutation({
    ...reorderColumnsMutationOptions,
    onError: (error) =>
      toastManager.add({
        type: "error",
        title: "Couldn't reorder the columns",
        description: error.message,
      }),
    onSuccess: ({ columns, table }) => {
      columnRows.utils.writeBatch(() => {
        for (const column of columns) columnRows.utils.writeUpsert(column);
      });
      tableRows.utils.writeUpsert(table);
    },
  });

  const reorder = (next: EditorColumn[]) =>
    startTransition(async () => {
      setColumns(next);
      await reorderColumns
        .mutateAsync({ workspace, id: tableId, ids: next.map((column) => column.id) })
        .catch(() => undefined);
    });

  const openSheet = (column: EditorColumn | null) =>
    setSheet((current) => ({ open: true, column, key: current.key + 1 }));

  const nextPosition = columns.reduce((max, column) => Math.max(max, column.position), -1) + 1;

  const save = async (draft: ColumnDraft) => {
    if (sheet.column) {
      await updateColumn.mutateAsync({
        workspace,
        id: tableId,
        columnId: sheet.column.id,
        patch: columnPatch(draft),
      });
    } else {
      await createColumn.mutateAsync({
        workspace,
        id: tableId,
        column: { ...draft, position: nextPosition },
      });
    }
  };

  const others = columns.filter((column) => column.id !== sheet.column?.id);
  const taken = others.map((column) => column.name.toLowerCase());

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-4">
        <p className="text-muted-foreground text-sm">
          {columns.length} {columns.length === 1 ? "column" : "columns"}
        </p>
        <div className="flex items-center gap-2">
          {actions}
          <Button size="sm" onClick={() => openSheet(null)}>
            <PlusIcon />
            Add column
          </Button>
        </div>
      </div>

      <ColumnsList
        columns={columns}
        titleColumnId={table.titleColumnId}
        empty="No columns yet. Add the columns that hold your data."
        onEdit={openSheet}
        onDelete={setRemoving}
        onReorder={reorder}
      />

      <ColumnSheet
        formKey={sheet.key}
        open={sheet.open}
        onOpenChange={(open) => setSheet((current) => ({ ...current, open }))}
        initial={sheet.column ? columnToDraft(sheet.column) : null}
        taken={taken}
        onSave={save}
      />

      <DeleteColumnDialog
        workspace={workspace}
        tableId={tableId}
        column={removing}
        open={removing !== null}
        onOpenChange={(open) => !open && setRemoving(null)}
      />
    </div>
  );
}
