# scripts – Documentation

## 1. Folder Overview
The `scripts/` folder contains cross-platform PowerShell (`.ps1`) and Bash (`.sh`) **developer tooling, repository search helpers, and GSD methodology validation scripts**. These scripts support the workspace workflow/documentation framework and do **not** run inside the Next.js ClinicOCR production runtime.

---

## 2. Files Explanation

### validate-all.ps1 / validate-all.sh

**Purpose:**
Master validation runner that executes all 5 workspace validators (`validate-workflows`, `validate-skills`, `validate-agents`, `validate-templates`, `validate-encoding`) sequentially and prints a pass/fail summary.

**Why is it needed?**
Gives developers one single command to verify all workflow commands, subagent definitions, skill files, templates, and PowerShell BOM encodings before committing changes.

**How does it work?**
Iterates through each validator script using `Invoke-Validator` (PowerShell) or direct subshell execution (Bash), increments `$TotalErrors` / `total_errors` on non-zero exit codes or missing files, and exits `0` only if all 5 pass.

**Important Functions / Variables:**
- `Invoke-Validator($Label, $Script)` (`.ps1`): Verifies script existence, resets `$global:LASTEXITCODE`, executes script safely inside `try/catch`, and returns boolean pass/fail.
- `$TotalErrors` / `total_errors`: Tracks count of failing validator suites.

**Inputs and Outputs:**
- **Inputs:** None (reads `.agent/workflows/`, `.agents/skills/`, `.agents/agents/`, `.gsd/templates/`, and `scripts/*.ps1` via child scripts).
- **Outputs:** Console checklist report and exit code `0` (all passed) or `1` (`>=1` failed).

**Dependencies:** All sibling `validate-*.ps1` / `validate-*.sh` scripts.
**Integration:** Standalone workspace health-check CLI utility (`./scripts/validate-all.ps1` or `./scripts/validate-all.sh`).
**Execution Flow:** Execute workflow check → skill check → subagent check → template check → script encoding check → print summary and return aggregated exit code.

---

### validate-workflows.ps1 / validate-workflows.sh

**Purpose:**
Validates every Markdown workflow file in `.agent/workflows/*.md`.

**Why is it needed?**
Ensures slash-command workflow prompts remain parseable and self-describing.

**How does it work?**
Scans `.agent/workflows/*.md`, treats missing YAML frontmatter (`^---`) or missing `description:` field as errors, and flags missing `<process>` tags as warnings.

**Inputs and Outputs:**
- **Inputs:** `.agent/workflows/*.md`
- **Outputs:** Per-file validation summary; exit `0` when error count is `0`, `1` otherwise.

**Dependencies:** Built-in PowerShell/POSIX text utilities (`Get-Content` / `head`, `grep`).
**Integration:** Invoked by `validate-all` or directly.
**Execution Flow:** Iterate `.agent/workflows/*.md` → verify frontmatter & `description:` → warn if `<process>` missing → exit based on `$ErrorCount`.

---

### validate-skills.ps1 / validate-skills.sh

**Purpose:**
Validates every skill directory inside `.agents/skills/`.

**Why is it needed?**
Ensures Antigravity/GSD agent skills retain valid `SKILL.md` metadata before agents load them.

**How does it work?**
Checks each subdirectory in `.agents/skills/` for a `SKILL.md` file carrying YAML frontmatter (`^---`), a `name:` field, and a `description:` field.

**Inputs and Outputs:**
- **Inputs:** Subdirectories under `.agents/skills/`
- **Outputs:** Per-skill pass/fail output and exit code `0` / `1`.

**Dependencies:** Standard shell / PowerShell file utilities.
**Integration:** Called by `validate-all`.
**Execution Flow:** Enumerate `.agents/skills/*` → check `SKILL.md` presence → inspect frontmatter headers → print counts and exit.

---

### validate-agents.ps1 / validate-agents.sh

**Purpose:**
Validates subagent Markdown specifications in `.agents/agents/*.md`.

**Why is it needed?**
Misspelled tool identifiers or omitted `tools:` lists can cause invoked subagents to hang. This validator enforces exact alignment with known Antigravity tool names and existing skill paths.

**How does it work?**
Checks frontmatter fields (`name`, `description`, `subagent: true`), confirms `name:` matches the filename, extracts declared `tools:` items and verifies each against `$knownTools` (or `browser_*`), checks every referenced `skills/<name>` exists under `.agents/`, and warns if a `Return Contract` section is absent.

**Inputs and Outputs:**
- **Inputs:** `.agents/agents/*.md` and `.agents/skills/*/SKILL.md`
- **Outputs:** Validation checklist with error count; exits `0` or `1`.

