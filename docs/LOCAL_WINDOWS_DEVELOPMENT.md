# Local Windows development workstation — setup and recovery

**Dated evidence checkpoint: 2026-12-12 Central.** Owner workstation setup, not a feature release or a new agent assignment. For ongoing engineering authority use [NEXT_CHAT_START_HERE](NEXT_CHAT_START_HERE.md) and the actual work branch's handoff. The connected workflow and approval boundaries remain unchanged.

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
| Other tools | Dropbox and Blender 5.3.1 installed; local Dropbox sync and old asset recovery not verified |
| App smoke | npm run check:handoff-docs passed; ignored .env.local created from local CLI status; Next 16.1.6 started on 127.0.0.1:3000 in 3.3s; /login visibly rendered in browser |
| Still unverified | Git author identity after configuration, automated real-page Playwright check, LAN isolation, local schema/fixtures, signed users, Storage/Realtime, Vercel project association, independent worktrees, full functional/CI parity |

No production login, schema migration, campaign data restore, hosted SQL, manual deployment, or agent change occurred during this workstation setup. Do not interpret the login render as end-to-end application acceptance.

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

## Network isolation — OPEN BLOCKER

Next.js binds to 127.0.0.1:3000. Supabase API/database publish 0.0.0.0 and IPv6 wildcard addresses despite creating a Docker bridge with host_binding_ipv4=127.0.0.1 and restarting with --network-id. The named network exists; recreating it or repeating the same restart is not a fix. The CLI's warning is consistent with actual docker ps output. Do not restore private schema or sensitive test data until isolation is verified. Keep only synthetic/empty data during smoke tests; stop the stack when not testing.

```powershell
docker ps --format "table {{.Names}}\t{{.Status}}\t{{.Ports}}"; docker inspect --format '{{json .HostConfig.PortBindings}}' supabase_kong_dndnext-pc-local supabase_db_dndnext-pc-local
```

Prefer actual localhost-only publication. Docker documents localhost publishing and Desktop backend firewall controls ([port publishing](https://docs.docker.com/engine/network/port-publishing/), [Desktop networking](https://docs.docker.com/desktop/features/networking/)). The availability of Desktop managed port-binding settings on this Personal installation is NOT verified. Do not purchase Business or change global daemon settings merely to complete setup. If necessary use a narrow Windows firewall restriction on inbound API/database ports, with owner's local administrator actions, preserve other firewall settings, verify loopback access and failed access from a separate LAN device (IPv4 and IPv6 as applicable). Do not claim firewall isolation from a successful localhost test alone. If no verified restriction, stop the sandbox before any import.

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

## Private recovery and next gates

Private database archive custody rechecked by Dropbox metadata listing on Dec 12: six files and Functions directory, including full schema, original function export, fingerprints, SHA256 manifest, review notice and export receipt. No contents copied or imported; local synchronization/integrity not yet verified. Use the existing authenticated private Dropbox account; never put archive, private URLs, real player data, credentials or logs into public Git. Read review notice/receipt, verify hashes privately, inspect schema/SQL for external endpoints, cron, ownership, extensions, roles, Auth/Storage assumptions, destructive statements and production-specific dependencies before designing a targeted local-only restore. Do not blanket execute a recovered dump. Use synthetic identities/reference fixtures and confirm permissions and signed RPC behavior. Do not restore hosted tokens or production user identities.

**Next task:** verify automated login smoke and actual local network isolation, then privately inspect export manifest and plan a bounded synthetic schema restore. Remaining: Storage/Realtime and synthetic users, representative test data, isolated worktrees and Codex permissions, Vercel association only if needed (no env pull/deploy), npm audit triage and full signed/browser validation. Local capability augments, not replaces, exact-head authoritative Actions evidence. Owner-local operations require the owner to run them; connected tools remain available for remote engineering. No new agent scope or release authority.
