import { Link } from "@tanstack/react-router";

import { HomeIcon, PlusIcon, SparklesIcon, TableIcon } from "lucide-react";

import { Group, GroupSeparator } from "@/components/ui/group";
import {
  SidebarGroup,
  SidebarGroupContent,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "@/components/ui/sidebar";
import { toastManager } from "@/components/ui/toast";
import { Tooltip, TooltipPopup, TooltipTrigger } from "@/components/ui/tooltip";
import { useIsActivePath } from "@/hooks/use-is-active-path";
import { useWorkspace } from "@/hooks/use-workspace";

import { SearchDialog } from "./search-dialog";

export function NavMain({ workspace }: { workspace: string }) {
  const isActive = useIsActivePath();
  const { isAdmin } = useWorkspace();
  const { state, isMobile } = useSidebar();
  // The collapsed (icon-only) rail has room for one icon, so the create action
  // only joins the group while the sidebar is expanded.
  const showCreate = isAdmin && (state === "expanded" || isMobile);

  const allTablesButton = (
    <SidebarMenuButton
      tooltip="All tables"
      className={showCreate ? "min-w-0 flex-1" : undefined}
      isActive={isActive(`/workspaces/${workspace}/tables`, true)}
      render={<Link to="/workspaces/$workspace/tables" params={{ workspace }} />}
    >
      <TableIcon aria-hidden="true" />
      <span>All tables</span>
    </SidebarMenuButton>
  );

  return (
    <SidebarGroup>
      <SidebarGroupContent>
        <SidebarMenu>
          <SidebarMenuItem>
            <SearchDialog workspace={workspace} />
          </SidebarMenuItem>
          <SidebarMenuItem>
            <SidebarMenuButton
              tooltip="Ask AI"
              onClick={() =>
                toastManager.add({
                  type: "info",
                  title: "Ask AI is coming soon",
                  description: "Ask questions about your tables in plain language.",
                })
              }
            >
              <SparklesIcon />
              <span>Ask AI</span>
            </SidebarMenuButton>
          </SidebarMenuItem>
          <SidebarMenuItem>
            <SidebarMenuButton
              tooltip="Home"
              isActive={isActive(`/workspaces/${workspace}`, true)}
              render={<Link to="/workspaces/$workspace" params={{ workspace }} />}
            >
              <HomeIcon />
              <span>Home</span>
            </SidebarMenuButton>
          </SidebarMenuItem>
          <SidebarMenuItem>
            {showCreate ? (
              <Group aria-label="Tables" className="w-full">
                {allTablesButton}
                <GroupSeparator className="my-2 bg-sidebar-border" />
                <Tooltip>
                  <TooltipTrigger
                    render={
                      <SidebarMenuButton
                        aria-label="New table"
                        className="w-8 shrink-0 justify-center p-0"
                        isActive={isActive(`/workspaces/${workspace}/tables/new`)}
                        render={
                          <Link
                            to="/workspaces/$workspace/tables/new"
                            params={{ workspace }}
                            search={{ step: 1 }}
                          />
                        }
                      />
                    }
                  >
                    <PlusIcon aria-hidden="true" />
                  </TooltipTrigger>
                  <TooltipPopup side="right">New table</TooltipPopup>
                </Tooltip>
              </Group>
            ) : (
              allTablesButton
            )}
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarGroupContent>
    </SidebarGroup>
  );
}