**Dependencies:** Built-in regex/text matching; validates references against `.agents/skills/`.
**Integration:** Called by `validate-all`.
**Execution Flow:** Read each `.md` in `.agents/agents/` → verify frontmatter & filename match → validate declared tool list & skill references → warn on missing Return Contract → exit.

---

### validate-templates.ps1 / validate-templates.sh

**Purpose:**
Validates GSD documentation templates in `.gsd/templates/*.md`.

**Why is it needed?**
Prevents accidental truncation or malformed markdown templates across `.gsd/templates/`.

**How does it work?**
Verifies each `.md` file begins with a `# ` top-level title heading (error if missing), and issues warnings if `"Last updated"` marker is absent or file length is under 200 characters.

**Inputs and Outputs:**
- **Inputs:** `.gsd/templates/*.md`
- **Outputs:** Per-template validation status and exit code `0` / `1`.

**Dependencies:** Standard shell / PowerShell file utilities.
**Integration:** Called by `validate-all`.
**Execution Flow:** Scan `.gsd/templates/*.md` → check `# ` heading → check metadata marker & minimum length → exit `0` when error count is `0`.

---

### validate-encoding.ps1 / validate-encoding.sh

**Purpose:**
Verifies every `scripts/*.ps1` file parses cleanly and includes a UTF-8 BOM (`0xEF 0xBB 0xBF`) whenever non-ASCII characters (like emojis or box-drawing glyphs) are present.

**Why is it needed?**
Windows PowerShell 5.1 reads `.ps1` files without a UTF-8 BOM using the system ANSI codepage, causing cryptic syntax failures on UTF-8 symbols.

**How does it work?**
Reads raw file bytes to detect non-ASCII bytes (`> 127`) alongside the 3-byte UTF-8 BOM header. On Windows (`validate-encoding.ps1`), also runs `System.Management.Automation.Language.Parser::ParseFile` without executing the script.

**Inputs and Outputs:**
- **Inputs:** All `*.ps1` files inside `scripts/`.
- **Outputs:** Encoding and parse validation log; exit `0` or `1`.

**Dependencies:** `.NET` PowerShell Language Parser (`validate-encoding.ps1`); `tr`/`od`/`head` (`validate-encoding.sh`).
**Integration:** Called by `validate-all`.
**Execution Flow:** Enumerate `*.ps1` → inspect byte stream for BOM vs bytes > 127 → parse AST in `.ps1` mode → exit `0` if clean.

---

### search_repo.ps1 / search_repo.sh

**Purpose:**
Fast cross-platform codebase regex search wrapper (`rg` with automatic fallback to PowerShell `Select-String` or POSIX `grep`).

**Why is it needed?**
Provides consistent CLI search across developer machines regardless of whether `ripgrep` (`rg`) is installed.

**How does it work?**
Accepts a required `Pattern`, optional `Path` (default `.`), optional file extension filter (`-FileType` / `--type`), and `-CaseSensitive`. Uses `rg` if available on `PATH`; otherwise runs `Get-ChildItem | Select-String` (`.ps1`) or `grep -rn` (`.sh`).

**Inputs and Outputs:**
- **Inputs:** Positional search pattern, target directory path, optional extension filter, case-sensitivity flag.
- **Outputs:** Colorized `file:line:content` matches on stdout (`exit 1` on error in PowerShell, `0` on clean completion).

**Dependencies:** Optional `rg` (`ripgrep`), otherwise native PowerShell / `grep`.
**Integration:** Referenced by workspace search helpers and `setup_search`.
**Execution Flow:** Parse CLI args → check `rg` availability → run `rg` or fallback recursive search → print results.

---

### setup_search.ps1 / setup_search.sh

**Purpose:**
Diagnostic utility checking whether `ripgrep` (`rg`) and `fd` are installed and printing OS-appropriate installation commands if missing.

**Why is it needed?**
Helps developers quickly enable faster search tools while reassuring them that fallback tools (`Select-String` / `grep`) already work.

**How does it work?**
Probes `rg --version` and `fd --version` (or `fdfind`), checks `winget` / `choco` / `scoop` on Windows or `brew` / `apt` / `dnf` / `pacman` on macOS/Linux, and prints tailored install instructions.

**Inputs and Outputs:**
- **Inputs:** None (inspects system `PATH` and OS package managers).
- **Outputs:** Diagnostic terminal banner and installation guidance.

**Dependencies:** Standard shell utilities.
**Integration:** Standalone setup check script complementing `search_repo`.
**Execution Flow:** Check `rg` → Check `fd` → Report ready status or inspect package managers and print install commands.
