
The previous migration added `block`, `lot`, `condominium`, `km` but the code is now failing on `company_id`. The view exposes `hub_company_id` but the customer creation code is trying to insert `company_id`.

Let me check the customer form/hook to confirm.
