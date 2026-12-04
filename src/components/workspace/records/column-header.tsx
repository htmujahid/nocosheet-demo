import { useState } from "react";

import { Link } from "@tanstack/react-router";

import { ChevronDownIcon, CopyIcon, PencilIcon, PlusIcon, Trash2Icon } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Menu,
  MenuCheckboxItem,
  MenuItem,
  MenuLinkItem,
  MenuPopup,
  MenuSeparator,
  MenuTrigger,
} from "@/components/ui/menu";
import { toastManager } from "@/components/ui/toast";
import { DeleteColumnDialog } from "@/components/workspace/tables/delete-column-dialog";
import { NamedIcon } from "@/components/workspace/tables/named-icon";
import { useAccess } from "@/hooks/use-access";
import { useOnline } from "@/hooks/use-online";

import type { ViewerColumn } from "./columns";

const copyName = async (name: string) => {
  try {
    await navigator.clipboard.writeText(name);
    toastManager.add({ type: "success", title: "Column name copied" });
  } catch {
    toastManager.add({ type: "error", title: "Couldn't copy the column name" });
  }
};

const stop = (event: React.SyntheticEvent) => event.stopPropagation();

export function ColumnHeader({
  workspace,
  tableId,
  column,
  sortDirection,
  sortable,
  onSort,
}: {
  workspace: string;
  tableId: number;
  column: ViewerColumn;
  sortDirection: "ASC" | "DESC" | undefined;
  sortable: boolean;
  onSort: (order: "asc" | "desc" | null) => void;
}) {
  const access = useAccess();
  const online = useOnline();
  const [deleting, setDeleting] = useState(false);
  const adminColumnId = access.admin ? column.id : null;

  return (
    <span className="flex h-full w-full min-w-0 items-center gap-1.5">
      <NamedIcon name={column.icon} fallback={column.formatIcon} className="size-3.5 shrink-0" />
      <span className="truncate">{column.name}</span>
      <span
        className="ms-auto flex shrink-0 items-center"
        onClick={stop}
        onPointerDown={stop}
        onKeyDown={stop}
      >
        <Menu>
          <MenuTrigger
            aria-label={`Options for ${column.name}`}
            data-sorted={sortDirection ? "" : undefined}
            className="records-column-menu flex size-5 items-center justify-center rounded-sm text-muted-foreground hover:bg-accent hover:text-foreground"
          >
            <ChevronDownIcon className="size-3.5" />
          </MenuTrigger>
          <MenuPopup align="end" className="min-w-44">
            <MenuCheckboxItem
              disabled={!sortable}
              checked={sortDirection === "ASC"}
              onCheckedChange={(checked) => onSort(checked ? "asc" : null)}
            >
              Sort ascending
            </MenuCheckboxItem>
            <MenuCheckboxItem
              disabled={!sortable}
              checked={sortDirection === "DESC"}
              onCheckedChange={(checked) => onSort(checked ? "desc" : null)}
            >
              Sort descending
            </MenuCheckboxItem>
            <MenuSeparator />
            <MenuItem onClick={() => void copyName(column.name)}>
              <CopyIcon />
              Copy name
            </MenuItem>
            {adminColumnId !== null &&
              (online ? (
                <MenuLinkItem
                  render={
                    <Link
                      from="/workspaces/$workspace/tables/$table/views/$view"
                      to="./column"
                      search={(previous) => ({ ...previous, id: adminColumnId })}
                    />
                  }
                >
                  <PencilIcon />
                  Edit column
                </MenuLinkItem>
              ) : (
                <MenuItem disabled>
                  <PencilIcon />
                  Edit column (needs a connection)
                </MenuItem>
              ))}
            {adminColumnId !== null && (
              <>
                <MenuSeparator />
                <MenuItem
                  variant="destructive"
                  disabled={!online}
                  onClick={() => setDeleting(true)}
                >
                  <Trash2Icon />
                  {online ? "Delete column" : "Delete column (needs a connection)"}
                </MenuItem>
              </>
            )}
          </MenuPopup>
        </Menu>
        {adminColumnId !== null && (
          <DeleteColumnDialog
            workspace={workspace}
            tableId={tableId}
            column={{ id: adminColumnId, name: column.name }}
            open={deleting}
            onOpenChange={setDeleting}
          />
        )}
      </span>
    </span>
  );
}

export function AddColumnHeader() {
  const online = useOnline();
  const label = online ? "Add column" : "Add column (needs a connection)";

  return (
    <span
      className="flex h-full w-full items-center justify-center"
      onClick={stop}
      onPointerDown={stop}
      onKeyDown={stop}
    >
      {online ? (
        <Button
          variant="ghost"
          size="icon-xs"
          aria-label={label}
          title={label}
          render={
            <Link
              from="/workspaces/$workspace/tables/$table/views/$view"
              to="./column"
              search={(previous) => ({ ...previous, new: true })}
            />
          }
        >
          <PlusIcon />
        </Button>
      ) : (
        <Button variant="ghost" size="icon-xs" aria-label={label} title={label} disabled>
          <PlusIcon />
        </Button>
      )}
    </span>
  );
}
