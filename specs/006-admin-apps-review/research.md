# Phase 0 Research: Admin Users and Applications Review

## Findings
All technologies and approaches for this feature have been established in previous phases.
- **Language**: Vanilla HTML/JavaScript (ECMAScript 2021+)
- **Dependencies**: Vite, Supabase JS v2, Tailwind CSS
- **Storage**: Supabase Auth (Users), Supabase Database (Profiles, Applications, Jobs), Supabase Storage (CVs)
- **Architecture**: Single Page Application approach using Vite.

## Decisions
- **Decision**: Render applications list and users list continuously without pagination for MVP.
  - **Rationale**: Based on user clarification. Decreases MVP complexity.
- **Decision**: Open CV in a new browser tab using signed URLs.
  - **Rationale**: Avoids local downloads and provides seamless viewing experience.
- **Decision**: Provide text search/filter bar for Users list instead of scrolling.
  - **Rationale**: Based on user clarification for UI UX.
