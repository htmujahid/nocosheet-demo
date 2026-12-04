import { useDbClient } from "@tanstack/react-db";
import { useMutation, useQueryClient } from "@tanstack/react-query";

import {
  AlertDialog,
  AlertDialogClose,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogPopup,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { columnsCollection, deleteColumnMutationOptions } from "@/data/workspace/columns";
import { workspaceKeys } from "@/data/workspace/keys";
import { tablesCollection } from "@/data/workspace/tables";
import { TRASH_RETENTION_DAYS } from "@/lib/records/retention";

export function DeleteColumnDialog({
  workspace,
  tableId,
  column,
  open,
  onOpenChange,
}: {
  workspace: string;
  tableId: number;
  column: { id: number; name: string } | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const queryClient = useQueryClient();
  const dbClient = useDbClient();

  const deleteColumn = useMutation({
    ...deleteColumnMutationOptions,
    onSuccess: async ({ id, table }) => {
      dbClient.collection(columnsCollection(tableId)).utils.writeDelete(id);
      dbClient.collection(tablesCollection).utils.writeUpsert(table);
      await queryClient.invalidateQueries({ queryKey: workspaceKeys.columnsTrash(tableId) });
      onOpenChange(false);
    },
  });

  return (
    <AlertDialog
      open={open}
      onOpenChange={(next) => {
        onOpenChange(next);
        if (!next) deleteColumn.reset();
      }}
    >
      <AlertDialogPopup>
        <AlertDialogHeader>
          <AlertDialogTitle>Delete {column?.name}?</AlertDialogTitle>
          <AlertDialogDescription>
            The column is removed from the table. If the table has records, its values are kept in
            Deleted columns and it can be restored for {TRASH_RETENTION_DAYS} days before it is
            deleted for good.
          </AlertDialogDescription>
        </AlertDialogHeader>
        {deleteColumn.error && (
          <div className="px-6 pb-2">
            <Alert variant="error">
              <AlertDescription>{deleteColumn.error.message}</AlertDescription>
            </Alert>
          </div>
        )}
        <AlertDialogFooter>
          <AlertDialogClose render={<Button variant="ghost" />}>Cancel</AlertDialogClose>
          <Button
            variant="destructive"
            loading={deleteColumn.isPending}
            onClick={() =>
              column && deleteColumn.mutate({ workspace, id: tableId, columnId: column.id })
            }
          >
            Delete column
          </Button>
        </AlertDialogFooter>
      </AlertDialogPopup>
    </AlertDialog>
  );
}
