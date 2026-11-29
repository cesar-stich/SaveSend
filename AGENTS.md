<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Wallet presentation
- Card management is a child view opened from Profile and returns to Profile; keep Profile selected in the shared navigation to preserve the section hierarchy.
- Use global semantic tokens, shared Button variants and reusable Soft UI utilities for wallet presentation; this keeps the lavender light design and retained flows consistent.
- Dashboard widgets read existing simulated wallet state and rates without adding financial products or limits; a visual refresh must not change wallet behavior.
- Entry uses a server-verified shared password and encrypted HTTP-only Secure, SameSite=None, Partitioned session cookie so embedded previews retain access; keep secrets server-only and existing public demo data simulated rather than claiming real-account security.
- Both transfer interfaces call the asynchronous wallet send action, which prompts for and verifies a fresh password server-side before any simulated balance mutation; centralization prevents either channel from skipping confirmation.
