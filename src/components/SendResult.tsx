"use client";

import { CircleCheck, Mail } from "lucide-react";
import { CONTACT_EMAIL } from "@/lib/site-config";
import { LinkButton } from "./Button";

export type SendStatus = "idle" | "sending" | "sent" | "failed";

export function SentMessage({ title, body }: { title: string; body: string }) {
  return (
    <div role="status" className="py-4">
      <CircleCheck className="size-10 text-ok" aria-hidden="true" />
      <p className="title mt-4 text-2xl">{title}</p>
      <p className="mt-2 text-muted">{body}</p>
    </div>
  );
}

export function FailedMessage({ body, action, href }: { body: string; action: string; href: string }) {
  return (
    <div role="alert" className="mt-4 rounded-lg border border-danger p-4">
      <p className="leading-snug">{body}</p>
      <LinkButton href={href} variant="secondary" className="mt-3 w-full">
        <Mail className="size-[18px]" aria-hidden="true" />
        {action}
      </LinkButton>
      <p className="mt-2 text-center text-[0.9375rem] text-muted">{CONTACT_EMAIL}</p>
    </div>
  );
}
