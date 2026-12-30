"use client";

import { WatchHow } from "@/components/help/watch-how";
import Link from "next/link";
import { unstable_rethrow } from "next/navigation";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { MomentArt } from "@/components/follow-ups/moment-art";
import { Section } from "@/components/look/section";
import { Icon } from "@/components/ui/icon";
import { Sheet } from "@/components/ui/sheet";
import { Spinner } from "@/components/ui/spinner";
import { guessColumns, type CheckedRow, type ColumnMatch, type ImportField, type ImportRow } from "@/lib/contacts/import";
import { checkImport, importClients, type ImportResult } from "@/lib/contacts/import-actions";
import { LIST_HEADERS as LIST_COLUMNS, readPastedList, readPickedContacts } from "@/lib/contacts/paste";
import { FileProblem, readSpreadsheet, type SheetFile } from "@/lib/contacts/read-file";

type Step =
  | { name: "choose" }
  | { name: "reading"; fileName: string }
  | { name: "file-problem"; message: string }
  | { name: "match" }
  | { name: "checking" }
  | { name: "preview"; rows: CheckedRow[] }
  | { name: "importing"; count: number }
  | { name: "done"; result: ImportResult };

const STEP_NUMBER: Record<Step["name"], number> = { choose: 1, reading: 1, "file-problem": 1, match: 2, checking: 2, preview: 2, importing: 3, done: 3 };
const FIELDS: { key: ImportField; label: string; needed: boolean }[] = [
  { key: "name", label: "Name", needed: true },
  { key: "phone", label: "Phone (WhatsApp)", needed: true },
  { key: "email", label: "Email", needed: false },
];
const NO_MATCH: ColumnMatch = { name: null, phone: null, email: null };
const OFFLINE = "We couldn't reach LeadMinder. Check your connection and try again. Nothing was added.";

function offline(error: unknown) {
  unstable_rethrow(error); // Signed out: go to sign in.
  return { ok: false as const, message: OFFLINE };
}
const clients = (n: number) => `${n.toLocaleString("en-GB")} ${n === 1 ? "client" : "clients"}`;

