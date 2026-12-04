import { useState } from "react";

import { useDbClient, useLiveSuspenseQuery } from "@tanstack/react-db";
import { useMutation } from "@tanstack/react-query";

import { Sheet, SheetPopup } from "@/components/ui/sheet";
import { toastManager } from "@/components/ui/toast";
import { columnsCollection, createColumnMutationOptions } from "@/data/workspace/columns";
import { recordsCollection } from "@/data/workspace/records";
import { tablesCollection } from "@/data/workspace/tables";

import { newColumnDraft } from "./column-draft";
import { ColumnForm } from "./column-sheet";

function NewColumnForm({
  workspace,
  tableId,
  onSaved,
}: {
  workspace: string;
  tableId: number;
  onSaved: () => void;
}) {
  const { data: columns } = useLiveSuspenseQuery((q) =>
    q.from({ column: columnsCollection(tableId) }),
  );
  const dbClient = useDbClient();
  const createColumn = useMutation({
    ...createColumnMutationOptions,
    onSuccess: ({ column, table }) => {
      dbClient.collection(columnsCollection(tableId)).utils.writeUpsert(column);
      void dbClient
        .collection(recordsCollection(tableId))
        .utils.pull({ full: true })
        .catch(() => undefined);
      dbClient.collection(tablesCollection).utils.writeUpsert(table);
    },
  });
  const [initial] = useState(newColumnDraft);

  return (
    <ColumnForm
      initial={initial}
      locked={false}
      taken={columns.map((column) => column.name.toLowerCase())}
      onSave={async (draft) => {
        await createColumn.mutateAsync({
          workspace,
          id: tableId,
          column: {
            ...draft,
            position: columns.reduce((max, column) => Math.max(max, column.position), -1) + 1,
          },
        });
        toastManager.add({ type: "success", title: "Column added" });
        onSaved();
      }}
    />
  );
}

export function NewColumnSheet({
  workspace,
  tableId,
  onClose,
}: {
  workspace: string;
  tableId: number;
  onClose: () => void;
}) {
  const [open, setOpen] = useState(true);

  return (
    <Sheet
      open={open}
      onOpenChange={setOpen}
      onOpenChangeComplete={(next) => {
        if (!next) onClose();
      }}
    >
      <SheetPopup variant="inset" className="max-w-xl">
        <NewColumnForm workspace={workspace} tableId={tableId} onSaved={() => setOpen(false)} />
      </SheetPopup>
    </Sheet>
  );
}
