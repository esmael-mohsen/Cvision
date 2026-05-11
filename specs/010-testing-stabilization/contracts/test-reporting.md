# Contract: Test Report & Demo Script Format

## Test Report Structure
A standard markdown or CSV format containing:
- **Scenario ID**: Mapping to User Stories (e.g., US1-01)
- **Status**: Pass/Fail
- **Notes**: Any console warnings or soft failures encountered.
- **Related Issue**: Link to bug fix commit or issue tracker.

## Demo Script Structure
- **Prerequisites**: Steps to run \supabase db reset\ and ensure environment variables (\USE_MOCK_AI\) are set.
- **Act I**: Applicant Journey (Signup -> Upload CV -> Apply)
- **Act II**: Admin Journey (Login -> View Jobs -> View Applications -> Trigger AI)
- **Act III**: Edge Cases Presentation (5MB limit demo, Role separation block)
