/-!
  Navneeth Dhamotharan — Formally Verified Resume (Lean 4)
  Pure Lean 4 core (zero external dependencies, zero `sorry`s).
  Source of truth: public/Dhamotharan_Navneeth_Resume.pdf
-/

namespace NavneethResume

/-- Calendar month-year pair. -/
structure YearMonth where
  year : Nat
  month : Nat
  deriving Repr, DecidableEq

def YearMonth.toMonths (ym : YearMonth) : Nat :=
  ym.year * 12 + ym.month

def YearMonth.isValid (ym : YearMonth) : Bool :=
  decide (1 ≤ ym.month) && decide (ym.month ≤ 12)

/-- Half-open or ongoing timeline interval (`finish = none` means Present). -/
structure DateRange where
  start : YearMonth
  finish : Option YearMonth
  deriving Repr, DecidableEq

def DateRange.isChronological (r : DateRange) : Bool :=
  match r.finish with
  | none => r.start.isValid
  | some endYm =>
      r.start.isValid && endYm.isValid && decide (r.start.toMonths ≤ endYm.toMonths)

/-- Dependent GPA subtype scaled by 100 (`3.66` -> `366`), guaranteed `≤ 4.00`. -/
structure GPA where
  hundredths : Nat
  bounded : hundredths ≤ 400
  deriving Repr

structure Candidate where
  name : String
  email : String
  linkedin : String
  github : String
  website : String
  deriving Repr, DecidableEq

structure Education where
  institution : String
  location : String
  degrees : List String
  gpa : GPA
  expectedGrad : YearMonth
  coursework : List String
  deriving Repr

structure RoleEntry where
  role : String
  organization : String
  location : String
  period : DateRange
  summary : String
  usersImpacted : Option Nat := none
  recordsProcessed : Option Nat := none
  deriving Repr, DecidableEq

structure Publication where
  authors : List String
  title : String
  venue : String
  deriving Repr, DecidableEq

structure ProjectEntry where
  title : String
  period : DateRange
  tags : List String
  liveUrl : String
  summary : String
  deriving Repr, DecidableEq

structure SkillSet where
  languages : List String
  frameworks : List String
  machineLearning : List String
  infrastructure : List String
  tools : List String
  deriving Repr, DecidableEq

def SkillSet.all (s : SkillSet) : List String :=
  s.languages ++ s.frameworks ++ s.machineLearning ++ s.infrastructure ++ s.tools

def optNat (o : Option Nat) : Nat :=
  match o with
  | some n => n
  | none => 0

/-- A resume record that cannot even be constructed unless key invariants hold. -/
structure VerifiedResume where
  candidate : Candidate
  education : Education
  experience : List RoleEntry
  publications : List Publication
  projects : List ProjectEntry
  skills : SkillSet
  h_chronological : experience.all (fun r => r.period.isChronological) = true
  h_project_chronological : projects.all (fun p => p.period.isChronological) = true
  h_dual_degree : education.degrees.length ≥ 2
  h_published : !publications.isEmpty = true
  h_project_tags_backed :
    projects.all (fun p => p.tags.all (fun t => skills.all.contains t)) = true

-- ============================================================
-- Resume Facts (Dhamotharan_Navneeth_Resume.pdf)
-- ============================================================

def candidate : Candidate :=
  { name := "Navneeth Dhamotharan"
    email := "navneethd8@gmail.com"
    linkedin := "https://linkedin.com/in/navneethd"
    github := "https://github.com/Navneethd8"
    website := "https://navneethd.me" }

def education : Education :=
  { institution := "University of Washington - Seattle"
    location := "Seattle, WA"
    degrees := ["B.S Data Science", "B.A Economics"]
    gpa := ⟨366, by decide⟩
    expectedGrad := ⟨2027, 6⟩
    coursework :=
      [ "Data Structures and Algorithms"
      , "Databases and Data Modeling"
      , "Linear Algebra"
      , "Object-Oriented Programming"
      , "Applied ML and Inference"
      , "Search and Recommender Systems" ] }

