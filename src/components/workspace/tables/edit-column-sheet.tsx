import { useState } from "react";

import { useDbClient, useLiveSuspenseQuery } from "@tanstack/react-db";
import { useMutation } from "@tanstack/react-query";

import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetClose,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetPopup,
  SheetTitle,
} from "@/components/ui/sheet";
import { toastManager } from "@/components/ui/toast";
import { columnsCollection, updateColumnMutationOptions } from "@/data/workspace/columns";
import { tablesCollection } from "@/data/workspace/tables";

import { columnPatch, columnToDraft } from "./column-draft";
import { ColumnForm } from "./column-sheet";

function EditColumnForm({
  workspace,
  tableId,
  columnId,
  onSaved,
}: {
  workspace: string;
  tableId: number;
  columnId: number;
  onSaved: () => void;
}) {
  const { data: columns } = useLiveSuspenseQuery((q) =>
    q.from({ column: columnsCollection(tableId) }),
  );
  const dbClient = useDbClient();
  const updateColumn = useMutation({
    ...updateColumnMutationOptions,
    onSuccess: ({ column, table }) => {
      if (column) dbClient.collection(columnsCollection(tableId)).utils.writeUpsert(column);
      dbClient.collection(tablesCollection).utils.writeUpsert(table);
    },
  });
  const [initial] = useState(() => {
    const column = columns.find((item) => item.id === columnId);
    return column ? columnToDraft(column) : null;
  });

  if (!initial)
    return (
      <>
        <SheetHeader>
          <SheetTitle>Column not found</SheetTitle>
          <SheetDescription>This column was deleted or never existed.</SheetDescription>
        </SheetHeader>
        <SheetFooter>
          <SheetClose render={<Button type="button" variant="ghost" />}>Close</SheetClose>
        </SheetFooter>
      </>
    );

  const taken = columns
    .filter((column) => column.id !== columnId)
    .map((column) => column.name.toLowerCase());

  return (
    <ColumnForm
      initial={initial}
      locked
      taken={taken}
      onSave={async (draft) => {
        await updateColumn.mutateAsync({
          workspace,
          id: tableId,
          columnId,
          patch: columnPatch(draft),
        });
        toastManager.add({ type: "success", title: "Column saved" });
        onSaved();
      }}
    />
  );
}

export function EditColumnSheet({
  workspace,
  tableId,
  columnId,
  onClose,
}: {
  workspace: string;
  tableId: number;
  columnId: number;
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
        <EditColumnForm
          workspace={workspace}
          tableId={tableId}
          columnId={columnId}
          onSaved={() => setOpen(false)}
        />
      </SheetPopup>
    </Sheet>
  );
}
