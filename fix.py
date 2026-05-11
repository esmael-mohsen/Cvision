
import re

path = r'c:\Users\ESMAEL MOHSEN\OneDrive\??? ??????\CVision\specs\002-auth-access-control\spec.md'
with open(path, 'r', encoding='utf-8') as f:
    content = f.read()

# Fix clarifications
p1 = r'(?s)### Session 2026-04-08.*?A: Option B - Dedicated /admin/login page.*?- Q: Should the \x22Forgot Password\x22.*MVP\s*'
content = re.sub(p1, '### Session 2026-04-08\n- Q: Will administrators use the exact same login page as candidates, or a separate dedicated admin login page?  A: Option B - Dedicated /admin/login page\n- Q: Should the \x22Forgot Password\x22 / account recovery flow be included in this Phase 2 scope? \xe2\x86\x92 A: Option B - Exclude forgot password flow for MVP\n\n', content)

p2 = r'(?s)## Requirements \*\s*\(mandatory\)\s*'
new_req = '## Requirements *(mandatory)*\n\n### Out of Scope\nAccount recovery / Password reset flow is excluded from MVP Phase 2.\n\n'
content = re.sub(p2, new_req, content)

with open(path, 'w', encoding='utf-8', newline='\n') as f:
    f.write(content)
