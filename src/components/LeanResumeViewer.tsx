"use client";

import React, { useMemo, useRef, useState } from "react";
import {
  FaCheckCircle,
  FaChevronLeft,
  FaChevronRight,
  FaCopy,
  FaCheck,
  FaDownload,
  FaExternalLinkAlt,
  FaTerminal,
} from "react-icons/fa";
import type { LeanInfoAnnotation, LeanResumeData } from "@/lib/leanResume";

interface LeanResumeViewerProps {
  data: LeanResumeData;
}

type TokenKind =
  | "comment"
  | "string"
  | "keyword"
  | "tactic"
  | "command"
  | "type"
  | "operator"
  | "number"
  | "plain";

interface Token {
  text: string;
  kind: TokenKind;
}

const KEYWORDS = new Set([
  "namespace",
  "end",
  "structure",
  "inductive",
  "def",
  "theorem",
  "where",
  "by",
  "match",
  "with",
  "fun",
  "deriving",
  "true",
  "false",
  "some",
  "none",
]);

const TACTICS = new Set(["decide", "omega", "constructor", "exact", "dsimp"]);

const TYPES = new Set([
  "Nat",
  "String",
  "Bool",
  "Option",
  "List",
  "Repr",
  "DecidableEq",
  "Type",
  "YearMonth",
  "DateRange",
  "GPA",
  "Candidate",
  "Education",
  "RoleEntry",
  "Publication",
  "ProjectEntry",
  "SkillSet",
  "VerifiedResume",
]);

