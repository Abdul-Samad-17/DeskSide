# 08 — MCP & Tool Integrations (Antigravity workflow)

## 1. Overview

Antigravity supports the Model Context Protocol (MCP), which lets external
tools (design tools, 3D tools, project-management tools) plug directly into
the agent's workflow. This project uses two specifically: **Stitch** (UI
design → code) and **Spline** (optional 3D flourishes). It also uses the
**Agent Skills** ecosystem (`SKILL.md` files) to give Antigravity reusable,
specialized playbooks instead of one-off prompting.

## 2. Google Stitch + Stitch MCP (primary design tool)

**What it is:** Stitch is Google's natural-language UI design tool
(stitch.withgoogle.com). It has an official MCP server that connects
designs directly into Antigravity, Claude Code, Cursor, and Gemini CLI — no
manual copy-pasting of HTML/CSS. Antigravity has dedicated native support
for Stitch specifically.

**Free tier:** 350 free generations per month with just a Gmail account, no
credit card required — comfortably enough for one project's iteration cycle.

**Recommended workflow:**
1. Go to `stitch.withgoogle.com`, sign in.
2. Describe the desk scene / drawer detail screens in natural language
   ("vibe design" style) rather than precise pixel specs first — e.g. "a
   warm illustrated study desk scene with a laptop, a wooden drawer, a game
   shelf, a corkboard, and a small safe, golden-hour lighting, cozy feeling."
3. Iterate in Stitch until the direction feels right.
4. Connect Stitch to Antigravity via the Stitch MCP server (set up once,
   documented at Google's official Stitch MCP setup docs and the
   `google-labs-code/stitch-skills` repo).
5. In Antigravity, ask the agent to fetch the "Design DNA" (design tokens:
   colors, spacing, type) from the Stitch project and scaffold the actual
   React/Tailwind components from it.
6. Use the official **Stitch Agent Skills** (see `10-resources-and-repos.md`)
   for specific conversions — e.g. "convert all screens in this Stitch
   project to React components" — rather than hand-rolling that conversion
   logic yourself.

**Where this fits this project specifically:** use Stitch for the desk scene
illustration direction and the drawer/detail-screen layouts in
`06-frontend-design-spec.md` — treat Stitch's output as the starting point,
then refine the generated components by hand for the specific interactions
(copy buttons, drawer animations, the memory game) that Stitch won't design
on its own.

## 3. Spline + Spline MCP (optional 3D polish)

**What it is:** Spline is a 3D design tool for building interactive scenes
that export to the web (`.splinecode` files, embeddable via
`@splinetool/react-spline`). Several community MCP servers exist that let an
agent generate the integration code and, in some cases, manipulate scenes
programmatically.

**Realistic scope for this project:** Spline is genuinely optional — the
desk theme works fine as a 2D illustration (see `06-frontend-design-spec.md`).
Consider Spline only for a specific, small flourish, e.g.:
- A subtle 3D safe-dial turn animation when unlocking the vault.
- A small 3D desk-lamp or object that reacts on hover.

**Caveat worth knowing before investing time here:** Spline does not
currently expose a public REST API for full scene manipulation, so most
"scene editing" tools in these MCP servers are non-functional — the reliably
useful part is **code generation** (React/Next.js/vanilla JS integration
code for a scene you've already built by hand in the Spline editor). Plan to
build the 3D scene manually in Spline's own editor, then use the MCP server
just to generate the embedding code, rather than expecting the agent to
build the 3D scene end-to-end on its own.

Recommended repo if pursuing this: `aydinfer/spline-mcp-server` (actively
documented, npm-installable, generates React/Next.js/vanilla runtime code).

## 4. Agent Skills for Antigravity

**What they are:** `SKILL.md` files — markdown playbooks that teach
Antigravity's agent a specific, repeatable workflow (e.g. "how to scaffold a
Next.js + Supabase auth flow," "how to write a database migration," "how to
do a security review pass"). Antigravity loads skill metadata at session
start and auto-activates a skill when a request matches its description.

**Important practical warning (apply this directly):** installing very large
skill libraries (some collections have 1,000–2,000+ skills) increases token
usage every session and raises the chance of the wrong skill auto-activating.
**Install a small, targeted set for this project specifically, not a whole
library.** Good candidates to hand-pick from the libraries listed in
`10-resources-and-repos.md`:
- A Next.js/Supabase scaffolding skill
- A database-migration / schema-design skill
- A security-review / auth-hardening skill
- A Tailwind/frontend-design skill (if not already covered by Stitch's own
  skills)

## 5. Suggested Antigravity project setup order

1. Set up the Next.js + Supabase starter (see `02-tech-stack.md`,
   `03-architecture-and-folder-structure.md`).
2. Feed this entire `vault-docs/` folder to Antigravity as project context
   before writing any feature code — point the agent at it explicitly (e.g.
   "read all files in vault-docs/ before starting").
3. Install the Stitch MCP server + a small set of relevant Stitch skills.
4. (Optional, later) install a Spline MCP server only once you're ready for
   the 3D-polish pass, not upfront.
5. Hand-pick 3–5 general coding-workflow skills (spec-driven-development
   style, from `10-resources-and-repos.md`) rather than installing a full
   skills marketplace.
6. Follow the phased build order in `09-build-roadmap-sequence.md`.
