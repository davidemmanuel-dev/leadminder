"use client";

import { WatchHow } from "@/components/help/watch-how";
import { TitleTip } from "@/components/ui/title-tip";
import { TIPS } from "@/lib/help/tips";
import { unstable_rethrow } from "next/navigation";
import { Fragment, useId, useRef, useState, useTransition } from "react";
import { flushSync } from "react-dom";
import { forgetDraft, useDraft, useReopen } from "@/components/drafts";
import { MomentArt } from "@/components/follow-ups/moment-art";
import { BUBBLE } from "@/components/look/bubble";
import { Sheet } from "@/components/ui/sheet";
import { showToast } from "@/components/ui/toast";
import { firstName } from "@/lib/format/name";
import { deleteMessage, saveMessage } from "@/lib/messages/actions";
import type { MessageTemplate } from "@/lib/messages/queries";
import { fillMessage, messageSchema, NAME_TAG } from "@/lib/validation/message";
import { Busy } from "@/components/ui/busy";

type MessageListProps = { messages: MessageTemplate[]; businessName: string; sampleName: string };

export function MessageList({ messages, businessName, sampleName }: MessageListProps) {
  const [editing, setEditing] = useState<MessageTemplate | "new" | null>(null);
  useReopen("message-", (id) => setEditing(id === "new" ? "new" : (messages.find((message) => message.id === id) ?? null)));
  function close() {
    forgetDraft();
    setEditing(null);
  }

  return (
    <>
      {messages.length === 0 ? (
        <>
          <h1 className="sr-only">Ready-made messages</h1>
          <section className="mx-auto flex max-w-[390px] flex-col items-center gap-3.5 px-2 text-center">
            <MomentArt />
            <h2 className="mt-1 look-headline text-balance">No messages yet</h2>
            <p className="look-body max-w-[300px] text-ink-2">Save the things you type to clients again and again, like a quote or a payment reminder.</p>
            <button type="button" onClick={() => setEditing("new")} className="pill pill-main pill-big mt-1.5 w-full">
              New message
            </button>
            <WatchHow />
          </section>
        </>
      ) : (
        <>
          <div className="flex min-h-11 items-center justify-between gap-3">
            <TitleTip title="Ready-made messages" tip={TIPS.messages} />
            <button type="button" onClick={() => setEditing("new")} className="pill pill-main">
              New message
            </button>
          </div>
          <p className="look-body pt-1.5 text-ink-2">
            Everyone at {businessName} can use these. We swap <strong className="text-green-900">{NAME_TAG}</strong> for the client&apos;s first name.
          </p>
          <ul className="-mx-4 pt-3 sm:-mx-6">
            {messages.map((message) => (
              <li key={message.id}>
                <button
                  type="button"
                  onClick={() => setEditing(message)}
                  className="flex w-full flex-col gap-1.5 px-4 py-2.5 text-left whitespace-normal -outline-offset-2 hover:bg-green-50 sm:rounded-card sm:px-6"
                >
                  <span className="look-name">{message.title}</span>
                  <span className={BUBBLE}>
                    <span className="line-clamp-3">
                      <WithNameTag text={message.body} />
                    </span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </>
      )}
      {editing && (
        <MessageEditor message={editing === "new" ? null : editing} businessName={businessName} sampleName={sampleName} onClose={close} />
      )}
    </>
  );
}

/** The text, with {name} standing out. */
function WithNameTag({ text }: { text: string }) {
  return text.split(NAME_TAG).map((part, i) => (
    <Fragment key={i}>
      {i > 0 && <strong className="font-extrabold text-green-900">{NAME_TAG}</strong>}
      {part}
    </Fragment>
  ));
}

type MessageEditorProps = { message: MessageTemplate | null; businessName: string; sampleName: string; onClose: () => void };

function MessageEditor({ message, businessName, sampleName, onClose }: MessageEditorProps) {
  const id = useId();
  const bodyField = useRef<HTMLTextAreaElement>(null);
  const draft = useDraft(`message-${message?.id ?? "new"}`);
  const [title, setTitle] = useState(message?.title ?? "");
  const [body, setBody] = useState(message?.body ?? "");
  const [problem, setProblem] = useState<string | null>(null);
  const [confirming, setConfirming] = useState(false);
  const [pending, startTransition] = useTransition();

  function addName() {
    const field = bodyField.current;
    const at = field?.selectionStart ?? body.length;
    const before = body.slice(0, at);
    const after = body.slice(field?.selectionEnd ?? at);
    const tag = (before && !/\s$/.test(before) ? " " : "") + NAME_TAG;
    // Put the text in straight away, so the cursor can land behind the tag.
    flushSync(() => setBody(before + tag + after));
    field?.focus();
    field?.setSelectionRange(at + tag.length, at + tag.length);
  }

  function save() {
    setProblem(null);
    if (!messageSchema.safeParse({ title, body }).success) {
      setProblem("Give the message a name and some words, then tap Save.");
      return;
    }
    startTransition(async () => {
      try {
        const result = await saveMessage(message?.id ?? null, { title, body });
        if (result.status === "error") return setProblem(result.message ?? "Please check the message and try again.");
        showToast(message ? "Message updated." : "Message saved. It's ready on every client.");
        onClose();
      } catch (error) {
        unstable_rethrow(error); // Signed out: go to sign in.
        setProblem("We couldn't save that. Check your connection and try again.");
      }
    });
  }

  function remove() {
    if (!message) return;
    startTransition(async () => {
      try {
        const result = await deleteMessage(message.id);
        setConfirming(false);
        if (result.status === "error") return setProblem(result.message ?? null);
        showToast("Message deleted.");
        onClose();
      } catch (error) {
        unstable_rethrow(error); // Signed out: go to sign in.
        setConfirming(false);
        setProblem("We couldn't delete that. Check your connection and try again.");
      }
    });
  }

  return (
    <Sheet label={message ? "Edit message" : "New message"} onClose={onClose}>
      <form
        ref={draft}
        onSubmit={(event) => {
          event.preventDefault();
          save();
        }}
        noValidate
        className="flex flex-col gap-3"
      >
        <div className="flex items-center justify-between gap-3">
          <h2 className="look-title">{message ? "Edit message" : "New message"}</h2>
          <button type="button" onClick={onClose} className="min-h-11 text-ink-2">
            Cancel
          </button>
        </div>
        <div>
          <label htmlFor={`${id}-title`} className="field-label">
            Name of the message
          </label>
          <input id={`${id}-title`} name="title" value={title} onChange={(event) => setTitle(event.target.value)} maxLength={80} autoComplete="off" placeholder="e.g. Payment reminder" className="field" />
        </div>
        <div>
          <label htmlFor={`${id}-body`} className="field-label">
            Message
          </label>
          <textarea
            ref={bodyField}
            id={`${id}-body`}
            name="body"
            value={body}
            onChange={(event) => setBody(event.target.value)}
            rows={5}
            maxLength={2000}
            placeholder="Hello {name}, …"
            className="field resize-none leading-snug"
          />
        </div>
        <button type="button" onClick={addName} className="pill self-start">
          + Client&apos;s first name
        </button>
        <div>
          <p className="small mb-1.5 font-semibold text-ink-2">{firstName(sampleName)} would see</p>
          <p className={BUBBLE}>{body.trim() ? `“${fillMessage(body.trim(), sampleName)}”` : "Your message will show here."}</p>
        </div>
        {message && (
          <button type="button" onClick={() => setConfirming(true)} className="btn btn-text -ml-3 self-start text-clay-900">
            Delete this message
          </button>
        )}
        {/* Stays in reach above the keyboard on small phones. */}
        <div className="sticky bottom-0 flex flex-col gap-2 bg-surface py-2">
          {problem && (
            <p role="alert" className="text-sm font-semibold text-clay-900">
              {problem}
            </p>
          )}
          <button type="submit" disabled={pending} className="pill pill-main pill-big">
            <Busy pending={pending && !confirming} label="Saving…">Save</Busy>
          </button>
        </div>
      </form>
      {confirming && message && (
        <Sheet middle label="Delete message" onClose={() => setConfirming(false)}>
          <div className="flex flex-col gap-2">
            <p className="text-[19px] font-extrabold wrap-anywhere">Delete “{message.title}”?</p>
            <p className="mb-2 text-[15px] text-ink-2">It goes for everyone at {businessName}, and you can&apos;t get it back.</p>
            <button type="button" onClick={remove} disabled={pending} className="btn btn-danger-main">
              <Busy pending={pending} label="Deleting…">Delete</Busy>
            </button>
            <button type="button" data-safe onClick={() => setConfirming(false)} className="btn">
              Keep it
            </button>
          </div>
        </Sheet>
      )}
    </Sheet>
  );
}
