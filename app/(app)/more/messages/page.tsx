import type { Metadata } from "next";
import { Suspense } from "react";
import { MessageList } from "@/components/messages/message-list";
import { BackLink } from "@/components/ui/back-link";
import { ListSkeleton } from "@/components/ui/skeleton";
import { listMessages, sampleClientName } from "@/lib/messages/queries";
import { NAME_TAG } from "@/lib/validation/message";
import { requireWorkspace } from "@/lib/workspace/current";

export const metadata: Metadata = { title: "Ready-made messages" };

export default function MessagesPage() {
  return (
    <div className="flex animate-slide-in flex-col gap-3.5">
      <BackLink href="/more">More</BackLink>
      <h1 className="title-sub">Ready-made messages</h1>
      <Suspense fallback={<ListSkeleton label="Loading your messages" />}>
        <Messages />
      </Suspense>
    </div>
  );
}

async function Messages() {
  const { membership } = await requireWorkspace("/more/messages");
  const { id, name } = membership.workspace;
  const [messages, sample] = await Promise.all([listMessages(id), sampleClientName(id)]);
  return (
    <>
      <p className="-mt-1.5 text-[15px] text-ink-2">
        Shared by everyone at {name}. Where you write <span className="hl mx-0 bg-accent-50 font-bold text-accent-700">{NAME_TAG}</span>, we put the
        client&apos;s first name.
      </p>
      <MessageList messages={messages} businessName={name} sampleName={sample ?? "Ada"} />
    </>
  );
}
