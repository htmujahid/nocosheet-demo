import { useLiveSuspenseQuery, eq } from "@tanstack/react-db";
import { notFound } from "@tanstack/react-router";

import {
  Card,
  CardFrame,
  CardFrameDescription,
  CardFrameHeader,
  CardFrameTitle,
  CardPanel,
} from "@/components/ui/card";
import { columnsCollection } from "@/data/workspace/columns";
import { tablesCollection } from "@/data/workspace/tables";

import { ColumnsList } from "./columns-list";
import { TableSummary } from "./table-summary";

export function TableDefinitionView({
  workspace,
  tableId,
}: {
  workspace: string;
  tableId: number;
}) {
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
    <div className="flex flex-col gap-6">
      <CardFrame>
        <CardFrameHeader>
          <CardFrameTitle>{table.name}</CardFrameTitle>
          <CardFrameDescription>
            How this table is set up. Only admins can edit it.
          </CardFrameDescription>
        </CardFrameHeader>
        <TableSummary table={table} columns={columns} />
      </CardFrame>

      <CardFrame>
        <CardFrameHeader>
          <CardFrameTitle>Columns</CardFrameTitle>
          <CardFrameDescription>
            {columns.length} {columns.length === 1 ? "column" : "columns"}
          </CardFrameDescription>
        </CardFrameHeader>
        <Card>
          <CardPanel>
            <ColumnsList
              columns={columns}
              titleColumnId={table.titleColumnId}
              empty="This table has no columns yet."
            />
          </CardPanel>
        </Card>
      </CardFrame>
    </div>
  );
}
