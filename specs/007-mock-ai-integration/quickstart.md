# Quickstart: Testing the Mock AI Integration

Use this guide to boot up the necessary services and observe the mock AI logic automatically grading candidate submissions.

## Prerequisites
1. **Supabase CLI**: Required to run the local Edge Functions environment.
2. **Local Environment**: 
pm run dev running the Vite project.

## Step 1: Run Database Migrations
Run the migration that adds i_status, i_analysis, and i_retry_count to your local Supabase DB:
`ash
supabase db push
`
If using a local development instance: supabase migration up instead.

## Step 2: Serve the Edge Function
Keep this running in a separate terminal to process the incoming webhook events locally:
`ash
supabase functions serve --no-verify-jwt
`
*(Note: --no-verify-jwt is used locally if webhooks are hardcoded to bypass auth during testing. Ensure proper secret headers in production).*

## Step 3: Trigger the Webhook
1. Open the Candidate application frontend (http://localhost:5173/jobs.html).
2. Apply to any active job using dummy data.
3. Once the 'Apply' button returns Success:
    - Watch the Edge Function terminal. You should see an incoming POST request from the DB webhook.
    - It should log a \Simulating analysis...\ line.
4. Open the Admin Panel -> Job Applications view.
    - Status column should show processing or pending.
    - Wait 2-5 seconds. Refresh/reload.
    - Status should update to completed, and the detailed view should display the Mock AI score and strengths/weaknesses.

## Step 4: Verify Admin Details Tab
1. Click "View Application" on the submitted candidate in the dashboard.
2. The UI code (in src/admin/application-details.js) now pulls i_analysis to dynamically render:
    - Score Gauge (e.g. 85/100).
    - Summary Paragraph.
    - Two lists: Strengths & Missing Elements.
