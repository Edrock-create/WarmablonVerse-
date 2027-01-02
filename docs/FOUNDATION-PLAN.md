# WarmablonVerse Foundation Plan

**Governing principle: ALWAYS PROGRESS**

Progress means correcting mistakes, improving understanding, simplifying unnecessary complexity, prioritising what matters, implementing ideas, measuring results, and knowing when to stop.

**Supporting action cycle:** Transform. Advance. Transcend. This is a practical sequence within ALWAYS PROGRESS, not a competing motto:
1. **Transform** — learn from evidence, correct mistakes and adapt the system.
2. **Advance** — prioritise useful work, implement it and measure the result.
3. **Transcend** — remove obsolete limits and build better capabilities.

Progress must be real and verifiable, not merely announced.

**Status:** Foundation definition in progress. This document records intended architecture and previously observed service states; it does not claim that external services are currently provisioned, connected or operational. Recheck time-sensitive provider status before relying on it.

## 1. Non-negotiable operating rule

**ZERO COST.** Do not use any service, feature, trial, domain purchase, add-on, API credit or subscription that asks for payment. Stop at the payment prompt and find a free alternative. Never enable auto-renewal or paid usage.

## 2. Proposed architecture

| Layer | Preferred free-tier service | Recorded state (must be reverified) |
|---|---|---|
| Source control | GitHub | Connected account can access this repository |
| Web application | Existing Vercel Hobby project `warmablonverse-os` | Existing project and a READY deployment were previously found |
| DNS | Cloudflare Free | Not connected or verified |
| Database/auth | Supabase Free | Not provisioned for this foundation |
| Team collaboration | Slack Free | Not connected |
| Team collaboration | Microsoft Teams Free | Not connected |
| External messaging | WhatsApp Business app | Not connected; API integration is not assumed free |
| Administration email | Existing free mailbox | Use until a verified no-cost custom-domain option exists |

## 3. Domain handling

The domain `warmablon.com` is identified by the project owner as belonging to WarmablonVerse. The registrar and DNS operator have not yet been verified.

Before any DNS change:
1. Identify the registrar and current nameservers.
2. Export or record all existing DNS records.
3. Check existing website and mail routing.
4. Use only a free DNS plan.
5. Do not switch nameservers or alter records without a verified migration plan.

Owning a domain does not itself create email mailboxes. Custom-domain email must not be promised until a genuinely free provider and its terms are verified.

## 4. Vercel status

An existing Vercel project named `warmablonverse-os` was previously found under the connected Vercel team. Its project record listed:
- `warmablonverse-os.vercel.app`
- `warmablonverse-os-edrock-creates-projects.vercel.app`

A production deployment record previously reported READY. The project record also reported `live: false`; therefore, confirm the public URL and current serving status before treating it as the active production home.

Do not attach `warmablon.com` until DNS ownership and existing records are checked.

## 5. Communications structure

Intended shared identity: **WarmablonVerse Communications**

Suggested channels:
- Slack workspace: WarmablonVerse
- Microsoft Teams team: WarmablonVerse
- WhatsApp Business: separate external-facing channel

Use free plans only. Platform signup, workspace creation and account authorization must be completed by the owner in the relevant provider interface. Do not claim a connection until authorization succeeds.

## 6. Security baseline

- Use unique passwords and multifactor authentication where available.
- Keep recovery methods current.
- Never commit API keys, access tokens, passwords or private contact exports.
- Use least-privilege access.
- Keep a record of DNS changes and service integrations.
- Back up important project data.
- Treat public repository contents as public.

## 7. Next implementation sequence

1. Confirm the existing Vercel deployment URL serves the intended application.
2. Inspect and test the current application build before changing UI or routing.
3. Verify the registrar and DNS provider for `warmablon.com`.
4. Establish free Slack and Teams workspaces through owner-authorized signup.
5. Evaluate free database/auth only when the application needs persistent user data.
6. Add integrations only after explicit authorization and a confirmed zero-cost path.

## 8. Evidence versus intention

A row in this plan is an intention or a dated observation, not proof of a live account. Record each service as **planned**, **created**, **authorized**, **configured**, or **verified**, with an evidence date. Do not skip states.
