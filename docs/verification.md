# Verification: CV Creator 0.1.0

Local test environment: Windows, Node 24.19.0. Real account settings were not modified. Native tests used temporary profiles; no authentication flow or model request was needed for installation.

| Target | Local evidence | Not verified |
|---|---|---|
| Claude Code 2.1.352 | `plugin validate --strict` discovers `cv-creator:cv-creator`. `plugin marketplace add`, `plugin install` and `plugin list` identify the enabled plugin in a temporary `CLAUDE_CONFIG_DIR` | Live slash invocation and model conversation |
| Codex CLI 0.163.0 | `plugin marketplace add`, `plugin add` and `plugin list` in a temporary `CODEX_HOME`. Cache contained the skill and PDF dependencies. CLI warned it would not add helper aliases under the temporary profile | `$cv-creator` invocation and model conversation |
| Antigravity CLI 1.6.0 | `plugin validate --strict`, `plugin install`, and `plugin list --json` in a fresh redirected home. Listed one installed skill, `cv-creator` | Live model conversation |
| OpenCode / `opencode2` v2.1.0 | Documented `.agents/skills` layout. Portable installer creates the matching path. The OpenCode API probe did not list skills | Host discovery and activation |
| Gemini CLI, VS Code Copilot, other hosts | Portable folder layout only | Install and activation in those hosts |
| GitHub MCP | Read-only paths and approval policy exercised with synthetic inputs; no connector required by export | Live connector and permission test |
| macOS, Linux, Node 22 | Compatibility targets, not tested here | Install, execution and rendering |

## Documents

- Structural tests: all four templates in Indonesian and English with short and long synthetic profiles. They generate and reopen 16 PDF/DOCX pairs; hidden link and metadata fixtures are rejected. These are not recruiter ATS results.
- Visual: one synthetic Legal-size ATS Classic PDF rendered with Windows.Data.Pdf and inspected. The name/contact header, single column, section order, rules and bullets were readable and did not overlap. Other templates, long pages and DOCX have not been visually inspected in Word or LibreOffice.
- Skill behavior: a synthetic deadline scenario without the skill copied the reference URL and an unverified user count. A fresh evaluator reading the skill kept both out of the CV draft and requested evidence and confirmation. This was not a live host or MCP test.
- Installer: clean installation, same-version reinstall, changed-payload update, shared uninstall, conflict refusal, and offline export from a copied portable package installed in a temporary workspace. Interrupted updates can leave a journal and backups; recovery is manual in this version.
- Profile revisions and tailoring are conversation-based in this version. The local JSON contract represents an approved draft; it does not compare a profile revision across sessions. `check` verifies the supported text, links and metadata surfaces, not arbitrary embedded content or provenance.