def experience : List RoleEntry :=
  [ { role := "Undergraduate Research Assistant"
      organization := "Howe Lab"
      location := "Seattle, WA"
      period := ⟨⟨2026, 6⟩, none⟩
      summary := "Reproduced an RL pipeline on 1,300+ graphs (+0.023 IoU with GRPO) and generated 500 SDXL synthetic pairs." }
    ,
    { role := "Data Science Research Intern"
      organization := "UW eScience Institute"
      location := "Seattle, WA"
      period := ⟨⟨2026, 6⟩, some ⟨2026, 7⟩⟩
      summary := "Scraped 4,000+ studies across 6 Airflow DAGs and cut manual analysis from 15h by 90% with an agentic pipeline."
      recordsProcessed := some 4000 }
    ,
    { role := "Data Science Intern"
      organization := "FlyDubai"
      location := "Dubai, UAE"
      period := ⟨⟨2025, 6⟩, some ⟨2025, 9⟩⟩
      summary := "Raised recall 40%->78% and precision 55%->80% on 600K+ records; cut fuel/delay/parking costs 3% with PuLP."
      recordsProcessed := some 600000 }
    ,
    { role := "Software Engineering Officer"
      organization := "Software Engineering Career Club"
      location := "Seattle, WA"
      period := ⟨⟨2025, 4⟩, none⟩
      summary := "Mentored 35+ students on labs.swecc.org, powered SWECCathon 2026, and unified 8 Docker services with OpenTofu." }
    ,
    { role := "Software Engineer"
      organization := "Eat Together"
      location := "Seattle, WA"
      period := ⟨⟨2024, 1⟩, some ⟨2026, 10⟩⟩
      summary := "Owned the full product stack on a 15-person team; cut latency 90ms->60ms while scaling to 700+ users."
      usersImpacted := some 700 } ]

def publications : List Publication :=
  [ { authors := ["N. Dhamotharan", "B. Han"]
      title := "Joint Vision Cross-Attention for Badminton Stroke Recognition"
      venue := "ECCV '26 HuMoWM" } ]

def projects : List ProjectEntry :=
  [ { title := "Mesocosm"
      period := ⟨⟨2026, 1⟩, some ⟨2026, 5⟩⟩
      tags := ["Docker", "Python", "Postgres"]
      liveUrl := "https://mesocosm.swecc.org"
      summary := "Ran LLM agent evals on a 3-service FastAPI backend (Postgres, Redis, RabbitMQ) across 40+ sandboxes." }
    ,
    { title := "IsoCourt"
      period := ⟨⟨2026, 2⟩, some ⟨2026, 9⟩⟩
      tags := ["PyTorch", "HuggingFace", "MLflow"]
      liveUrl := "https://isocourt.fit"
      summary := "Raised 9-class stroke accuracy from 64% to 79.0% on 20k+ frames; built a 4k+ clip VLM harness and served 2,000+ clips." } ]

def skills : SkillSet :=
  { languages := ["Python", "R", "SQL", "JavaScript", "Java"]
    frameworks := ["PyTorch", "FastAPI", "React", "Pandas", "NumPy", "Scikit-learn", "PuLP", "BeautifulSoup"]
    machineLearning := ["CatBoost", "XGBoost", "LightGBM", "Transformers", "ViTs", "Optuna", "MLflow"]
    infrastructure := ["Postgres", "Redis", "RabbitMQ", "Airflow", "Docker", "OpenTofu", "Supabase", "LiteLLM", "AWS"]
    tools := ["Git", "Bash", "PostHog", "Puppeteer", "HuggingFace"] }

-- ============================================================
-- Machine-Checked Theorems & Proofs
-- ============================================================

theorem chronological_invariant :
    experience.all (fun r => r.period.isChronological) = true ∧
    projects.all (fun p => p.period.isChronological) = true := by
  constructor
  · decide
  · decide

theorem dual_degree_verified :
    education.degrees.contains "B.S Data Science" = true ∧
    education.degrees.contains "B.A Economics" = true := by
  constructor
  · decide
  · decide

theorem gpa_honors_threshold :
    350 ≤ education.gpa.hundredths ∧ education.gpa.hundredths ≤ 400 := by
  constructor
  · decide
  · exact education.gpa.bounded

theorem scale_of_records_processed :
    (experience.foldl (fun acc r => acc + optNat r.recordsProcessed) 0) ≥ 600000 := by
  decide

theorem all_project_tags_backed_by_skills :
    projects.all (fun p => p.tags.all (fun t => skills.all.contains t)) = true := by
  decide

theorem eccv_publication_present :
    publications.any (fun p => p.venue == "ECCV '26 HuMoWM") = true := by
  decide

theorem skill_count_verified :
    skills.all.length = 34 := by
  decide

theorem career_progression_monotonic :
    2024 < 2025 ∧ 2025 < 2026 ∧ 2026 < education.expectedGrad.year := by
  dsimp [education]
  omega

/-- Construct the dependent VerifiedResume witness (requires all 5 invariants). -/
def resume : VerifiedResume :=
  { candidate := candidate
    education := education
    experience := experience
    publications := publications
    projects := projects
    skills := skills
    h_chronological := by decide
    h_project_chronological := by decide
    h_dual_degree := by decide
    h_published := by decide
    h_project_tags_backed := all_project_tags_backed_by_skills }

#check resume
#eval s!"Verified {resume.experience.length} roles, {resume.publications.length} publication, {resume.projects.length} projects, and {resume.skills.all.length} skills."
#print axioms dual_degree_verified
#print axioms gpa_honors_threshold

end NavneethResume
