# Tools UI and image export

Scope covers the eight existing tools and their shared export behavior. Keep routes, draft ownership, theme tokens, local processing and output formats. Leave Games alone.

1. Reproduce spacing and control issues at phone and desktop widths. Check empty, edited and error states.
2. Group controls, separate them from editors and remove redundant status text. Keep keyboard focus and 44px phone controls.
3. Use a shared canvas exporter with separate code and Markdown renderers. Guard pending work on edits and navigation.
4. Verify tests, static build, responsive layout, clipboard and actual PNG/PDF files. Revert only the affected tool sources and rebuild if verification fails.
