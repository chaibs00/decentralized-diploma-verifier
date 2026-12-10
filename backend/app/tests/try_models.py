"""
Quick manual check of the Pydantic data models. (app/models/diploma.py)

- Creates one valid diploma (should work) 
- Creates one invalid diploma
(should show 3 errors: name too short, wrong address, year out of range).
This is not a real test suite: pytest tests will come later.

Run:
    cd backend
    python -m app.tests.try_models
"""

from pydantic import ValidationError
from app.models import DiplomaCreate

# Good data → works
d = DiplomaCreate(
    name="Sara Alami",
    studentAddress="0x8ba1f109551bD432803012645Ac136ddd64DBA72",
    degree="Engineering degree",
    field="Computer Engineering",
    graduationYear=2026,
)
print("Valid diploma:", d)

# Bad data → error
try:
    DiplomaCreate(
        name="S",  
        studentAddress="hello",
        degree="Engineering degree",
        field="Computer Engineering",
        graduationYear=1990,
    )
except ValidationError as e:
    print("\nErrors found:")
    print(e)