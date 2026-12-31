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

## Offline workshop browser check

2026-12-31 Central. The cloud Linux runner had a Chromium launcher pointing into an empty browser directory. Its separate Playwright headless shell was also absent and the official browser download returned HTTP 403. This does not establish any failure on the Windows workstation. The earlier Windows launch remains historical evidence.

On a Windows checkout containing the current batch, run this single line in ordinary PowerShell. It uses the existing external tools directory and temporary synthetic fixtures. No admin access, WSL, hosted credentials, app server or campaign data required.

```powershell
node C:\Development\DNDNEXT\scripts\creator\testWorkshopBrowser.mjs C:\Development\Tools\BrowserTesting
```

Record the tested commit and output. A successful launch alone does not cover mobile layout, previews or JSON downloads. The script checks these on selected synthetic cases. The separate --fixture-only option skips browser execution.

### Missing script before browser startup

2026-12-31 Central. The owner screenshot shows Node 22.24.0 failing to locate the absolute testWorkshopBrowser.mjs entry point with MODULE_NOT_FOUND. Chromium was never launched. The working directory is irrelevant to that absolute path. Check the repository location and revision before changing browser installations.

```powershell
git -C C:\Development\DNDNEXT log -1 --oneline
Test-Path -LiteralPath C:\Development\DNDNEXT\scripts\creator\testWorkshopBrowser.mjs
```

For an isolated run without changing a checkout, extract the complete DNDNext-Workshop-Test-1037.zip delivered privately and run Run Workshop Test.cmd. It uses the existing BrowserTesting directory and runs the Node suite, fixture build and Playwright checks in order. Record which stage stops. The Linux extraction test verified the first two stages only. Do not copy the single browser module without its imports.

## 2026-12-31 — Portable workshop verification

Owner reported PASS using DNDNext-Workshop-Test-1037.zip (#470) with Node v22.24.0 and C:\Development\Tools\BrowserTesting. Draft checks covered 1,037 keys and 445 paths. The synthetic build deliberately skipped the browser, then the separate Chromium previews and exports passed. The earlier MODULE_NOT_FOUND identified a missing entry script in the local checkout. Check the script path or use the extracted portable package before diagnosing Chromium. This verifies the portable test only. Local repository synchronization and later template revisions remain separate checks.

## 2026-12-31 — Workshop audits 5 and 6

The owner ran DNDNext-Workshop-Tests-475-476.zip on Windows with Node v22.24.0. Both #475 (4f758e4ca7fe962224c8dbccc3ffbc9ee1adc02e) and #476 (ef23fb44e969353dea43a621f0b767a91e0fa0bb) passed the 1,037-key and 445-path draft checks, synthetic build and separate Chromium previews and exports. The final combined PASS confirms both builds. This evidence applies to the portable synthetic fixtures. It does not establish local checkout synchronization or live-site acceptance.
