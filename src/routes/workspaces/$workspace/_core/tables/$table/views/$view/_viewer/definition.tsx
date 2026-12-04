import { createFileRoute } from "@tanstack/react-router";

import { TableSheet } from "@/components/workspace/tables/table-sheet";
import { useWorkspace } from "@/hooks/use-workspace";
import { requireOnline } from "@/lib/require-online";

export const Route = createFileRoute(
  "/workspaces/$workspace/_core/tables/$table/views/$view/_viewer/definition",
)({
  pendingComponent: () => null,
  beforeLoad: ({ context, location }) => {
    if (context.workspace.isAdmin) requireOnline(location);
  },
  component: DefinitionSheetPage,
});

function DefinitionSheetPage() {
  const { workspace, table, view } = Route.useParams();
  const navigate = Route.useNavigate();
  const { isAdmin } = useWorkspace();

  return (
    <TableSheet
      workspace={workspace}
      tableId={Number(table)}
      editable={isAdmin}
      onClose={() =>
        navigate({
          to: "/workspaces/$workspace/tables/$table/views/$view",
          params: { workspace, table, view },
          search: (previous) => previous,
        })
      }
    />
  );
}