/** Choose a file, match its columns, check the rows, import, and see what happened. */
export function ImportWizard() {
  const [step, setStep] = useState<Step>({ name: "choose" });
  const [file, setFile] = useState<SheetFile | null>(null);
  const [match, setMatch] = useState<ColumnMatch>(NO_MATCH);
  const [guessed, setGuessed] = useState<ColumnMatch>(NO_MATCH);
  const [addAnyway, setAddAnyway] = useState<ReadonlySet<number>>(new Set());
  const [problem, setProblem] = useState<string | null>(null);
  const heading = useRef<HTMLDivElement>(null);

  // Each step starts at the top, and screen readers hear the new heading.
  useEffect(() => {
    if (step.name === "choose") return;
    window.scrollTo({ top: 0 });
    heading.current?.focus();
  }, [step.name]);

  function reset() {
    setStep({ name: "choose" });
    setFile(null);
    setAddAnyway(new Set());
    setProblem(null);
  }

  /** A list is ready to check. When the columns are obvious, the "Which column is which?" step is skipped. */
  function load(sheet: SheetFile) {
    const guess = guessColumns(sheet.headers);
    setFile(sheet);
    setGuessed(guess);
    setMatch(guess);
    setAddAnyway(new Set());
    setProblem(null);
    if (guess.name !== null && guess.phone !== null) void check(guess, sheet);
    else setStep({ name: "match" });
  }

  async function choose(chosen: File | undefined) {
    if (!chosen) return;
    setStep({ name: "reading", fileName: chosen.name });
    try {
      load(await readSpreadsheet(chosen));
    } catch (error) {
      setStep({ name: "file-problem", message: error instanceof FileProblem ? error.message : "Something went wrong while reading it. Please try again." });
    }
  }

  function importRows(m: ColumnMatch = match, sheet: SheetFile | null = file): ImportRow[] {
    const cell = (cells: string[], field: ImportField) => (m[field] === null ? "" : (cells[m[field]] ?? "").slice(0, 300));
    return (sheet?.rows ?? []).map(({ row, cells }) => ({ row, name: cell(cells, "name"), phone: cell(cells, "phone"), email: cell(cells, "email") }));
  }

  async function check(m: ColumnMatch = match, sheet: SheetFile | null = file) {
    if (m.name === null || m.phone === null) {
      setProblem("Pick the columns for name and phone to continue.");
      return;
    }
    setProblem(null);
    setStep({ name: "checking" });
    const result = await checkImport(importRows(m, sheet)).catch(offline);
    if (result.ok) return setStep({ name: "preview", rows: result.rows });
    setProblem(result.message);
    setStep({ name: "match" });
  }

  async function runImport(rows: CheckedRow[], count: number) {
    setProblem(null);
    setStep({ name: "importing", count });
    const result = await importClients(importRows(), [...addAnyway]).catch(offline);
    if (result.ok) return setStep({ name: "done", result });
    setProblem(result.message);
    setStep({ name: "preview", rows });
  }

  if (step.name === "done") {
    return (
      <div ref={heading} tabIndex={-1} className="outline-none">
        <Result result={step.result} onReset={reset} />
      </div>
    );
  }

  const number = STEP_NUMBER[step.name];
  // Pasted and picked lists, and spreadsheets whose columns were obvious, never showed the columns step, so Back skips it.
  const sawColumns = file !== null && file.headers !== LIST_COLUMNS && (guessed.name === null || guessed.phone === null);
  const back = step.name === "match" ? () => setStep({ name: "choose" }) : step.name === "preview" ? () => setStep(sawColumns ? { name: "match" } : { name: "choose" }) : null;
  const backStyle = "-ml-1.5 inline-flex min-h-11 items-center gap-1 rounded-lg px-1.5 font-semibold text-green-900";

  return (
    <div className="flex flex-col gap-4">
      <div className="flex min-h-11 items-center justify-between">
        {back ? (
          <button type="button" onClick={back} className={backStyle}>
            <Icon name="back" />
            Back
          </button>
        ) : step.name === "importing" || step.name === "checking" || step.name === "reading" ? (
          <span />
        ) : (
          <Link href="/contacts" onClick={reset} className={backStyle}>
            <Icon name="back" />
            Cancel
          </Link>
        )}
        <span className="small num font-bold text-ink-2">Step {number} of 3</span>
      </div>
      <div aria-hidden="true" className="h-1 overflow-hidden rounded-full bg-line">
        <div className="h-full origin-left bg-green-500 transition-transform duration-300" style={{ transform: `scaleX(${number / 3})` }} />
      </div>

      <div ref={heading} tabIndex={-1} key={step.name} className="flex animate-fade flex-col gap-4 outline-none">
        {step.name === "choose" && <ChooseSource onChoose={choose} onList={load} />}
        {step.name === "reading" && <Spinner title={`Reading ${step.fileName}…`} hint="This takes a few seconds." />}
        {step.name === "file-problem" && (
          <div role="alert" className="panel-warn flex flex-col gap-2">
            <h1 className="text-[17px] font-extrabold text-clay-900">We couldn&apos;t open that file</h1>
            <p className="text-[15px] wrap-anywhere">{step.message}</p>
            <button type="button" onClick={reset} className="pill pill-main mt-1 min-h-11 self-start px-5">
              Choose another file
            </button>
          </div>
        )}
        {step.name === "match" && file && (
          <MatchColumns file={file} match={match} guessed={guessed} problem={problem} onChange={(key, column) => setMatch({ ...match, [key]: column })} onNext={() => check()} />
        )}
        {step.name === "checking" && <Spinner title="Checking your list…" hint="Looking for missing details and people you already have." />}
        {step.name === "preview" && (
          <Preview
            columns={file && file.headers !== LIST_COLUMNS ? FIELDS.map(({ key, label }) => (match[key] === null ? null : `${label}: ${file.headers[match[key]!]}`)).filter((x): x is string => !!x) : null}
            onChangeColumns={() => setStep({ name: "match" })}
            rows={step.rows}
            addAnyway={addAnyway}
            problem={problem}
            onDecide={(row, add) => {
              const next = new Set(addAnyway);
              if (add) next.add(row);
              else next.delete(row);
              setAddAnyway(next);
            }}
            onImport={(count) => runImport(step.rows, count)}
          />
        )}
        {step.name === "importing" && <Spinner title={`Adding ${clients(step.count)}…`} hint="Please keep this screen open." />}
      </div>
    </div>
  );
}

