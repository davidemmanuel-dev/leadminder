"use client";

import { unstable_rethrow } from "next/navigation";
import { useId, useRef, useState, useTransition } from "react";
import { flushSync } from "react-dom";
import { forgetDraft, useDraft, useReopen } from "@/components/drafts";
import { Sheet } from "@/components/ui/sheet";
import { showToast } from "@/components/ui/toast";
import { firstName } from "@/lib/format/name";
import { deleteMessage, saveMessage } from "@/lib/messages/actions";
import type { MessageTemplate } from "@/lib/messages/queries";
import { fillMessage, messageSchema, NAME_TAG } from "@/lib/validation/message";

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
      {messages.length === 0 && (
        <div className="flex flex-col items-center gap-2.5 px-3 py-8 text-center">
          <h2 className="text-[19px] font-extrabold">No messages yet</h2>
          <p className="max-w-72 text-[15px] text-ink-2">Save the things you type to clients again and again, like a quote or a payment reminder.</p>
        </div>
      )}
      {messages.length > 0 && (
        <ul className="flex flex-col gap-3.5">
          {messages.map((message) => (
            <li key={message.id}>
              <button type="button" onClick={() => setEditing(message)} className="press w-full rounded-[14px] bg-soft px-4 py-3.5 text-left whitespace-normal">
                <span className="block font-bold wrap-anywhere">{message.title}</span>
                <span className="mt-1 line-clamp-2 text-sm text-ink-2 wrap-anywhere">{message.body}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
      <button type="button" onClick={() => setEditing("new")} className="btn btn-main">
        New message
      </button>
      {editing && (
        <MessageEditor message={editing === "new" ? null : editing} businessName={businessName} sampleName={sampleName} onClose={close} />
      )}
    </>
  );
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
        <div className="flex items-center justify-between">
          <button type="button" onClick={onClose} className="min-h-11 text-ink-2">
            Cancel
          </button>
          <h2 className="text-[17px] font-extrabold">{message ? "Edit message" : "New message"}</h2>
          <button type="submit" disabled={pending} className="min-h-11 font-extrabold text-accent-500">
            {pending && !confirming ? "Saving…" : "Save"}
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
        <button type="button" onClick={addName} className="btn btn-soft self-start">
          + Client&apos;s first name
        </button>
        <div className="rounded-xl bg-soft px-3.5 py-3">
          <p className="small font-bold text-ink-3">{firstName(sampleName)} would see</p>
          <p className="quote mt-1 pl-2 text-[15px] whitespace-pre-wrap wrap-anywhere">
            {body.trim() ? `“${fillMessage(body.trim(), sampleName)}”` : "Your message will show here."}
          </p>
        </div>
        {problem && (
          <p role="alert" className="text-sm font-semibold text-warn-600">
            {problem}
          </p>
        )}
        {message && (
          <button type="button" onClick={() => setConfirming(true)} className="btn btn-text text-warn-600">
            Delete this message
          </button>
        )}
      </form>
      {confirming && message && (
        <Sheet middle label="Delete message" onClose={() => setConfirming(false)}>
          <div className="flex flex-col gap-2">
            <p className="text-[19px] font-extrabold wrap-anywhere">Delete “{message.title}”?</p>
            <p className="mb-2 text-[15px] text-ink-2">It goes for everyone at {businessName}, and you can&apos;t get it back.</p>
            <button type="button" onClick={remove} disabled={pending} className="btn btn-danger-main">
              {pending ? "Deleting…" : "Delete"}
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
