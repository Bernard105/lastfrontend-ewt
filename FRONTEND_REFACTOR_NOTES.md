# Frontend refactor notes

## Summary
- Moved runtime source into `src/` and reorganized around `app/`, `shared/`, and `features/`.
- Preserved route paths, service behavior, env keys, and API calls.
- Split `pages/auth/AuthPages.jsx` into five page files.
- Split `pages/task/TaskManagementPage.jsx` into a page shell, extracted helper file, and extracted presentational subcomponents.
- Split global styles into `src/app/styles/variables.css`, `globals.css`, and `utilities.css`.

## Large files split
- `pages/auth/AuthPages.jsx`
- `pages/task/TaskManagementPage.jsx`

## Business-logic changes
- No intended business-rule changes.
- Only structural extraction and import-path updates were made so the app still builds after the move.

## Verification
- `npm ci`: success
- `npm run build`: success
- Build artifact produced under `dist/`

## Notes
- Duplicate runtime asset set under old root `assets/` was moved into `src/shared/assets/`.
- Old demo/task subcomponents were preserved under `src/features/task/components/` even if some are not used by the main runtime page.
