import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";

import { LaptopIcon, SmartphoneIcon } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardFrame,
  CardFrameDescription,
  CardFrameFooter,
  CardFrameHeader,
  CardFrameTitle,
} from "@/components/ui/card";
import { toastManager } from "@/components/ui/toast";
import { revokeOtherSessionsMutationOptions } from "@/data/auth/revoke-other-sessions";
import { revokeSessionMutationOptions } from "@/data/auth/revoke-session";
import { sessionsQueryOptions } from "@/data/auth/sessions";
import { useSignOut } from "@/hooks/use-sign-out";
import { formatRelativeTime } from "@/lib/format-relative-time";
import { parseUserAgent } from "@/lib/user-agent";

type SessionsListProps = {
  currentSessionId: string;
};

export function SessionsList({ currentSessionId }: SessionsListProps) {
  const queryClient = useQueryClient();
  const { data: sessions } = useSuspenseQuery(sessionsQueryOptions);

  const refresh = () => queryClient.invalidateQueries(sessionsQueryOptions);
  const signOut = useSignOut();
  const fail = (error: Error) =>
    toastManager.add({
      type: "error",
      title: "Couldn't sign out the device",
      description: error.message,
    });
  const revokeSession = useMutation({
    ...revokeSessionMutationOptions,
    onError: fail,
    onSuccess: async () => {
      await refresh();
      toastManager.add({ type: "success", title: "Device signed out" });
    },
  });
  const revokeOthers = useMutation({
    ...revokeOtherSessionsMutationOptions,
    onError: fail,
    onSuccess: async () => {
      await refresh();
      toastManager.add({ type: "success", title: "Other devices signed out" });
    },
  });

  const hasOthers = sessions.some((session) => session.id !== currentSessionId);

  return (
    <CardFrame>
      <CardFrameHeader>
        <CardFrameTitle>Active Sessions</CardFrameTitle>
        <CardFrameDescription>Devices currently signed in to your account.</CardFrameDescription>
      </CardFrameHeader>
      <Card>
        {sessions.map((session) => {
          const { browser, os, mobile } = parseUserAgent(session.userAgent);
          const Icon = mobile ? SmartphoneIcon : LaptopIcon;
          const current = session.id === currentSessionId;

          return (
            <div key={session.id} className="flex items-center gap-4 p-4 not-last:border-b md:px-6">
              <Icon className="size-5 shrink-0 text-muted-foreground" />
              <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                <div className="flex items-center gap-2">
                  <p className="truncate font-medium text-sm">
                    {browser} on {os}
                  </p>
                  {current && (
                    <Badge variant="success" size="sm">
                      This device
                    </Badge>
                  )}
                </div>
                <p className="truncate text-muted-foreground text-sm">
                  {session.ipAddress || "Unknown IP"} · Active{" "}
                  {formatRelativeTime(session.updatedAt)}
                </p>
              </div>
              {current ? (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  loading={signOut.isPending}
                  onClick={() => signOut.mutate()}
                >
                  Sign out
                </Button>
              ) : (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  loading={
                    revokeSession.isPending && revokeSession.variables?.token === session.token
                  }
                  onClick={() => revokeSession.mutate({ token: session.token })}
                >
                  Revoke
                </Button>
              )}
            </div>
          );
        })}
      </Card>
      <CardFrameFooter className="flex justify-end">
        <Button
          type="button"
          variant="destructive-outline"
          disabled={!hasOthers}
          loading={revokeOthers.isPending}
          onClick={() => revokeOthers.mutate()}
        >
          Sign out other devices
        </Button>
      </CardFrameFooter>
    </CardFrame>
  );
}
