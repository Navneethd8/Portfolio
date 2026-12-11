import fs from "fs";
import path from "path";

export interface LeanGoalState {
  caseName?: string;
  hypotheses: { name: string; type: string }[];
  target: string;
}

export interface LeanInfoAnnotation {
  line: number;
  kind: "theorem" | "tactic" | "goals_accomplished" | "type" | "message" | "structure";
  title: string;
  summary?: string;
  expectedType?: string;
  goals?: LeanGoalState[];
  messages?: string[];
}

export interface LeanQuickJump {
  id: string;
  label: string;
  line: number;
  kind: "structure" | "theorem" | "def" | "command";
}

export interface LeanResumeData {
  source: string;
  lines: string[];
  leanWebUrl: string;
  annotationsByLine: Record<number, LeanInfoAnnotation>;
  quickJumps: LeanQuickJump[];
  messages: { line: number; text: string; kind: "info" | "check" | "axioms" }[];
  theoremCount: number;
}

function findLine(lines: string[], needle: string, afterLine = 1): number {
  for (let i = Math.max(0, afterLine - 1); i < lines.length; i++) {
    if (lines[i].includes(needle)) {
      return i + 1;
    }
  }
  return 1;
}

function findBlockEnd(lines: string[], startLine: number): number {
  for (let i = startLine; i < lines.length; i++) {
    if (lines[i].trim() === "") {
      return i;
    }
  }
  return lines.length;
}

