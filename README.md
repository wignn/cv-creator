# CV Creator

CV Creator is an Agent Skill for writing, reviewing, and tailoring professional CVs in English or Indonesian. It imports text, text-based PDFs, and DOCX files, then exports an approved draft as a searchable PDF and an editable Word document. Document import and export run locally.

Choose from **ATS Classic** for job portals, **Tech & Engineering** for technical roles, **Corporate & Operations** for business roles, and **Creative Portfolio** for selected work and short case studies. ATS Classic uses a single-column layout. Choose A4 for general applications or US Legal to match the reference layout. A readable layout does not guarantee how a particular applicant tracking system will process a CV.

## Quick start

**Requirements:** your agent CLI and [Node.js](https://nodejs.org/) 22.13+ (22.x) or 24.x for document import and export. GitHub MCP is optional. Claude Code and Codex may use Git behind the scenes, but you do not need to run `git clone`, `npm install`, or a build.

Install from the prebuilt [`install` branch](https://github.com/wignn/cv-creator/tree/install), not from `main`, which contains the source. If the branch is not yet available, the packages have not been published; see [Build and publish](#build-and-publish) for the maintainer workflow.

### Claude Code: add the marketplace, then install the plugin

Start Claude Code from the cloned directory and run:

```text
/plugin marketplace add https://github.com/wignn/cv-creator.git#install
/plugin install cv-creator@cv-creator-marketplace
```

Or use the equivalent commands from your terminal:

```sh
claude plugin marketplace add "https://github.com/wignn/cv-creator.git#install"
claude plugin install cv-creator@cv-creator-marketplace
```

Start a new Claude Code session and run `/cv-creator:cv-creator`. To validate the package without installing it, run `claude plugin validate --strict ./dist/claude`.

### Antigravity CLI (`agy`): install the plugin

```sh
agy plugin validate --strict ./dist/agy
agy plugin install ./dist/agy
agy plugin list
```

Start a new Antigravity session and select `cv-creator` from the skill menu or ask the agent to use it.

### Codex CLI: add the marketplace, then install the plugin

```sh
codex plugin marketplace add ./dist/codex
codex plugin add cv-creator@cv-creator-local
```

Start a new Codex session and select the skill through `/skills` or the `$` picker.

### OpenCode, OpenCode 2, and other Agent Skills hosts

Use the portable package instead of a native plugin. The following command installs into the project where you want to use the skill, which can be different from the cloned repository. Replace `<path-to-project>` with an existing directory:

```sh
node dist/portable/install.mjs install --target opencode --scope project --root "<path-to-project>" --apply
```

Use `--target opencode2` for `opencode2`. Start the agent in the target project and ask it to use `cv-creator`. OpenCode discovery and activation have not been tested in a live session. Gemini CLI and local VS Code Copilot sessions are additional portable targets, not verified integrations.

## Portable installation options

The build also creates `dist/cv-creator-0.1.0.zip` and its SHA-256 checksum. If you extract this **generated** ZIP, use `node install.mjs` instead of `node dist/portable/install.mjs` in the examples below. To see the destinations without changing any files, omit `--apply`:

```sh
node dist/portable/install.mjs install --target all --scope project --root "<path-to-project>"
node dist/portable/install.mjs install --target all --scope project --root "<path-to-project>" --apply
```

Use `--scope user` without `--root` to install under your home directory. `--target all` installs two copies, under `.claude/skills/cv-creator` and `.agents/skills/cv-creator`. Hosts that share `.agents/skills` can see the same copy. Choose either the native or portable route for each host to avoid duplicate skills. For manual installation, copy the entire generated `dist/portable/skills/cv-creator` folder, including its dependencies, into the skill directory your host reads.

For portable installs, replace `install` with `doctor`, `update`, or `uninstall`, using the same target and scope. Updates and uninstalls need `--apply`. The installer refuses to overwrite unmanaged or locally modified copies. A failed transaction that reports `RECOVERY_REQUIRED` needs manual recovery: inspect the journal and backups under `.cv-creator/installer/` before retrying. Keep your CVs outside the installation directory.

## Create a CV

After loading the skill, try:

> Create a one-page English CV for a Backend Developer role. Use the experience I provide and prioritize work relevant to the job description. Use the GitHub repositories I specify only as project references. Keep source links out of the CV, show me the draft, and wait for approval before exporting PDF and DOCX.

**GitHub MCP is optional.** Use your host's read-only GitHub connector, or paste a README excerpt or project description. GitHub and portfolio URLs help identify relevant projects; the CV includes confirmed project descriptions and personal contributions, not the URLs or hyperlinks. Private repositories require specific permission to read and separate approval for any wording used in the CV. The skill does not write to GitHub or run repository code. The local exporter makes no network calls; the AI host may still process conversation text according to its settings.

### Export without an AI session

From the cloned repository, after building:

```sh
mkdir cv-output
node dist/portable/skills/cv-creator/scripts/cv.mjs preview examples/backend-id.json
node dist/portable/skills/cv-creator/scripts/cv.mjs export examples/backend-id.json cv-output cv-backend-v01
node dist/portable/skills/cv-creator/scripts/cv.mjs check cv-output/cv-backend-v01.pdf
```

The example uses synthetic data. Replace it with your approved draft JSON when you are ready. See the [input format and export guide](skills/cv-creator/references/export.md). The exporter will not overwrite existing files. PDF export requires characters covered by the bundled font; Word pagination may vary by application and installed fonts.

## Tests and license

Run `npm test` to check portable installation, data validation, PDF and DOCX export, and reference-link filtering. Native installation was tested on Windows in temporary profiles for Claude Code, Antigravity, and Codex. Live GitHub MCP and end-to-end model sessions were not tested. See [LICENSE](LICENSE) for the repository's license terms.
