import { useState } from "react";

import { eq, useLiveSuspenseQuery } from "@tanstack/react-db";
import { notFound } from "@tanstack/react-router";

import { Button } from "@/components/ui/button";
import { Form } from "@/components/ui/form";
import {
  Sheet,
  SheetClose,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetPanel,
  SheetPopup,
  SheetTitle,
} from "@/components/ui/sheet";
import { columnsCollection } from "@/data/workspace/columns";
import { tablesCollection } from "@/data/workspace/tables";

import { TableFormFields, useTableForm } from "./table-form";
import { TableSummary } from "./table-summary";

function TableSheetForm({
  workspace,
  tableId,
  onSaved,
}: {
  workspace: string;
  tableId: number;
  onSaved: () => void;
}) {
  const tableForm = useTableForm({ workspace, tableId, onSaved });
  const { table, form, mutation } = tableForm;

  return (
    <Form
      className="flex min-h-0 flex-1 flex-col"
      onSubmit={(event) => {
        event.preventDefault();
        event.stopPropagation();
        void form.handleSubmit();
      }}
    >
      <SheetHeader>
        <SheetTitle>{table.name}</SheetTitle>
        <SheetDescription>Edit how the table is named, listed and audited.</SheetDescription>
      </SheetHeader>
      <SheetPanel className="flex flex-col gap-4">
        <TableFormFields tableForm={tableForm} />
      </SheetPanel>
      <SheetFooter>
        <SheetClose render={<Button type="button" variant="ghost" />}>Cancel</SheetClose>
        <Button type="submit" loading={mutation.isPending}>
          Save changes
        </Button>
      </SheetFooter>
    </Form>
  );
}

function TableSheetView({ tableId }: { tableId: number }) {
  const { data: table } = useLiveSuspenseQuery((q) =>
    q
      .from({ table: tablesCollection })
      .where(({ table }) => eq(table.id, tableId))
      .findOne(),
  );
  if (!table) throw notFound();
  const { data: columns } = useLiveSuspenseQuery((q) =>
    q.from({ column: columnsCollection(tableId) }).orderBy(({ column }) => column.position),
  );

  return (
    <>
      <SheetHeader>
        <SheetTitle>{table.name}</SheetTitle>
        <SheetDescription>How this table is set up. Only admins can edit it.</SheetDescription>
      </SheetHeader>
      <SheetPanel>
        <TableSummary table={table} columns={columns} />
      </SheetPanel>
      <SheetFooter>
        <SheetClose render={<Button type="button" variant="ghost" />}>Close</SheetClose>
      </SheetFooter>
    </>
  );
}

export function TableSheet({
  workspace,
  tableId,
  editable,
  onClose,
}: {
  workspace: string;
  tableId: number;
  editable: boolean;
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
        {editable ? (
          <TableSheetForm workspace={workspace} tableId={tableId} onSaved={() => setOpen(false)} />
        ) : (
          <TableSheetView tableId={tableId} />
        )}
      </SheetPopup>
    </Sheet>
  );
}