type ContactsApi = { select: (fields: string[], options: { multiple: boolean }) => Promise<{ name?: string[]; tel?: string[]; email?: string[] }[]> };
const contactsApi = () => (typeof navigator !== "undefined" && "contacts" in navigator ? (navigator as Navigator & { contacts: ContactsApi }).contacts : null);
/** Picking contacts works in Chrome on Android; elsewhere the choice isn't shown. */
const canPickContacts = () => typeof window !== "undefined" && "ContactsManager" in window && !!contactsApi();

/** The three ways in: the phone's contacts, a pasted list, or a spreadsheet. */
function ChooseSource({ onChoose, onList }: { onChoose: (file: File | undefined) => void; onList: (sheet: SheetFile) => void }) {
  const input = useRef<HTMLInputElement>(null);
  const [pasting, setPasting] = useState(false);
  const [text, setText] = useState("");
  const [note, setNote] = useState<string | null>(null);
  const phone = useSyncExternalStore(
    () => () => {},
    canPickContacts,
    () => false,
  );

  const [asking, setAsking] = useState(false);

  async function pick() {
    setAsking(false);
    setNote(null);
    try {
      const picked = await contactsApi()!.select(["name", "tel", "email"], { multiple: true });
      if (picked.length === 0) return setNote("No contacts were picked. Tap the button again and tick the people you want.");
      onList(readPickedContacts(picked));
    } catch {
      setNote("Your phone didn't share its contacts. You can paste a list instead.");
    }
  }

  return (
    <>
      <h1 className="look-title">Add many clients at once</h1>
      <p className="look-body -mt-2 text-ink-2">Pick the easiest way for you. You will see everyone before anything is added.</p>
      <WatchHow className="self-start" />

      <ul className="settings-card">
        {phone && (
          <li>
            <button type="button" onClick={() => setAsking(true)} className="settings-row">
              <SourceIcon name="phone" />
              <span className="min-w-0 flex-1">
                <span className="look-name block">From my phone&apos;s contacts</span>
                <span className="look-body block text-ink-2">Tick the people you want. Quickest.</span>
              </span>
              <Icon name="forward" className="size-[18px] shrink-0 text-ink-3" />
            </button>
          </li>
        )}
        <li>
          <button type="button" aria-expanded={pasting} onClick={() => setPasting(!pasting)} className="settings-row">
            <SourceIcon name="whatsapp" />
            <span className="min-w-0 flex-1">
              <span className="look-name block">Paste a list</span>
              <span className="look-body block text-ink-2">Copy names and numbers from WhatsApp, notes or a message.</span>
            </span>
            <Icon name="down" className={`size-[18px] shrink-0 text-ink-3 transition-transform ${pasting ? "rotate-180" : ""}`} />
          </button>
          {pasting && (
            <div className="flex flex-col gap-3 px-4 pb-4 sm:px-5">
              <label htmlFor="paste-list" className="field-label">
                One client per line: name, then phone number
              </label>
              <textarea
                id="paste-list"
                rows={6}
                value={text}
                onChange={(event) => setText(event.target.value)}
                placeholder={"Chidi Okafor 0803 123 4567\nAmaka Nwosu 0805 444 5566"}
                className="field min-h-[160px] py-3 leading-relaxed"
              />
              <button type="button" disabled={!text.trim()} onClick={() => onList(readPastedList(text))} className="pill pill-main pill-big">
                Check this list
              </button>
            </div>
          )}
        </li>
        <li>
          <button type="button" onClick={() => input.current?.click()} className="settings-row">
            <SourceIcon name="import" />
            <span className="min-w-0 flex-1">
              <span className="look-name block">From a spreadsheet</span>
              <span className="look-body block text-ink-2">Excel, Google Sheets or a CSV file, up to 2,000 rows.</span>
            </span>
            <Icon name="forward" className="size-[18px] shrink-0 text-ink-3" />
          </button>
        </li>
      </ul>
      <input
        ref={input}
        type="file"
        accept=".xlsx,.csv"
        aria-label="Spreadsheet file"
        tabIndex={-1}
        className="sr-only"
        onChange={(event) => {
          onChoose(event.target.files?.[0]);
          event.target.value = "";
        }}
      />
      {note && (
        <p role="status" className="look-body font-semibold text-clay-900">
          {note}
        </p>
      )}
      {asking && (
        <Sheet label="Before we open your contacts" middle onClose={() => setAsking(false)}>
          <h2 className="look-title">Before we open your contacts</h2>
          <ul className="look-body mt-3 flex list-disc flex-col gap-2 pl-5 text-ink-2">
            <li>Your phone will show your contacts and ask for permission.</li>
            <li>
              Only the people <strong className="text-ink">you tick</strong> are shared with LeadMinder, with just their name, phone number and email.
            </li>
            <li>Nothing else on your phone is read, and you can say no.</li>
          </ul>
          <p className="look-body mt-3 text-ink-2">
            Read more in our{" "}
            <Link href="/privacy" target="_blank" className="link">
              Privacy Policy
            </Link>
            .
          </p>
          <div className="mt-5 flex flex-col gap-2">
            <button type="button" onClick={pick} className="pill pill-main pill-big">
              Choose contacts
            </button>
            <button type="button" onClick={() => setAsking(false)} className="pill pill-big">
              Not now
            </button>
          </div>
        </Sheet>
      )}
      <p className="look-body text-ink-2">
        Using a spreadsheet? Put the names in one column and phone numbers in another, with a heading on top.{" "}
        <a href="/leadminder-sample-clients.csv" download className="link">
          Download a ready-made sample
        </a>{" "}
        and fill it in.
      </p>
    </>
  );
}

