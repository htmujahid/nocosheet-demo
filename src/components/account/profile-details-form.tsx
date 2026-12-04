import { useForm } from "@tanstack/react-form";
import { useMutation } from "@tanstack/react-query";

import { z } from "zod";

import { SettingsRow } from "@/components/shared/settings-row";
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
import { FieldError } from "@/components/ui/field";
import { Form } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { toastManager } from "@/components/ui/toast";
import { changeEmailMutationOptions } from "@/data/auth/change-email";
import { useRefreshSession } from "@/data/auth/session-refresh";
import { updateUserMutationOptions } from "@/data/auth/update-user";

import { ProfilePhoto } from "./profile-photo";

const schema = z.object({
  name: z.string().min(1, "Name is required"),
  email: z.email("Enter a valid email address"),
  username: z.union([
    z.literal(""),
    z
      .string()
      .min(3, "Use at least 3 characters")
      .max(30, "Use at most 30 characters")
      .regex(/^[a-zA-Z0-9_.]+$/, "Use letters, numbers, underscores and dots only"),
  ]),
});

type ProfileDetailsFormProps = {
  user: {
    name: string;
    email: string;
    emailVerified: boolean;
    image?: string | null;
    username?: string | null;
  };
};

export function ProfileDetailsForm({ user }: ProfileDetailsFormProps) {
  const refreshSession = useRefreshSession();
  const fail = (error: Error) =>
    toastManager.add({
      type: "error",
      title: "Couldn't save your profile",
      description: error.message,
    });
  const updateUser = useMutation({ ...updateUserMutationOptions, onError: fail });
  const changeEmail = useMutation({
    ...changeEmailMutationOptions,
    onError: fail,
    onSuccess: () =>
      toastManager.add({
        type: "info",
        title: "Check your email",
        description:
          "We sent an approval link to your current email. After you approve it, we'll ask you to verify the new address.",
      }),
  });

  const form = useForm({
    defaultValues: { name: user.name, email: user.email, username: user.username ?? "" },
    validators: { onSubmit: schema },
    onSubmit: async ({ value }) => {
      try {
        if (value.name !== user.name) await updateUser.mutateAsync({ name: value.name });
        if (value.username && value.username !== (user.username ?? ""))
          await updateUser.mutateAsync({ username: value.username });
        if (value.email !== user.email) await changeEmail.mutateAsync({ newEmail: value.email });
        await refreshSession();
        if (
          value.name !== user.name ||
          (value.username && value.username !== (user.username ?? ""))
        )
          toastManager.add({ type: "success", title: "Profile updated" });
        // The address only changes once the new one is verified, so keep showing the current one.
        form.reset({
          name: value.name,
          email: user.email,
          username: value.username || (user.username ?? ""),
        });
      } catch {
        return;
      }
    },
  });

  return (
    <CardFrame>
      <CardFrameHeader>
        <CardFrameTitle>Profile Details</CardFrameTitle>
        <CardFrameDescription>Personal account info.</CardFrameDescription>
      </CardFrameHeader>
      <Card>
        <ProfilePhoto user={user} />
        <Form
          id="profile-form"
          onSubmit={(event) => {
            event.preventDefault();
            form.handleSubmit();
          }}
        >
          <form.Field name="name">
            {(field) => (
              <SettingsRow
                field={{
                  name: field.name,
                  invalid: field.state.meta.isTouched && !field.state.meta.isValid,
                }}
                title="Full Name"
                description="Shown on your account and in messages."
              >
                <Input
                  type="text"
                  autoComplete="name"
                  value={field.state.value}
                  onBlur={field.handleBlur}
                  onChange={(event) => field.handleChange(event.target.value)}
                />
                <FieldError match={field.state.meta.isTouched && !field.state.meta.isValid}>
                  {field.state.meta.errors.map((error) => error?.message).join(", ")}
                </FieldError>
              </SettingsRow>
            )}
          </form.Field>
          <form.Field name="username">
            {(field) => (
              <SettingsRow
                field={{
                  name: field.name,
                  invalid: field.state.meta.isTouched && !field.state.meta.isValid,
                }}
                title="Username"
                description="Optional. Use it instead of your email to sign in."
              >
                <Input
                  type="text"
                  autoComplete="username"
                  placeholder="Not set"
                  value={field.state.value}
                  onBlur={field.handleBlur}
                  onChange={(event) => field.handleChange(event.target.value)}
                />
                <FieldError match={field.state.meta.isTouched && !field.state.meta.isValid}>
                  {field.state.meta.errors.map((error) => error?.message).join(", ")}
                </FieldError>
              </SettingsRow>
            )}
          </form.Field>
          <form.Field name="email">
            {(field) => (
              <SettingsRow
                field={{
                  name: field.name,
                  invalid: field.state.meta.isTouched && !field.state.meta.isValid,
                }}
                title="Email Address"
                description="Primary sign-in email."
                badge={
                  <Badge variant={user.emailVerified ? "success" : "warning"} size="sm">
                    {user.emailVerified ? "Verified" : "Unverified"}
                  </Badge>
                }
              >
                <Input
                  type="email"
                  autoComplete="email"
                  value={field.state.value}
                  onBlur={field.handleBlur}
                  onChange={(event) => field.handleChange(event.target.value)}
                />
                <FieldError match={field.state.meta.isTouched && !field.state.meta.isValid}>
                  {field.state.meta.errors.map((error) => error?.message).join(", ")}
                </FieldError>
              </SettingsRow>
            )}
          </form.Field>
        </Form>
      </Card>
      <CardFrameFooter className="flex justify-end gap-2">
        <Button type="button" variant="outline" onClick={() => form.reset()}>
          Cancel
        </Button>
        <Button
          type="submit"
          form="profile-form"
          loading={updateUser.isPending || changeEmail.isPending}
        >
          Save changes
        </Button>
      </CardFrameFooter>
    </CardFrame>
  );
}
