<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

- Keep report prompt/cache versions and first-video output contracts in a shared client-safe module so cached reports and ratings retain consistent attribution.
- Keep rating validation in a client-safe module and rating persistence in a server function; private feedback must never use browser database writes.
- Use the service-role-only atomic rating counter function for submission throttling so parallel requests cannot bypass the hourly limit.
- Keep preview validation and fallback in the shared report contract and the static named-icon map in niche-illustration, shared by subject banners and phone previews, so server output and legacy rendering share safe defaults without image downloads.
- Keep branding and promotional modal in a shared page wrapper independent of report generation; schedule the browser-only promotion from results readiness and persist dismissal defensively.
- Use one inline SVG brand-mark geometry for header/modal and its SVG favicon counterpart; brand colors are semantic CSS tokens, not feature-level color literals.
