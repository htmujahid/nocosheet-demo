import { createFileRoute, redirect } from "@tanstack/react-router";

import { EditColumnSheet } from "@/components/workspace/tables/edit-column-sheet";
import { NewColumnSheet } from "@/components/workspace/tables/new-column-sheet";
import { requireOnline } from "@/lib/require-online";

export const Route = createFileRoute(
  "/workspaces/$workspace/_core/tables/$table/views/$view/_viewer/column",
)({
  validateSearch: (search: Record<string, unknown>): { id?: number; new?: true } => {
    const id = Number(search.id);
    return {
      id: Number.isInteger(id) && id > 0 ? id : undefined,
      new: search.new === true || search.new === "true" || search.new === "" ? true : undefined,
    };
  },
  pendingComponent: () => null,
  beforeLoad: ({ context, location, params, search }) => {
    if (!context.workspace.isAdmin || (!search.id && !search.new))
      throw redirect({
        to: "/workspaces/$workspace/tables/$table/views/$view",
        params,
        search: ({ id: _id, new: _new, ...rest }) => rest,
        replace: true,
      });
    requireOnline(location);
  },
  component: ColumnPage,
});

function ColumnPage() {
  const { workspace, table, view } = Route.useParams();
  const { id, new: creating } = Route.useSearch();
  const navigate = Route.useNavigate();
  const close = () =>
    navigate({
      to: "/workspaces/$workspace/tables/$table/views/$view",
      params: { workspace, table, view },
      search: ({ id: _id, new: _new, ...rest }) => rest,
    });

  return creating ? (
    <NewColumnSheet workspace={workspace} tableId={Number(table)} onClose={close} />
  ) : (
    <EditColumnSheet
      key={id}
      workspace={workspace}
      tableId={Number(table)}
      columnId={id ?? 0}
      onClose={close}
    />
  );
}