function tokenizeLines(lines: string[]): Token[][] {
  let inBlockComment = false;
  return lines.map((line) => {
    const tokens: Token[] = [];
    let i = 0;

    if (inBlockComment) {
      const endIdx = line.indexOf("-/");
      if (endIdx === -1) {
        return [{ text: line, kind: "comment" }];
      }
      tokens.push({ text: line.slice(0, endIdx + 2), kind: "comment" });
      i = endIdx + 2;
      inBlockComment = false;
    }

    while (i < line.length) {
      if (line.startsWith("/-", i)) {
        const endIdx = line.indexOf("-/", i + 2);
        if (endIdx === -1) {
          tokens.push({ text: line.slice(i), kind: "comment" });
          inBlockComment = true;
          break;
        }
        tokens.push({ text: line.slice(i, endIdx + 2), kind: "comment" });
        i = endIdx + 2;
        continue;
      }

      if (line.startsWith("--", i)) {
        tokens.push({ text: line.slice(i), kind: "comment" });
        break;
      }

      if (line[i] === '"') {
        let j = i + 1;
        while (j < line.length) {
          if (line[j] === "\\") {
            j += 2;
            continue;
          }
          if (line[j] === '"') {
            j++;
            break;
          }
          j++;
        }
        tokens.push({ text: line.slice(i, j), kind: "string" });
        i = j;
        continue;
      }

      if (line[i] === "#") {
        const match = /^#[A-Za-z_]+/.exec(line.slice(i));
        if (match) {
          tokens.push({ text: match[0], kind: "command" });
          i += match[0].length;
          continue;
        }
      }

      const wordMatch = /^[A-Za-z_][A-Za-z0-9_']*/.exec(line.slice(i));
      if (wordMatch) {
        const word = wordMatch[0];
        let kind: TokenKind = "plain";
        if (KEYWORDS.has(word)) kind = "keyword";
        else if (TACTICS.has(word)) kind = "tactic";
        else if (TYPES.has(word)) kind = "type";
        tokens.push({ text: word, kind });
        i += word.length;
        continue;
      }

      const numMatch = /^\d+/.exec(line.slice(i));
      if (numMatch) {
        tokens.push({ text: numMatch[0], kind: "number" });
        i += numMatch[0].length;
        continue;
      }

      const opMatch = /^(:=|=>|[≤≥∧→⟨⟩·|])/.exec(line.slice(i));
      if (opMatch) {
        tokens.push({ text: opMatch[0], kind: "operator" });
        i += opMatch[0].length;
        continue;
      }

      tokens.push({ text: line[i], kind: "plain" });
      i++;
    }

    return tokens;
  });
}

function tokenClass(kind: TokenKind): string {
  switch (kind) {
    case "comment":
      return "italic text-[var(--note-muted)]";
    case "string":
      return "text-emerald-600 dark:text-emerald-400";
    case "keyword":
      return "font-semibold text-[var(--note-accent)]";
    case "tactic":
      return "font-semibold text-amber-600 dark:text-amber-300";
    case "command":
      return "font-semibold text-purple-600 dark:text-purple-400";
    case "type":
      return "text-cyan-700 dark:text-cyan-300";
    case "operator":
      return "text-sky-600 dark:text-sky-300";
    case "number":
      return "text-orange-600 dark:text-orange-300";
    default:
      return "text-[var(--note-text)]";
  }
}

export default function LeanResumeViewer({ data }: LeanResumeViewerProps) {
  const defaultLine = data.quickJumps[1]?.line ?? 1;
  const [selectedLine, setSelectedLine] = useState<number>(defaultLine);
  const [copied, setCopied] = useState(false);
  const lineRefs = useRef<Record<number, HTMLButtonElement | null>>({});

  const tokenizedLines = useMemo(() => tokenizeLines(data.lines), [data.lines]);

  const annotatedLineNumbers = useMemo(
    () =>
      Object.keys(data.annotationsByLine)
        .map(Number)
        .sort((a, b) => a - b),
    [data.annotationsByLine],
  );

  const activeAnnotation: LeanInfoAnnotation | undefined = useMemo(() => {
    if (data.annotationsByLine[selectedLine]) {
      return data.annotationsByLine[selectedLine];
    }
    const prior = [...annotatedLineNumbers].reverse().find((ln) => ln <= selectedLine);
    return prior ? data.annotationsByLine[prior] : undefined;
  }, [selectedLine, data.annotationsByLine, annotatedLineNumbers]);

  const jumpToLine = (line: number) => {
    setSelectedLine(line);
    const el = lineRefs.current[line];
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  };

  const stepAnnotation = (direction: -1 | 1) => {
    const keyLines = data.quickJumps.map((j) => j.line);
    if (keyLines.length === 0) return;
    if (direction === 1) {
      const next = keyLines.find((ln) => ln > selectedLine) ?? keyLines[0];
      jumpToLine(next);
    } else {
      const prev = [...keyLines].reverse().find((ln) => ln < selectedLine) ?? keyLines[keyLines.length - 1];
      jumpToLine(prev);
    }
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(data.source);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-5 pb-10">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="relative text-2xl font-semibold tracking-tight text-[var(--foreground)] after:mt-2 after:block after:h-0.5 after:w-10 after:bg-[var(--accent)] after:content-['']">
            Formalized Resume (Lean 4)
          </h2>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-[var(--paragraph)]">
            My <a href="/Dhamotharan_Navneeth_Resume.pdf" target="_blank" rel="noopener noreferrer">resume</a> modeled in pure Lean 4 core with dependent invariants (chronological date ranges, bounded GPA subtype, dual-degree, publication, and skill-tag checks) and zero <code className="rounded bg-[var(--card-bg)] px-1.5 py-0.5 font-mono text-xs">sorry</code>s. Click any line or theorem to inspect its goal state, or open it live in the Lean 4 Web playground.
          </p>
        </div>
      </div>

      <div className="notes-terminal flex flex-col overflow-hidden rounded-xl border font-mono transition-colors duration-200 lg:h-[calc(100vh-175px)]">
        {/* Window Header */}
        <div className="relative flex flex-wrap items-center justify-between gap-2 border-b border-[var(--note-border)] bg-[var(--note-header)] px-4 py-2.5">
          <div className="flex items-center gap-3">
            <div className="flex space-x-2" aria-hidden>
              <div className="h-3 w-3 rounded-full bg-red-500" />
              <div className="h-3 w-3 rounded-full bg-yellow-500" />
              <div className="h-3 w-3 rounded-full bg-green-500" />
            </div>
            <span className="text-xs font-medium tracking-wide text-[var(--note-muted)]">
              <span className="hidden sm:inline">navneeth@portfolio: </span>~/Resume.lean
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 text-[0.7rem] font-medium text-emerald-600 dark:text-emerald-400">
              <FaCheckCircle aria-hidden className="text-[0.65rem]" />
              {data.theoremCount} theorems · 0 sorry
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1.5 rounded-md border border-[var(--note-border)] bg-[var(--note-bg)] px-2.5 py-1 text-[var(--note-text)] transition-colors hover:bg-[var(--note-hover)]"
            >
              {copied ? <FaCheck aria-hidden className="text-emerald-500" /> : <FaCopy aria-hidden />}
              <span>{copied ? "Copied" : "Copy"}</span>
            </button>
            <a
              href="/Resume.lean"
              download="Resume.lean"
              className="no-underline inline-flex items-center gap-1.5 rounded-md border border-[var(--note-border)] bg-[var(--note-bg)] px-2.5 py-1 text-[var(--note-text)] transition-colors hover:bg-[var(--note-hover)]"
            >
              <FaDownload aria-hidden />
              <span>.lean</span>
            </a>
            <a
              href={data.leanWebUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="no-underline inline-flex items-center gap-1.5 rounded-md bg-[var(--accent)] px-3 py-1 font-medium !text-white transition-opacity hover:opacity-90"
            >
              <span>Open in Lean 4 Web</span>
              <FaExternalLinkAlt aria-hidden className="text-[0.65rem]" />
            </a>
          </div>
        </div>

        {/* Theorem Quick-Jump Toolbar */}
        <div className="flex items-center gap-2 overflow-x-auto border-b border-[var(--note-border)] bg-[var(--note-panel)] px-4 py-2 custom-scrollbar">
          <span className="shrink-0 text-[0.7rem] font-semibold uppercase tracking-wider text-[var(--note-muted)]">
            Jump:
          </span>
          {data.quickJumps.map((item) => {
            const isNear = Math.abs(selectedLine - item.line) <= 2;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => jumpToLine(item.line)}
                className={`shrink-0 rounded-md border px-2 py-0.5 text-[0.72rem] transition-colors ${
                  isNear
                    ? "border-[var(--note-accent)] bg-[var(--note-accent-soft)] text-[var(--note-accent)]"
                    : "border-[var(--note-border)] bg-[var(--note-bg)] text-[var(--note-muted)] hover:text-[var(--note-heading)]"
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>

        {/* Main Split: Editor + Lean InfoView */}
        <div className="flex min-h-0 flex-1 flex-col lg:flex-row">
          {/* Code Pane */}
          <div
            className="min-h-[340px] flex-1 overflow-auto bg-[var(--note-bg)] py-3 custom-scrollbar lg:min-h-0 lg:w-3/5"
            role="region"
            aria-label="Resume.lean source code"
          >
            <div className="min-w-max">
              {tokenizedLines.map((tokens, idx) => {
                const lineNum = idx + 1;
                const isSelected = selectedLine === lineNum;
                const ann = data.annotationsByLine[lineNum];
                const isTheoremOrCommand =
                  ann?.kind === "theorem" || ann?.kind === "goals_accomplished" || ann?.kind === "message";

                return (
                  <button
                    key={lineNum}
                    ref={(el) => {
                      lineRefs.current[lineNum] = el;
                    }}
                    type="button"
                    onClick={() => setSelectedLine(lineNum)}
                    className={`flex w-full items-start px-3 py-0.5 text-left text-[0.78rem] leading-6 transition-colors ${
                      isSelected
                        ? "bg-[var(--note-accent-soft)]"
                        : "hover:bg-[var(--note-hover)]"
                    }`}
                  >
                    <span
                      className={`mr-3 inline-block w-8 shrink-0 select-none text-right text-[0.7rem] ${
                        isSelected ? "font-bold text-[var(--note-accent)]" : "text-[var(--note-faint)]"
                      }`}
                    >
                      {lineNum}
                    </span>
                    <span
                      className="mr-2 inline-block w-2 shrink-0 select-none text-center text-[0.7rem]"
                      aria-hidden
                    >
                      {isTheoremOrCommand ? (
                        <span className="inline-block h-1.5 w-1.5 rounded-full bg-emerald-500 align-middle" />
                      ) : null}
                    </span>
                    <span className="whitespace-pre">
                      {tokens.length === 0 ? " " : tokens.map((tok, tIdx) => (
                        <span key={tIdx} className={tokenClass(tok.kind)}>
                          {tok.text}
                        </span>
                      ))}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Lean InfoView Pane */}
          <aside
            className="flex min-h-[260px] flex-col border-t border-[var(--note-border)] bg-[var(--note-panel)] lg:min-h-0 lg:w-2/5 lg:border-l lg:border-t-0"
            aria-label="Lean InfoView"
          >
            <div className="flex items-center justify-between border-b border-[var(--note-border)] px-4 py-2.5">
              <div className="flex items-center gap-2 text-xs font-semibold text-[var(--note-heading)]">
                <FaTerminal aria-hidden className="text-[var(--note-accent)]" />
                <span>Lean InfoView</span>
                <span className="text-[var(--note-faint)]">· Ln {selectedLine}</span>
              </div>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => stepAnnotation(-1)}
                  aria-label="Previous declaration or theorem"
                  className="rounded border border-[var(--note-border)] bg-[var(--note-bg)] p-1 text-xs text-[var(--note-muted)] hover:text-[var(--note-heading)]"
                >
                  <FaChevronLeft />
                </button>
                <button
                  type="button"
                  onClick={() => stepAnnotation(1)}
                  aria-label="Next declaration or theorem"
                  className="rounded border border-[var(--note-border)] bg-[var(--note-bg)] p-1 text-xs text-[var(--note-muted)] hover:text-[var(--note-heading)]"
                >
                  <FaChevronRight />
                </button>
              </div>
            </div>

            <div className="flex-1 space-y-4 overflow-y-auto p-4 text-xs custom-scrollbar">
              {activeAnnotation ? (
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-[var(--note-heading)]">
                      {activeAnnotation.title}
                    </span>
                    <span className="rounded bg-[var(--note-code-bg)] px-2 py-0.5 text-[0.68rem] uppercase tracking-wider text-[var(--note-muted)]">
                      {activeAnnotation.kind.replace("_", " ")}
                    </span>
                  </div>

                  {activeAnnotation.summary ? (
                    <p className="font-sans text-[0.82rem] leading-relaxed text-[var(--note-text)]">
                      {activeAnnotation.summary}
                    </p>
                  ) : null}

                  {activeAnnotation.expectedType ? (
                    <div className="rounded-lg border border-[var(--note-border)] bg-[var(--note-bg)] p-3">
                      <div className="mb-1 text-[0.68rem] uppercase tracking-wider text-[var(--note-muted)]">
                        Type
                      </div>
                      <pre className="whitespace-pre-wrap text-[0.75rem] text-cyan-700 dark:text-cyan-300">
                        {activeAnnotation.expectedType}
                      </pre>
                    </div>
                  ) : null}

                  {activeAnnotation.kind === "goals_accomplished" &&
                  (!activeAnnotation.goals || activeAnnotation.goals.length === 0) ? (
                    <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-3 text-emerald-700 dark:text-emerald-300">
                      ✓ Goals accomplished
                    </div>
                  ) : null}

                  {activeAnnotation.goals && activeAnnotation.goals.length > 0 ? (
                    <div className="space-y-2.5">
                      <div className="text-[0.68rem] font-semibold uppercase tracking-wider text-[var(--note-muted)]">
                        Tactic state ({activeAnnotation.goals.length}{" "}
                        {activeAnnotation.goals.length === 1 ? "goal" : "goals"})
                      </div>
                      {activeAnnotation.goals.map((goal, gIdx) => (
                        <div
                          key={gIdx}
                          className="rounded-lg border border-[var(--note-border)] bg-[var(--note-bg)] p-3 space-y-1.5"
                        >
                          {goal.caseName ? (
                            <div className="text-[0.7rem] font-semibold text-amber-600 dark:text-amber-300">
                              case {goal.caseName}
                            </div>
                          ) : null}
                          {goal.hypotheses.map((h) => (
                            <div key={h.name} className="text-[0.74rem]">
                              <span className="text-[var(--note-accent)]">{h.name}</span>{" "}
                              <span className="text-[var(--note-muted)]">:</span>{" "}
                              <span className="text-[var(--note-text)]">{h.type}</span>
                            </div>
                          ))}
                          <div className="flex items-start gap-2 pt-0.5 text-[0.75rem]">
                            <span className="shrink-0 font-bold text-sky-600 dark:text-sky-300">
                              ⊢
                            </span>
                            <pre className="whitespace-pre-wrap text-[var(--note-heading)]">
                              {goal.target}
                            </pre>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : null}

                  {activeAnnotation.messages && activeAnnotation.messages.length > 0 ? (
                    <div className="rounded-lg border border-[var(--note-border)] bg-[var(--note-bg)] p-3 space-y-1">
                      <div className="text-[0.68rem] uppercase tracking-wider text-[var(--note-muted)]">
                        Output
                      </div>
                      {activeAnnotation.messages.map((msg, mIdx) => (
                        <pre
                          key={mIdx}
                          className="whitespace-pre-wrap text-[0.75rem] text-emerald-700 dark:text-emerald-300"
                        >
                          {msg}
                        </pre>
                      ))}
                    </div>
                  ) : null}
                </div>
              ) : (
                <p className="font-sans text-[0.82rem] text-[var(--note-muted)]">
                  Select a highlighted declaration, theorem, or tactic line in <code className="font-mono">Resume.lean</code> to inspect its type or goal state.
                </p>
              )}

              {/* All Messages / Kernel Summary */}
              <div className="border-t border-[var(--note-border)] pt-3">
                <div className="mb-2 text-[0.68rem] font-semibold uppercase tracking-wider text-[var(--note-muted)]">
                  All Messages ({data.messages.length})
                </div>
                <div className="space-y-1.5">
                  {data.messages.map((msg) => (
                    <button
                      key={`${msg.line}-${msg.text}`}
                      type="button"
                      onClick={() => jumpToLine(msg.line)}
                      className="block w-full rounded-md border border-[var(--note-border)] bg-[var(--note-bg)] px-2.5 py-2 text-left transition-colors hover:border-[var(--note-accent)]"
                    >
                      <div className="mb-0.5 text-[0.65rem] text-[var(--note-muted)]">
                        Resume.lean:{msg.line} · {msg.kind}
                      </div>
                      <div className="break-words text-[0.73rem] text-[var(--note-text)]">
                        {msg.text}
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