export function getLeanResumeData(): LeanResumeData {
  const filePath = path.join(process.cwd(), "public", "Resume.lean");
  const source = fs.readFileSync(filePath, "utf8");
  const lines = source.split(/\r?\n/);

  const leanWebUrl = `https://live.lean-lang.org/#code=${encodeURIComponent(source)}`;

  const gpaLine = findLine(lines, "structure GPA where");
  const verifiedLine = findLine(lines, "structure VerifiedResume where");
  const eduLine = findLine(lines, "def education : Education :=");
  const expLine = findLine(lines, "def experience : List RoleEntry :=");
  const pubLine = findLine(lines, "def publications : List Publication :=");
  const projLine = findLine(lines, "def projects : List ProjectEntry :=");
  const skillsLine = findLine(lines, "def skills : SkillSet :=");

  const thmChronLine = findLine(lines, "theorem chronological_invariant :");
  const thmChronByLine = findLine(lines, "constructor", thmChronLine);
  const thmChronDot1 = findLine(lines, "· decide", thmChronByLine);
  const thmChronDot2 = findLine(lines, "· decide", thmChronDot1 + 1);

  const thmDualLine = findLine(lines, "theorem dual_degree_verified :");
  const thmDualByLine = findLine(lines, "constructor", thmDualLine);
  const thmDualDot1 = findLine(lines, "· decide", thmDualByLine);
  const thmDualDot2 = findLine(lines, "· decide", thmDualDot1 + 1);

  const thmGpaLine = findLine(lines, "theorem gpa_honors_threshold :");
  const thmGpaByLine = findLine(lines, "constructor", thmGpaLine);
  const thmGpaDot1 = findLine(lines, "· decide", thmGpaByLine);
  const thmGpaDot2 = findLine(lines, "· exact education.gpa.bounded", thmGpaDot1);

  const thmScaleLine = findLine(lines, "theorem scale_of_records_processed :");
  const thmTagsLine = findLine(lines, "theorem all_project_tags_backed_by_skills :");
  const thmPubLine = findLine(lines, "theorem eccv_publication_present :");
  const thmSkillCountLine = findLine(lines, "theorem skill_count_verified :");

  const thmCareerLine = findLine(lines, "theorem career_progression_monotonic :");
  const thmCareerDsimpLine = findLine(lines, "dsimp [education]", thmCareerLine);
  const thmCareerOmegaLine = findLine(lines, "omega", thmCareerDsimpLine);

  const defResumeLine = findLine(lines, "def resume : VerifiedResume :=");
  const checkResumeLine = findLine(lines, "#check resume");
  const evalLine = findLine(lines, '#eval s!"Verified');
  const axiomsDualLine = findLine(lines, "#print axioms dual_degree_verified");
  const axiomsGpaLine = findLine(lines, "#print axioms gpa_honors_threshold");

  const annotations: LeanInfoAnnotation[] = [
    {
      line: gpaLine,
      kind: "structure",
      title: "NavneethResume.GPA : Type",
      summary:
        "Dependent subtype storing GPA in hundredths (`366` for `3.66`) paired with a proof `bounded : hundredths ≤ 400`.",
      expectedType: "structure GPA where hundredths : Nat; bounded : hundredths ≤ 400",
    },
    {
      line: verifiedLine,
      kind: "structure",
      title: "NavneethResume.VerifiedResume : Type",
      summary:
        "Dependent record bundling education, experience, publications, projects, and skills alongside 5 machine-checked invariant proofs.",
      expectedType:
        "VerifiedResume requires h_chronological, h_project_chronological, h_dual_degree, h_published, and h_project_tags_backed.",
    },
    {
      line: eduLine,
      kind: "type",
      title: "NavneethResume.education : Education",
      summary:
        "UW Seattle · B.S Data Science & B.A Economics · GPA 3.66 (`⟨366, by decide⟩`) · Expected Jun. 2027 · 6 courses.",
      expectedType: "Education",
    },
    {
      line: expLine,
      kind: "type",
      title: "NavneethResume.experience : List RoleEntry",
      summary:
        "5 roles: Howe Lab (GRPO RL), UW eScience Institute (4,000+ studies), FlyDubai (600K+ records), SWECC Officer, and Eat Together (700+ users).",
      expectedType: "List RoleEntry",
    },
    {
      line: pubLine,
      kind: "type",
      title: "NavneethResume.publications : List Publication",
      summary:
        'N. Dhamotharan, B. Han. "Joint Vision Cross-Attention for Badminton Stroke Recognition" — ECCV \'26 HuMoWM.',
      expectedType: "List Publication",
    },
    {
      line: projLine,
      kind: "type",
      title: "NavneethResume.projects : List ProjectEntry",
      summary: "Mesocosm (Jan–May 2026) and IsoCourt (Feb–Sep 2026), each with live URLs and verified skill tags.",
      expectedType: "List ProjectEntry",
    },
    {
      line: skillsLine,
      kind: "type",
      title: "NavneethResume.skills : SkillSet",
      summary: "5 languages, 8 frameworks, 7 ML, 9 infrastructure, and 5 tools (34 total skills).",
      expectedType: "SkillSet",
    },
    {
      line: thmChronLine,
      kind: "theorem",
      title: "chronological_invariant",
      summary: "Every role and project interval has valid months (1..12) and `start ≤ finish`.",
      goals: [
        {
          hypotheses: [],
          target:
            "experience.all (fun r => r.period.isChronological) = true ∧\n  projects.all (fun p => p.period.isChronological) = true",
        },
      ],
    },
    {
      line: thmChronByLine,
      kind: "tactic",
      title: "After `constructor`",
      goals: [
        {
          caseName: "left",
          hypotheses: [],
          target: "experience.all (fun r => r.period.isChronological) = true",
        },
        {
          caseName: "right",
          hypotheses: [],
          target: "projects.all (fun p => p.period.isChronological) = true",
        },
      ],
    },
    {
      line: thmChronDot1,
      kind: "tactic",
      title: "First subgoal (`case left`)",
      goals: [
        {
          caseName: "left",
          hypotheses: [],
          target: "experience.all (fun r => r.period.isChronological) = true",
        },
      ],
    },
    {
      line: thmChronDot2,
      kind: "goals_accomplished",
      title: "Goals accomplished",
      summary: "Kernel reduction confirms all 5 experience and 2 project date intervals are chronologically valid.",
      goals: [],
    },
    {
      line: thmDualLine,
      kind: "theorem",
      title: "dual_degree_verified",
      summary: "Verifies both B.S Data Science and B.A Economics are listed.",
      goals: [
        {
          hypotheses: [],
          target:
            'education.degrees.contains "B.S Data Science" = true ∧\n  education.degrees.contains "B.A Economics" = true',
        },
      ],
    },
    {
      line: thmDualByLine,
      kind: "tactic",
      title: "After `constructor`",
      summary: "Splits conjunction `∧` into two independent subgoals.",
      goals: [
        {
          caseName: "left",
          hypotheses: [],
          target: 'education.degrees.contains "B.S Data Science" = true',
        },
        {
          caseName: "right",
          hypotheses: [],
          target: 'education.degrees.contains "B.A Economics" = true',
        },
      ],
    },
    {
      line: thmDualDot1,
      kind: "tactic",
      title: "First subgoal (`case left`)",
      goals: [
        {
          caseName: "left",
          hypotheses: [],
          target: 'education.degrees.contains "B.S Data Science" = true',
        },
      ],
    },
    {
      line: thmDualDot2,
      kind: "goals_accomplished",
      title: "Goals accomplished",
      summary: "Both degree checks closed by kernel decision.",
      goals: [],
    },
    {
      line: thmGpaLine,
      kind: "theorem",
      title: "gpa_honors_threshold",
      summary:
        "Proves `3.50 ≤ GPA ≤ 4.00` using `decide` on the lower bound and the `GPA.bounded` witness on the upper bound.",
      goals: [
        {
          hypotheses: [],
          target: "350 ≤ education.gpa.hundredths ∧ education.gpa.hundredths ≤ 400",
        },
      ],
    },
    {
      line: thmGpaByLine,
      kind: "tactic",
      title: "After `constructor`",
      goals: [
        {
          caseName: "left",
          hypotheses: [],
          target: "350 ≤ education.gpa.hundredths",
        },
        {
          caseName: "right",
          hypotheses: [],
          target: "education.gpa.hundredths ≤ 400",
        },
      ],
    },
    {
      line: thmGpaDot1,
      kind: "tactic",
      title: "First subgoal (`case left`)",
      goals: [
        {
          caseName: "left",
          hypotheses: [],
          target: "350 ≤ education.gpa.hundredths",
        },
      ],
    },
    {
      line: thmGpaDot2,
      kind: "goals_accomplished",
      title: "Goals accomplished",
      summary: "`exact education.gpa.bounded` reuses the proof stored inside the `GPA` dependent subtype.",
      goals: [],
    },
    {
      line: thmScaleLine,
      kind: "theorem",
      title: "scale_of_records_processed",
      summary: "Proves cumulative processed records across roles (`4,000 + 600,000 = 604,000`) is at least `600,000`.",
      goals: [
        {
          hypotheses: [],
          target: "(experience.foldl (fun acc r => acc + optNat r.recordsProcessed) 0) ≥ 600000",
        },
      ],
    },
    {
      line: thmScaleLine + 2,
      kind: "goals_accomplished",
      title: "Goals accomplished",
      summary: "Evaluates to `604000 ≥ 600000`.",
      goals: [],
    },
    {
      line: thmTagsLine,
      kind: "theorem",
      title: "all_project_tags_backed_by_skills",
      summary:
        "Proves every tag on every project (`Docker`, `Python`, `Postgres`, `PyTorch`, `HuggingFace`, `MLflow`) appears in `skills.all`.",
      goals: [
        {
          hypotheses: [],
          target: "projects.all (fun p => p.tags.all (fun t => skills.all.contains t)) = true",
        },
      ],
    },
    {
      line: thmTagsLine + 2,
      kind: "goals_accomplished",
      title: "Goals accomplished",
      goals: [],
    },
    {
      line: thmPubLine,
      kind: "theorem",
      title: "eccv_publication_present",
      summary: "Verifies the ECCV '26 HuMoWM workshop publication is recorded.",
      goals: [
        {
          hypotheses: [],
          target: 'publications.any (fun p => p.venue == "ECCV \'26 HuMoWM") = true',
        },
      ],
    },
    {
      line: thmPubLine + 2,
      kind: "goals_accomplished",
      title: "Goals accomplished",
      goals: [],
    },
    {
      line: thmSkillCountLine,
      kind: "theorem",
      title: "skill_count_verified",
      summary: "Proves the flattened skill list contains 34 entries (5 + 8 + 7 + 9 + 5).",
      goals: [
        {
          hypotheses: [],
          target: "skills.all.length = 34",
        },
      ],
    },
    {
      line: thmSkillCountLine + 2,
      kind: "goals_accomplished",
      title: "Goals accomplished",
      goals: [],
    },
    {
      line: thmCareerLine,
      kind: "theorem",
      title: "career_progression_monotonic",
      summary: "Proves chronological year progression from 2024 through expected graduation in 2027.",
      goals: [
        {
          hypotheses: [],
          target: "2024 < 2025 ∧ 2025 < 2026 ∧ 2026 < education.expectedGrad.year",
        },
      ],
    },
    {
      line: thmCareerDsimpLine,
      kind: "tactic",
      title: "Before `dsimp [education]`",
      summary: "Unfolds `education` so `omega` sees the literal `2027`.",
      goals: [
        {
          hypotheses: [],
          target: "2024 < 2025 ∧ 2025 < 2026 ∧ 2026 < education.expectedGrad.year",
        },
      ],
    },
    {
      line: thmCareerOmegaLine,
      kind: "goals_accomplished",
      title: "After `dsimp [education]` → `omega`",
      summary: "Linear arithmetic solver closes `2024 < 2025 ∧ 2025 < 2026 ∧ 2026 < 2027`.",
      goals: [
        {
          caseName: "before omega",
          hypotheses: [],
          target: "2024 < 2025 ∧ 2025 < 2026 ∧ 2026 < 2027",
        },
      ],
    },
    {
      line: defResumeLine,
      kind: "type",
      title: "NavneethResume.resume : VerifiedResume",
      summary:
        "Constructing `resume` forces Lean's kernel to check all 5 invariant fields (`h_chronological`, `h_project_chronological`, `h_dual_degree`, `h_published`, `h_project_tags_backed`).",
      expectedType: "VerifiedResume",
    },
    {
      line: checkResumeLine,
      kind: "message",
      title: "#check resume",
      messages: ["NavneethResume.resume : VerifiedResume"],
    },
    {
      line: evalLine,
      kind: "message",
      title: "#eval summary",
      messages: [
        '"Verified 5 roles, 1 publication, 2 projects, and 34 skills."',
      ],
    },
    {
      line: axiomsDualLine,
      kind: "message",
      title: "#print axioms dual_degree_verified",
      messages: [
        "'NavneethResume.dual_degree_verified' does not depend on any axioms",
      ],
    },
    {
      line: axiomsGpaLine,
      kind: "message",
      title: "#print axioms gpa_honors_threshold",
      messages: [
        "'NavneethResume.gpa_honors_threshold' does not depend on any axioms",
      ],
    },
  ];

  const annotationsByLine: Record<number, LeanInfoAnnotation> = {};
  for (const ann of annotations) {
    annotationsByLine[ann.line] = ann;
  }

  const blockRanges: [number, LeanInfoAnnotation][] = [
    [eduLine, annotations.find((a) => a.line === eduLine)!],
    [expLine, annotations.find((a) => a.line === expLine)!],
    [pubLine, annotations.find((a) => a.line === pubLine)!],
    [projLine, annotations.find((a) => a.line === projLine)!],
    [skillsLine, annotations.find((a) => a.line === skillsLine)!],
    [defResumeLine, annotations.find((a) => a.line === defResumeLine)!],
  ];

  for (const [start, ann] of blockRanges) {
    const end = findBlockEnd(lines, start);
    for (let ln = start; ln <= end; ln++) {
      if (!annotationsByLine[ln]) {
        annotationsByLine[ln] = { ...ann, line: ln };
      }
    }
  }

  const quickJumps: LeanQuickJump[] = [
    { id: "verified-resume", label: "VerifiedResume", line: verifiedLine, kind: "structure" },
    { id: "chronological", label: "chronological_invariant", line: thmChronLine, kind: "theorem" },
    { id: "dual-degree", label: "dual_degree_verified", line: thmDualLine, kind: "theorem" },
    { id: "gpa-threshold", label: "gpa_honors_threshold", line: thmGpaLine, kind: "theorem" },
    { id: "records-scale", label: "scale_of_records_processed", line: thmScaleLine, kind: "theorem" },
    { id: "tags-backed", label: "all_project_tags_backed_by_skills", line: thmTagsLine, kind: "theorem" },
    { id: "eccv-pub", label: "eccv_publication_present", line: thmPubLine, kind: "theorem" },
    { id: "career-mono", label: "career_progression_monotonic", line: thmCareerLine, kind: "theorem" },
    { id: "resume-witness", label: "resume : VerifiedResume", line: defResumeLine, kind: "def" },
    { id: "eval-block", label: "#eval / #print axioms", line: evalLine, kind: "command" },
  ];

  const messages: LeanResumeData["messages"] = [
    { line: checkResumeLine, text: "NavneethResume.resume : VerifiedResume", kind: "check" },
    {
      line: evalLine,
      text: '"Verified 5 roles, 1 publication, 2 projects, and 34 skills."',
      kind: "info",
    },
    {
      line: axiomsDualLine,
      text: "'NavneethResume.dual_degree_verified' does not depend on any axioms",
      kind: "axioms",
    },
    {
      line: axiomsGpaLine,
      text: "'NavneethResume.gpa_honors_threshold' does not depend on any axioms",
      kind: "axioms",
    },
  ];

  return {
    source,
    lines,
    leanWebUrl,
    annotationsByLine,
    quickJumps,
    messages,
    theoremCount: 8,
  };
}
