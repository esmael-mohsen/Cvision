# Data Model: Mock AI Integration

## Entities

### pplications (Updates to existing table)
The candidate application record requires new fields to persistently track the remote AI processing state and store the JSON output.

| Field | Type | Modifiers | Description |
|-------|------|-----------|-------------|
| i_status | TEXT/ENUM | DEFAULT 'pending' | Execution state. Values: pending, processing, completed, ailed. |
| i_analysis | JSONB | NULLABLE | The raw output of our Mock AI analyzer (matching mock-ai-payload.schema.json). |

## Migrations Needed
1. A single SQL script adding the 2 columns above to the `applications` table.
2. A database webhook configuration to capture INSERT events on the pplications table, emitting an asynchronous HTTP POST to the new Supabase Edge Function (process_application).

## State Machine: AI Status
- **Pending**: Waitlisted on database insert trigger. Edge Function is booting up.
- **Processing**: The Edge Function acknowledged receipt, starting mock (e.g., waiting a timeout function to simulate real processing).
- **Completed**: Edge function successfully completed, inserted JSON into i_analysis.
- **Failed**: A failure was observed from the mock AI payload or Edge Function threw an exception. Data is NULL; i_status shows error.