function SourceIcon({ name }: { name: "phone" | "whatsapp" | "import" }) {
  return (
    <span aria-hidden="true" className="flex size-10 shrink-0 items-center justify-center rounded-[12px] bg-soft text-ink">
      <Icon name={name} className="size-5" />
    </span>
  );
}

type MatchColumnsProps = {
  file: SheetFile;
  match: ColumnMatch;
  guessed: ColumnMatch;
  problem: string | null;
  onChange: (field: ImportField, column: number | null) => void;
  onNext: () => void;
};

function MatchColumns({ file, match, guessed, problem, onChange, onNext }: MatchColumnsProps) {
  const count = file.rows.length;
  return (
    <>
      <h1 className="look-title">Which column is which?</h1>
      <p className="look-body num -mt-2 text-ink-2 wrap-anywhere">
        We found {count.toLocaleString("en-GB")} {count === 1 ? "row" : "rows"} in {file.fileName} and matched what we could. Check each one.
      </p>
      {FIELDS.map(({ key, label, needed }) => {
        const column = match[key];
        const auto = column !== null && column === guessed[key];
        const missing = needed && column === null;
        return (
          <div key={key} className="flex flex-col gap-1.5 pt-1.5">
            <div className="flex items-baseline justify-between gap-2">
              <label htmlFor={`match-${key}`} className="look-name">
                {label}
              </label>
              <span className={`small font-bold ${missing ? "text-clay-900" : auto ? "text-green-900" : "text-ink-2"}`}>
                {auto ? "Matched for you" : needed ? "Needed" : "Optional"}
              </span>
            </div>
            <select
              id={`match-${key}`}
              value={column ?? ""}
              aria-invalid={missing && problem !== null}
              aria-describedby={`sample-${key}`}
              onChange={(event) => onChange(key, event.target.value === "" ? null : Number(event.target.value))}
              className="field"
            >
              <option value="">{needed ? "Choose a column" : "Don't import"}</option>
              {file.headers.map((header, i) => (
                <option key={i} value={i}>
                  {header}
                </option>
              ))}
            </select>
            <p id={`sample-${key}`} className="small num text-ink-2 wrap-anywhere">
              {column !== null
                ? `First row: ${file.rows[0].cells[column] || "(empty)"}`
                : needed
                  ? "We need this to import."
                  : "Leave as is if you have no emails."}
            </p>
          </div>
        );
      })}
      {problem && (
        <p role="alert" className="text-sm font-semibold text-clay-900">
          {problem}
        </p>
      )}
      <BottomBar>
        <button type="button" onClick={onNext} className="pill pill-main pill-big w-full">
          Continue
        </button>
      </BottomBar>
    </>
  );
}

