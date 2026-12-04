import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";

import { SettingsRow } from "@/components/shared/settings-row";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardFrame,
  CardFrameDescription,
  CardFrameHeader,
  CardFrameTitle,
} from "@/components/ui/card";
import { toastManager } from "@/components/ui/toast";
import { accountsQueryOptions } from "@/data/auth/accounts";
import { linkSocialMutationOptions } from "@/data/auth/link-social";
import { unlinkAccountMutationOptions } from "@/data/auth/unlink-account";

export function LinkedAccounts() {
  const queryClient = useQueryClient();
  const { data: accounts } = useSuspenseQuery(accountsQueryOptions);

  const credential = accounts.find((account) => account.providerId === "credential");
  const google = accounts.find((account) => account.providerId === "google");

  const fail = (error: Error) =>
    toastManager.add({
      type: "error",
      title: "Couldn't update linked accounts",
      description: error.message,
    });
  const linkSocial = useMutation({ ...linkSocialMutationOptions, onError: fail });
  const unlinkAccount = useMutation({
    ...unlinkAccountMutationOptions,
    onError: fail,
    onSuccess: () => queryClient.invalidateQueries(accountsQueryOptions),
  });

  // Better Auth refuses to unlink the last sign-in method.
  const onlyMethod = accounts.length <= 1;

  return (
    <CardFrame>
      <CardFrameHeader>
        <CardFrameTitle>Linked Accounts</CardFrameTitle>
        <CardFrameDescription>Sign-in methods connected to your account.</CardFrameDescription>
      </CardFrameHeader>
      <Card>
        <SettingsRow
          title="Email & Password"
          description="Sign in with your email address and a password."
          badge={
            <Badge variant={credential ? "success" : "secondary"} size="sm">
              {credential ? "Connected" : "Not set"}
            </Badge>
          }
        />
        <SettingsRow
          title="Google"
          description={
            google && onlyMethod
              ? "Your only sign-in method, so it can't be unlinked."
              : "Sign in with your Google account."
          }
          badge={
            <Badge variant={google ? "success" : "secondary"} size="sm">
              {google ? "Connected" : "Not connected"}
            </Badge>
          }
        >
          <div className="md:self-end">
            {google ? (
              <Button
                type="button"
                variant="outline"
                disabled={onlyMethod}
                loading={unlinkAccount.isPending}
                onClick={() => unlinkAccount.mutate({ accountId: google.id })}
              >
                Unlink
              </Button>
            ) : (
              <Button
                type="button"
                variant="outline"
                loading={linkSocial.isPending}
                onClick={() => linkSocial.mutate({ provider: "google" })}
              >
                Link
              </Button>
            )}
          </div>
        </SettingsRow>
      </Card>
    </CardFrame>
  );
}
