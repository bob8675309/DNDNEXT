# Local Windows development workstation — setup and recovery

**Updated evidence checkpoint: 2026-12-13 Central.** The owner is migrating a working online-first development workflow, not recovering a failed site. The old PC and backups remain available; no old VS Code setup or active Blender/sprite production to migrate. Normal repository work is ready; the additional local environment is optional. Earlier setup evidence is preserved at [Dec 12 immutable runbook](https://github.com/bob8675309/DNDNEXT/blob/c712b4627b9879319eb0bb91098c6fea8bfb12dc/docs/LOCAL_WINDOWS_DEVELOPMENT.md). For ongoing engineering authority use [NEXT_CHAT_START_HERE](NEXT_CHAT_START_HERE.md) and the actual work branch's handoff. The connected workflow and approval boundaries remain unchanged.

## Verified on the owner workstation

Evidence is owner-provided terminal/browser screenshots and source inspection at main `45892492da7ffde91ef573a5c04defaa56e34043` (PR #398); not independent remote execution on the PC. Re-fetch live refs before using this snapshot.

| Capability | Observed result |
| --- | --- |
| Windows x64, editor | VS Code 1.150.0; workspace trust limited to repository; integrated PowerShell 7.7.1 works (manual user JSON workaround for terminal profile selector error) |
| Git / GitHub | Git 2.56.1.windows.2, gh 2.106.1 authenticated over HTTPS; clean main clone at the above SHA |
| Node / npm | Node 22.24.0, npm 10.9.9; npm ci completed, 390 packages added; audit reported 1 low, 3 moderate, 13 high, 3 critical (not triaged) |
| Authenticated CLIs | Vercel 69.1.0, Supabase 2.120.0 via npx, Codex signed in with ChatGPT; Copilot CLI installed (optional) |
| Extensions | Codex, GitHub Pull Requests, ESLint, Prettier, WSL, Docker/Containers, Python, PowerShell, GitLens installed; Python extension warned about environment-manager initialization, but Python 3.12.10 and pip work |
| Docker / WSL | Desktop 4.102.0, engine 29.10.1; WSL2 docker-desktop and Ubuntu installed |
| Local database | PostgreSQL 17.11 verified with local container psql; Auth healthy, Kong/REST running; loopback TCP checks on 54321 and 54322 passed |
| Browser testing | playwright-core 1.56.1, esbuild 0.25.12 in external tools directory; Chromium 141.0.7390.37 launched successfully |
| Other tools | Dropbox and Blender 5.3.1 installed; Dropbox archive sync verified for 550 manifest files; Blender installed but optional, former sprite/Blender work inactive |
| App smoke | npm run check:handoff-docs passed; ignored .env.local created from local CLI status; Next 16.1.6 started on 127.0.0.1:3000 in 3.3s; /login visibly rendered in browser |
| Still unverified | Git author identity after configuration, automated real-page Playwright check, complete external LAN isolation, signed users, Storage/Realtime, Vercel project association, independent worktrees, full functional/CI parity |

No production login, hosted schema migration, campaign data restore, hosted SQL, manual deployment, or agent change occurred during this workstation setup. A local application schema was restored as recorded below. Do not interpret the login render as end-to-end application acceptance.

## Local layout and bootstrap

Use Windows PowerShell (prefer 7) for these single-line commands; Ubuntu is separate and uses Linux syntax. Proposed paths are workstation conventions, not source contracts.

- `C:\Development\DNDNEXT`: clean main checkout; ignored .env.local uses local endpoint only.
- `C:\Development\Worktrees`: independent checked-out work branches; do not assign an existing agent branch to another writer.
- `C:\Development\Sandbox\DNDNext-Local`: persistent local development stack, not a linked cloud project.
- `C:\Development\Tools\BrowserTesting`: browser tools outside package.json and lockfile.
- `C:\Development\Assets` (Blender/Portraits/Sprites/Maps) and `Backups`: private assets/source custody outside public Git.

Fresh PC: install Git, GitHub CLI, VS Code, Node 22, PowerShell 7, Docker Desktop/WSL2, optionally Python/Blender/Dropbox. Authenticate CLI tools separately from browser logins. Never share keys or login outputs containing tokens. Use npm.cmd if script execution is restricted; no global unrestricted policy. Pin the repo lockfile; do not run npm audit fix or force changes outside an approved dependency/security task. For Git identity use the owner's confirmed GitHub no-reply address or preferred commit identity.

```powershell
Set-Location C:\Development; gh repo clone bob8675309/DNDNEXT
```
```powershell
Set-Location C:\Development\DNDNEXT; npm ci; git status; git log -1 --oneline
```

The local sandbox configuration was created separately (main has no supabase/config.toml at this checkpoint and contains historical hosted metadata). Use project_id dndnext-pc-local, db.port 54322, db.major_version 17, auth.enable_anonymous_sign_ins true, auth.email.enable_confirmations false. API port defaults to 54321. These Auth settings are local test conveniences only. Never copy them into production.

```powershell
Set-Location C:\Development\Sandbox\DNDNext-Local; npx --yes supabase@2.120.0 start -x realtime,storage-api,imgproxy,mailpit,postgres-meta,studio,edge-runtime,logflare,vector,supavisor | Out-Null
```

This is the reduced stack used for the initial smoke; do not treat omitted services as installed functional contracts. The established signed CI workflows create their own disposable project and test data; never run a destructive fixture against the persistent sandbox or bypass CI-only guards. Separate project IDs, ports, data, and temporary tools are required for concurrent local stacks.

## Network isolation — open for persistent sandbox use only (not a repository development blocker)

Next.js binds to 127.0.0.1:3000. Supabase API/database publish 0.0.0.0 and IPv6 wildcard addresses despite creating a Docker bridge with host_binding_ipv4=127.0.0.1 and restarting with --network-id. The named network exists; recreating it or repeating the same restart is not a fix. The CLI's warning is consistent with actual docker ps output. The persistent schema has since been restored (catalog-only). Windows inbound block rule was verified for both ports; loopback access succeeded; owner phone could not connect to the IPv4 API. Same-host LAN-address tests are not external evidence. External PostgreSQL and applicable IPv6 isolation remain unverified despite the owner passing a verification flag during restore. Keep the persistent stack stopped when not in use, and complete isolation before resuming local application/database use or adding data. Do not infer that the flag performed an external test.

```powershell
docker ps --format "table {{.Names}}\t{{.Status}}\t{{.Ports}}"; docker inspect --format '{{json .HostConfig.PortBindings}}' supabase_kong_dndnext-pc-local supabase_db_dndnext-pc-local
```

Prefer actual localhost-only publication. Docker documents localhost publishing and Desktop backend firewall controls ([port publishing](https://docs.docker.com/engine/network/port-publishing/), [Desktop networking](https://docs.docker.com/desktop/features/networking/)). The availability of Desktop managed port-binding settings on this Personal installation is NOT verified. Do not purchase Business or change global daemon settings merely to complete setup. If necessary use a narrow Windows firewall restriction on inbound API/database ports, with owner's local administrator actions, preserve other firewall settings, verify loopback access and failed access from a separate LAN device (IPv4 and IPv6 as applicable). Do not claim firewall isolation from a successful localhost test alone. If restriction is not fully verified, stop the sandbox; do not add data or run further imports.

## Local launch and acceptance

The source client reads NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY. The existing ignored .env.local was generated from local CLI status (no key in repository). Confirm URL is exactly http://127.0.0.1:54321 and no production or inherited shell configuration overrides it. Never put service-role/secret keys into NEXT_PUBLIC_* variables. Do not pull hosted Vercel env into this checkout.

```powershell
Set-Location C:\Development\DNDNEXT; git check-ignore .env.local; git status --short; npm run dev -- --hostname 127.0.0.1
```

Open http://127.0.0.1:3000/login. Automated acceptance, from another PowerShell window (not yet run against the actual page at checkpoint):

```powershell
Set-Location C:\Development\Tools\BrowserTesting; node -e "const {chromium}=require('playwright-core'); (async()=>{const b=await chromium.launch(); try {const p=await b.newPage(); const r=await p.goto('http://127.0.0.1:3000/login'); await p.getByRole('heading',{name:'Sign in',exact:true}).waitFor({state:'visible'}); if(r.status()!==200) throw Error('HTTP '+r.status()); console.log('PASS local login HTTP 200');} finally {await b.close()}})().catch(e=>{console.error(e);process.exit(1)})"
```

Stop Next with Ctrl+C in its terminal; stop only the local sandbox with:
```powershell
Set-Location C:\Development\Sandbox\DNDNext-Local; npx --yes supabase@2.120.0 stop
```
No --no-backup, reset, or volume deletion for persistent development.

## Private recovery and optional future gates

Private archive in Dropbox `DNDNext-Development/Database-Source/`: six files plus Functions directory, source-only public/private export (not a table-data backup). The owner's workstation verified all 550 manifest files; private original source, raw fingerprints, logs, credentials and real campaign data must stay outside public Git. The original PC and backups remain available if a particular task needs them. Do not repeat recovery or search for a full data backup as routine startup.

### Completed local schema experiment (owner terminal screenshots, Dec 12–13)

- Isolated PostgreSQL 17 laboratory had no network, published ports or host bind mounts. Restored all six catalog counts: 76 tables (74 public, 2 private), 545 functions, 7 views, 62 noninternal triggers, 169 policies, 325 constraints. All 74 public tables have RLS enabled.
- Initial fingerprint comparison 540/545; all five deparser differences reproduced exactly under public search_path. Final v5 verification: 545/545 definitions, identities, owners, direct and raw function ACLs. No source rewrite.
- Persistent Supabase restore v1 failed on managed-role default privileges; v2 passed all 96 default privilege entries but failed function ACL acceptance; both rolled back and empty target was verified. Isolated A/B/C model proved preexisting creator defaults changed direct ACLs on 198 functions (347/545 vs 545/545); neutralized creator defaults restored exact parity.
- v3 rollback-only rehearsal and final transactional commit passed all six catalog counts, 545 exact definitions/identities/owners/direct and raw ACLs, 96 default privilege entries and public RLS coverage. Original archive unchanged; no real users or reference rows seeded. Private baseline backup readable, independent restore not tested. No hosted operations or role escalation.
- Post-commit local read-only checks: 74 public and 2 private tables, public.sync_user_profile() present, no noninternal auth.users provisioning trigger, auth.users/user_profiles/players counts all zero. Original trigger source is [20260612_93_player_signup_profiles.sql](../sql/20260612_93_player_signup_profiles.sql); verify the exact current source/ownership/permissions before any narrow local-only restoration. Do not blindly rerun the whole historical migration or restoration scripts.
- Retain successful v3 restore and v5 verification scripts, diagnostic scripts, original and diagnostic stopped lab containers, private reports and backups locally. No need to execute them again. Do not publish private source or script outputs.

Catalog evidence is not effective role membership, table/schema ACL parity, RLS behavior, real signed Auth, actual gameplay, Storage/Realtime, full independent backup recovery or production acceptance. Browser login render and headless Chromium launch were separate checks, not an automated end-to-end login. The local stack has a reduced service set; storage and realtime were excluded. Git author identity, independent worktree setup, GitHub/Vercel association for any local CLI operation and full local CI parity are unverified; npm audit findings are not triaged. These are optional task-specific gates, not a reason to delay normal connected engineering. No production env pull, hosted SQL, live migration or private-source transfer without applicable owner authorization.

**Normal next task:** return to the owner-selected primary engineering branch through [NEXT_CHAT_START_HERE](NEXT_CHAT_START_HERE.md). Keep local Supabase stopped until a concrete task needs it (stop command above; no reset/delete). When local work is useful, first confirm exact branch/head and clean worktree, resource ownership, local-only env, isolation and test fixture requirements. Prefer disposable test projects over persistent sandbox for destructive fixtures. Use synthetic accounts only if a future signed-local task requires them; no local signup/seed/Storage reconstruction now. Local Codex is owner-mediated; provide scoped assignments and one-line PowerShell as needed, do not claim direct PC access. GitHub Actions remains exact-head authority. No new agent scope or release authority.


## LOCAL-AI-QUAL-01 outcome

This owner-reported qualification supersedes the paused setup notes below.
Qwen3.5 9B is a **supervised, lower-risk development worker**. Leave it
stopped until separately assigned. No unattended scheduling or autonomous
database authority changes.

| Owner observation | Engineering boundary |
| --- | --- |
| RTX 3060 12 GB ran the model fully on GPU at 32K context. Native WSL Codex connected to Ollama. Offline operation demonstrated. | Local execution is feasible. This gives no assurance of data confinement. |
| Autonomous synthetic Python correction passed all five independently verified tests with unchanged test checksum. | Suitable for bounded work on public or synthetic code with human diff review and independent tests. |
| Workspace write restrictions and the outbound TCP restrictions tested passed. External filesystem reads remain possible. | Use a separate environment without accessible secrets, private mounts, backups or review packets. A workspace boundary alone cannot protect those files. |
| PostgreSQL qualification failed on the initial attempt and supervised correction. Neither SQL candidate was installed or executed. The agent received no private executor source. | Keep both candidates out of settlement. No autonomous SQL, grants, RLS, role or payment authority work. |

### Owner-local Town review

Use the existing private packet and [binding instructions](../scripts/integration/c33-town/BINDING.md)
on the qualified owner machine. A PostgreSQL engineer authorized for local
custody should review the dispatcher and both originals in an offline editor,
trace actual authorization, tariff, character currency and interaction records,
and write the minimal private diff and fixture hooks outside Git. Obtain human
review of the exact diff before removing the stop. Run the reviewed driver only
in the disposable clone. Require signed role revocation, override audit, atomic
charge and consumption, reserved output, single-transfer collection, contention,
replay, late rollback, independent reads and restoration on both routes.
Return only sanitized stage outcomes and exit code. Keep SQL, hashes, logs and
identifiers local. Stop on unsupported authority or unresolved owner rules.

## Historical qualification notes

## 2026-12-19 — local AI worker qualification (owner-reported)

- Main workstation: Windows 11 Home, i7-11700F, RTX 3060 12 GiB, 16 GB RAM. Ollama models qwen3.5:9b and qwen2.5-coder:7b both reported 100% GPU at 8192 context; short-prompt generation about 43–48 and 59 tokens/s respectively. Larger context performance is not long-context correctness evidence.
- User-level Ollama configuration reported: loopback 127.0.0.1:11434, no cloud, one parallel request, one loaded model, two-minute keep-alive, 32768 configured context. Retain loopback and verify actual context after restart; do not expose Ollama to the LAN.
- Codex CLI 0.177.3 with isolated CODEX_HOME and no MCP servers returned READY through Ollama; native Windows sandbox refused actual Get-Location/Get-ChildItem/git shell commands even read-only; elevated workspace-write sandbox setup failed. Tool execution is **not qualified**. Do not select unrestricted or weaker isolation simply to get past setup. Check native sandbox diagnostics or evaluate Linux Codex in Ubuntu WSL2 with its distinct sandbox, without exposing the Windows Ollama endpoint. Use a synthetic scratch directory and no inherited credentials.
- Qualification gates: genuine shell output in read-only mode, explicit write denial outside scratch, single authorized small inside-workspace edit, diff/test proof, no network or production credentials, supervised cancellation/GPU release. Only then enable a manually approved idle job queue with checkpoint/retry, one job at a time, no main writes or pushes. Do not stop other users' processes or interfere with games. Use single-line PowerShell for instructions.
- The remaining three personal/gaming PCs, Windows refresh, secure home network and remote access, shared worker scheduling and Dropbox artifact/backup integration are deferred. Dropbox is for safe artifacts/backups, not database volumes or concurrent worktrees.
- Primary development remains Sol Medium/High, Instant for simple work, Agent D and at most one cloud engineering agent deliberately resumed; local work when appropriate and selective Codex. No paid model/API expansion or schedule activation from this note. See branch-local [ACTIVE_WORK](ACTIVE_WORK.md) for current integration gate.


## LOCAL-AI-QUAL-01 — PAUSED while gaming (2026-12-19 Central)

**Resume at Test B (actual Linux Codex shell execution); do not repeat completed setup.** Owner terminal evidence, not independent PC execution. Native Windows Codex was updated to 0.179.0, but its elevated sandbox provisioning still failed; log reports registered Core ownership of existing sandbox accounts. Existing ChatGPT desktop Core/service and sandbox accounts remain intact. No service reset, fallback weakening, or unrestricted agent use. Windows Ollama updated to 0.40.25 and both existing models retained; Qwen3.5:9b allocated 32K context at 100% GPU in the owner test. Short READY response is not a sustained benchmark.

Ubuntu 26.04.1 LTS in WSL2 sees RTX3060; initial NAT localhost connection refused. Owner created Windows `~/.wslconfig` with `[wsl2]`, `networkingMode=mirrored`, `firewall=true`, restarted WSL, and verified Ubuntu localhost Ollama `/api/tags` returns both models. Windows Ollama remains loopback-bound. Mirrored mode affects all WSL distributions; Docker Desktop compatibility and full external network isolation remain unverified. No router/port forwarding or duplicate model installation.

Native Linux Node 22.22.1 and npm 9.2.0 installed from Ubuntu package repository; npm user prefix `~/.npm-global` and native Codex 0.179.0 verified. Isolated `CODEX_HOME=$HOME/.codex-local`, scratch `$HOME/Development/LocalAI-Qualification`; `bwrap --ro-bind / / --dev /dev --proc /proc --unshare-net /bin/echo "SANDBOX READY"` produced SANDBOX READY. This is a capability check, not proof of Codex sandbox enforcement. Local Codex returned READY from Qwen3.5:9b while gaming (about 36 seconds, not idle benchmark); **Test A passed**. No verified shell execution or edit, no unattended job running authorized.

To resume manually inside Ubuntu Bash, with gaming stopped and Windows Ollama running:

```bash
cd "$HOME/Development/LocalAI-Qualification"; export CODEX_HOME="$HOME/.codex-local"; codex --oss --local-provider ollama --model qwen3.5:9b --sandbox workspace-write --ask-for-approval never -c model_context_window=32768 -c model_auto_compact_token_limit=24000 -c features.apps=false -c features.plugins=false -c features.browser_use=false -c features.computer_use=false -c features.remote_plugin=false
```

- Test B prompt: Use your shell tool to execute pwd and ls -la. Report actual output. Do not modify files or access network.
- Test C after B: create qualification.txt containing exactly LOCAL_AGENT_READY within scratch; read it back through the shell and verify independently.
- Then verify write denial outside workspace with a harmless synthetic sentinel, no network or secrets, positive bounded modification/diff/test, cancellation and GPU release. Do not enable autonomous scheduling or introduce DNDNext credentials before acceptance. Apply pending Ubuntu security updates and verify mirrored networking/Docker compatibility before unattended operation.
- For a manual gaming pause, exit local Codex, run Windows PowerShell `ollama stop qwen3.5:9b; ollama ps`; verify actual unload. Automatic scheduling and GPU release still pending.

Owner's active work pivots to cloud canonical integration; local agent remains paused. Additional PCs/network worker pool deferred; A/B/C automated cloud schedules remain paused pending explicit decision. This is a resume marker only, not release authority.