const LOOK = {
  ready: { dot: "bg-green-500", text: "text-green-900" },
  problem: { dot: "bg-clay-500", text: "text-clay-900" },
  duplicate: { dot: "bg-gold-500", text: "text-gold-900" },
};
const ROWS_AT_ONCE = 100;

type PreviewProps = {
  /** The spreadsheet columns used, with a way to change them; none for pasted or picked lists. */
  columns: string[] | null;
  onChangeColumns: () => void;
  rows: CheckedRow[];
  addAnyway: ReadonlySet<number>;
  problem: string | null;
  onDecide: (row: number, add: boolean) => void;
  onImport: (count: number) => void;
};

function Preview({ columns, onChangeColumns, rows, addAnyway, problem, onDecide, onImport }: PreviewProps) {
  const [onlyLook, setOnlyLook] = useState(false);
  const [limit, setLimit] = useState(ROWS_AT_ONCE);
  const count = (kind: CheckedRow["kind"]) => rows.filter((r) => r.kind === kind).length;
  const [ready, problems, duplicates] = [count("ready"), count("problem"), count("duplicate")];
  const total = ready + rows.filter((r) => r.kind === "duplicate" && addAnyway.has(r.row)).length;
  const shown = onlyLook ? rows.filter((r) => r.kind !== "ready") : rows;

  return (
    <>
      <h1 className="look-title">Check before adding</h1>
      {columns && (
        <p className="small num -mt-2 text-ink-2 wrap-anywhere">
          Using {columns.join(", ")}.{" "}
          <button type="button" onClick={onChangeColumns} className="link font-semibold">
            Change columns
          </button>
        </p>
      )}
      <ul className="small num -mt-2 flex flex-wrap gap-x-4 gap-y-1 font-semibold text-ink-2">
        {(
          [
            ["ready", `${ready} ready`],
            ["problem", `${problems} with problems`],
            ["duplicate", `${duplicates} possible ${duplicates === 1 ? "duplicate" : "duplicates"}`],
          ] as const
        ).map(([kind, words]) => (
          <li key={kind} className="flex items-center gap-1.5">
            <span aria-hidden="true" className={`size-[9px] shrink-0 rounded-full ${LOOK[kind].dot}`} />
            {words}
          </li>
        ))}
      </ul>
      <div role="group" aria-label="Show" className="flex flex-wrap gap-2">
        <button type="button" aria-pressed={!onlyLook} onClick={() => setOnlyLook(false)} className="look-chip num">
          All {rows.length}
        </button>
        <button type="button" aria-pressed={onlyLook} onClick={() => setOnlyLook(true)} className="look-chip num">
          Needs a look {problems + duplicates}
        </button>
      </div>
      {problem && (
        <p role="alert" className="panel-warn text-[15px] font-semibold text-clay-900">
          {problem}
        </p>
      )}
      {shown.length === 0 && <p className="look-body text-ink-2">Nothing needs a look. Every row is ready.</p>}

      {/* Like a chat list on a phone, lined up in columns on a computer. */}
      <ul className="flex flex-col gap-4">
        {shown.slice(0, limit).map((r) => {
          const adding = addAnyway.has(r.row);
          const status = r.kind === "ready" ? `Ready to add${r.reason ? `, ${r.reason}` : ""}` : r.kind === "problem" ? `Will be skipped: ${r.reason}` : r.reason;
          return (
            <li
              key={r.row}
              className="flex flex-wrap items-baseline justify-between gap-x-2.5 gap-y-0.5 sm:grid sm:grid-cols-[1.1fr_1fr_1.5fr]"
            >
              <span className="look-name min-w-0">{r.name}</span>
              <span className="small num font-semibold text-ink-2 wrap-anywhere">{r.phone || "No phone"}</span>
              <span className={`look-body basis-full wrap-anywhere ${LOOK[r.kind].text}`}>{status}</span>
              {r.kind === "duplicate" && (
                <span role="group" aria-label={`What to do with ${r.name}, row ${r.row}`} className="flex basis-full gap-2 pt-2 pb-1 sm:col-span-3">
                  {[false, true].map((add) => (
                    <button
                      key={String(add)}
                      type="button"
                      aria-pressed={adding === add}
                      onClick={() => onDecide(r.row, add)}
                      className="pill aria-pressed:border-transparent aria-pressed:bg-green-100 aria-pressed:text-green-900"
                    >
                      {add ? "Add anyway" : "Skip it"}
                    </button>
                  ))}
                </span>
              )}
            </li>
          );
        })}
      </ul>
      {shown.length > limit && (
        <button type="button" onClick={() => setLimit(limit + ROWS_AT_ONCE)} className="pill num self-start">
          Show more ({shown.length - limit} left)
        </button>
      )}
      <BottomBar>
        <button type="button" disabled={total === 0} onClick={() => onImport(total)} className="pill pill-main pill-big num w-full">
          {total === 0 ? "Nothing to import" : `Import ${clients(total)}`}
        </button>
      </BottomBar>
    </>
  );
}

