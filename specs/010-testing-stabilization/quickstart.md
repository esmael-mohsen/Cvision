# Quickstart: Phase 10 Testing & Demo

## Running the Tests

1. Start the local Supabase environment:
   `bash
   supabase start
   `

2. Pre-seed the database for the Demo:
   `bash
   supabase db reset
   `
   *(Ensure \supabase/seed.sql\ contains the required sample jobs and users).*

3. Start the frontend:
   `bash
   cd src && npm run dev
   `

4. Execute the Demo Script linearly, ensuring you test the 5MB upload limit and the Soft Failure timeout mechanism.
