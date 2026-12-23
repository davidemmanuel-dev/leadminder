"use client";

import Link from "next/link";
import { unstable_rethrow } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { ShopDrawing } from "@/components/follow-ups/shop-drawing";
import { Section } from "@/components/look/section";
import { Icon } from "@/components/ui/icon";
import { Spinner } from "@/components/ui/spinner";
import { guessColumns, type CheckedRow, type ColumnMatch, type ImportField, type ImportRow } from "@/lib/contacts/import";
import { checkImport, importClients, type ImportResult } from "@/lib/contacts/import-actions";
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

const STEP_NUMBER: Record<Step["name"], number> = { choose: 1, reading: 1, "file-problem": 1, match: 2, checking: 3, preview: 3, importing: 3, done: 3 };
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

  async function choose(chosen: File | undefined) {
    if (!chosen) return;
    setStep({ name: "reading", fileName: chosen.name });
    try {
      const sheet = await readSpreadsheet(chosen);
      const guess = guessColumns(sheet.headers);
      setFile(sheet);
      setGuessed(guess);
      setMatch(guess);
      setAddAnyway(new Set());
      setProblem(null);
      setStep({ name: "match" });
    } catch (error) {
      setStep({ name: "file-problem", message: error instanceof FileProblem ? error.message : "Something went wrong while reading it. Please try again." });
    }
  }

  function importRows(): ImportRow[] {
    const cell = (cells: string[], field: ImportField) => (match[field] === null ? "" : (cells[match[field]] ?? "").slice(0, 300));
    return (file?.rows ?? []).map(({ row, cells }) => ({ row, name: cell(cells, "name"), phone: cell(cells, "phone"), email: cell(cells, "email") }));
  }

  async function check() {
    if (match.name === null || match.phone === null) {
      setProblem("Pick the columns for name and phone to continue.");
      return;
    }
    setProblem(null);
    setStep({ name: "checking" });
    const result = await checkImport(importRows()).catch(offline);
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
  const back = step.name === "match" ? () => setStep({ name: "choose" }) : step.name === "preview" ? () => setStep({ name: "match" }) : null;
  const backStyle = "-ml-1.5 inline-flex min-h-11 items-center gap-1 rounded-lg px-1.5 font-semibold text-accent-500";

  return (
    <div className="flex flex-col gap-4">
      <div className="flex min-h-11 items-center justify-between">
        {back ? (
          <button type="button" onClick={back} className={backStyle}>
            <Icon name="back" weight={2.4} />
            Back
          </button>
        ) : step.name === "importing" || step.name === "checking" || step.name === "reading" ? (
          <span />
        ) : (
          <Link href="/contacts" onClick={reset} className={backStyle}>
            <Icon name="back" weight={2.4} />
            Cancel
          </Link>
        )}
        <span className="small num font-bold text-ink-2">Step {number} of 3</span>
      </div>
      <div aria-hidden="true" className="h-1 overflow-hidden rounded-full bg-line">
        <div className="h-full origin-left bg-accent-500 transition-transform duration-300" style={{ transform: `scaleX(${number / 3})` }} />
      </div>

      <div ref={heading} tabIndex={-1} key={step.name} className="flex animate-fade flex-col gap-4 outline-none">
        {step.name === "choose" && <ChooseFile onChoose={choose} />}
        {step.name === "reading" && <Spinner title={`Reading ${step.fileName}…`} hint="This takes a few seconds." />}
        {step.name === "file-problem" && (
          <div role="alert" className="panel-warn flex flex-col gap-2">
            <h1 className="text-[17px] font-extrabold text-warn-600">We couldn&apos;t open that file</h1>
            <p className="text-[15px] wrap-anywhere">{step.message}</p>
            <button type="button" onClick={reset} className="btn mt-1 self-start bg-accent-500 text-on-accent">
              Choose another file
            </button>
          </div>
        )}
        {step.name === "match" && file && (
          <MatchColumns file={file} match={match} guessed={guessed} problem={problem} onChange={(key, column) => setMatch({ ...match, [key]: column })} onNext={check} />
        )}
        {step.name === "checking" && <Spinner title="Checking your list…" hint="Looking for missing details and people you already have." />}
        {step.name === "preview" && (
          <Preview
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

function ChooseFile({ onChoose }: { onChoose: (file: File | undefined) => void }) {
  const input = useRef<HTMLInputElement>(null);
  return (
    <>
      <h1 className="look-title">Import clients</h1>
      <p className="look-body -mt-2 text-ink-2">Bring in your list from Excel, Google Sheets or a CSV file. The first row should name the columns, like this:</p>
      <div className="flex flex-col gap-4">
        <table className="look-body num w-full table-fixed overflow-hidden rounded-xl bg-surface text-left outline-[1.5px] -outline-offset-1 outline-line">
          <caption className="sr-only">An example spreadsheet</caption>
          <thead className="bg-accent-50 text-accent-700">
            <tr>
              <th scope="col" className="px-4 py-2.5 font-extrabold">
                Name
              </th>
              <th scope="col" className="px-4 py-2.5 font-extrabold">
                Phone
              </th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td className="px-4 pt-2.5 pb-1">Chidi Okafor</td>
              <td className="px-4 pt-2.5 pb-1">0803 123 4567</td>
            </tr>
            <tr>
              <td className="px-4 pt-1 pb-2.5">Amaka Nwosu</td>
              <td className="px-4 pt-1 pb-2.5">0805 444 5566</td>
            </tr>
          </tbody>
        </table>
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
        <button type="button" onClick={() => input.current?.click()} className="pill pill-main pill-big mt-1">
          Choose a spreadsheet
        </button>
        <p className="small num -mt-1 text-center font-semibold text-ink-2">.xlsx or .csv, up to 2,000 rows</p>
      </div>
    </>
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
              <span className={`small font-bold ${missing ? "text-warn-600" : auto ? "text-accent-700" : "text-ink-2"}`}>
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
        <p role="alert" className="text-sm font-semibold text-warn-600">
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
  ready: { dot: "bg-(--dot-paid)", text: "text-accent-700" },
  problem: { dot: "bg-(--dot-waiting)", text: "text-warn-600" },
  duplicate: { dot: "bg-(--dot-lead)", text: "text-gold-700" },
};
const ROWS_AT_ONCE = 100;

type PreviewProps = {
  rows: CheckedRow[];
  addAnyway: ReadonlySet<number>;
  problem: string | null;
  onDecide: (row: number, add: boolean) => void;
  onImport: (count: number) => void;
};

function Preview({ rows, addAnyway, problem, onDecide, onImport }: PreviewProps) {
  const [onlyLook, setOnlyLook] = useState(false);
  const [limit, setLimit] = useState(ROWS_AT_ONCE);
  const count = (kind: CheckedRow["kind"]) => rows.filter((r) => r.kind === kind).length;
  const [ready, problems, duplicates] = [count("ready"), count("problem"), count("duplicate")];
  const total = ready + rows.filter((r) => r.kind === "duplicate" && addAnyway.has(r.row)).length;
  const shown = onlyLook ? rows.filter((r) => r.kind !== "ready") : rows;

  return (
    <>
      <h1 className="look-title">Check before importing</h1>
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
        <p role="alert" className="panel-warn text-[15px] font-semibold text-warn-600">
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
                      className="pill aria-pressed:border-transparent aria-pressed:bg-accent-50 aria-pressed:text-accent-700"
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
        {added > 0 && <ShopDrawing celebrate />}
        <h1 className="num mt-1 text-[26px] leading-[1.15] font-black tracking-[-0.3px]">{clients(added)} added</h1>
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