function Result({ result, onReset }: { result: ImportResult; onReset: () => void }) {
  const { added, skipped, importedAt } = result;
  return (
    <div className="flex animate-fade flex-col pt-3.5">
      <div className="flex flex-col items-center gap-2 text-center">
        {added > 0 && <MomentArt moment="imported" />}
        <h1 className="num mt-1 look-headline">{clients(added)} added</h1>
        <p className="look-body num text-ink-2">
          {skipped.length > 0 ? `${skipped.length} ${skipped.length === 1 ? "row was" : "rows were"} skipped. Here is why.` : "Every row came in. Nothing was skipped."}
        </p>
      </div>
      {skipped.length > 0 && (
        <Section id="skipped" title={`Skipped (${skipped.length})`}>
          <ul className="flex flex-col gap-3">
            {skipped.map((row) => (
              <li key={row.row}>
                <p className="look-name">{row.name}</p>
                <p className="look-body num text-ink-2 wrap-anywhere">
                  {row.reason} · row {row.row}
                </p>
              </li>
            ))}
          </ul>
          <p className="look-body mt-4 text-ink-2">Fix them in your spreadsheet and import it again. Clients already added won&apos;t be doubled.</p>
        </Section>
      )}
      <button type="button" onClick={onReset} className="link mt-3 min-h-11 self-center px-3 text-[15px]">
        Import another file
      </button>
      <BottomBar>
        <Link href={importedAt ? `/contacts?imported=${encodeURIComponent(importedAt)}` : "/contacts"} onClick={onReset} className="pill pill-main pill-big w-full">
          See your clients
        </Link>
      </BottomBar>
    </div>
  );
}

/** The step's main button, always in reach at the bottom. */
function BottomBar({ children }: { children: React.ReactNode }) {
  return (
    <div className="fixed inset-x-0 bottom-0 z-10 border-t border-line bg-page px-4 pt-3 pb-[max(16px,env(safe-area-inset-bottom))] sm:px-6">
      <div className="mx-auto max-w-[592px]">{children}</div>
    </div>
  );
}
