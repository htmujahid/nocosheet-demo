import { SettingsRow } from "@/components/shared/settings-row";
import { Card } from "@/components/ui/card";
import { type ColumnRow } from "@/data/workspace/columns";
import { type TableRow } from "@/data/workspace/tables";

import { NamedIcon } from "./named-icon";

export function TableSummary({ table, columns }: { table: TableRow; columns: ColumnRow[] }) {
  const titleColumn = columns.find((column) => column.id === table.titleColumnId);

  return (
    <Card>
      <SettingsRow title="Name" description="How the table is labelled in the app.">
        <span className="flex items-center gap-2 text-sm">
          <NamedIcon name={table.icon} className="size-4 text-muted-foreground" />
          {table.name}
        </span>
      </SettingsRow>
      <SettingsRow title="Group" description="Where the table is listed in the sidebar.">
        <span className="text-sm">{table.groupName ?? "No group"}</span>
      </SettingsRow>
      <SettingsRow title="Description" description="What the table is for.">
        <span className="text-sm">{table.description ?? "—"}</span>
      </SettingsRow>
      <SettingsRow title="Title column" description="Names each record and shows in links.">
        <span className="text-sm">{titleColumn?.name ?? "Records are shown by id"}</span>
      </SettingsRow>
    </Card>
  );
}
