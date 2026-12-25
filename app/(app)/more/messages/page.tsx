import type { Metadata } from "next";
import { Suspense } from "react";
import { TopBar } from "@/components/look/top-bar";
import { MessageList } from "@/components/messages/message-list";
import { BackLink } from "@/components/ui/back-link";
import { ListSkeleton } from "@/components/ui/skeleton";
import { listMessages, sampleClientName } from "@/lib/messages/queries";
import { requireWorkspace } from "@/lib/workspace/current";

export const metadata: Metadata = { title: "Ready-made messages" };

const PAGE = "mx-auto max-w-[640px] px-4 pt-2 sm:px-6";

export default function MessagesPage() {
  return (
    <Suspense
      fallback={
        <>
          <TopBar current="/more" />
          <main id="content" className={PAGE}>
            <BackLink href="/business">Business</BackLink>
            <h1 className="look-title flex min-h-11 items-center">Ready-made messages</h1>
            <ListSkeleton label="Loading your messages" />
          </main>
        </>
      }
    >
      <Messages />
    </Suspense>
  );
}

async function Messages() {
  const { membership } = await requireWorkspace("/more/messages");
  const { id, name } = membership.workspace;
  const [messages, sample] = await Promise.all([listMessages(id), sampleClientName(id)]);
  return (
    <>
      <TopBar current="/more" business={name} />
      <main id="content" className={`${PAGE} animate-slide-in`}>
        <BackLink href="/business">Business</BackLink>
        <MessageList messages={messages} businessName={name} sampleName={sample ?? "Ada"} />
      </main>
    </>
  );
}
