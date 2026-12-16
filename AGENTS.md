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

## Project rules
- Career comparator trophies are stored per season as a JSON object of counts keyed by the catalogue in `src/lib/careers.ts`; add a trophy by adding it to that catalogue, not a new column — keeps the 24+ trophy list editable without schema changes.
- All running totals (Goles total, Palmarés, Total trofeos, Trofeo temporada) are computed in `src/lib/careers.ts`, never stored — so edits to one season always reflow the later ones.
- In the trophy catalogue, `group` (club/selección/individual) drives all the math and `country` only drives how sections are shown in forms, vitrina and comparison table — never change `group` to reorder the display.
- Compute the four-pillar weighted career score in the pure career helpers from stored seasons; use the same absolute scoring for the overall list and selected comparison so both views remain consistent and new careers reorder automatically.
- Player mode derives its specific trophy definitions from the career catalogue in `src/lib/careers.ts`; `src/lib/palmares.ts` only adds player-only legacy/generic categories, so the two modes cannot drift apart.
- Alternate-world results and rival honours are deterministic pure career helpers, with saved trophies taking precedence and fictional prospects explicitly labelled; this keeps news reproducible without changing saved statistics.
- Career record tables and record-breaking news share pure record helpers computed from saved seasons and year-bounded rival summaries; this prevents stale records after edits.
