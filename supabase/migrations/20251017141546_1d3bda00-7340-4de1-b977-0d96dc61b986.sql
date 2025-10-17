-- Enable RLS on payment_terms table
ALTER TABLE payment_terms ENABLE ROW LEVEL SECURITY;

-- Policy: Users can view payment terms from their company
CREATE POLICY "Users can view payment_terms from their company"
ON payment_terms
FOR SELECT
USING (
  company_id IN (
    SELECT company_id 
    FROM profiles 
    WHERE user_id = auth.uid()
  )
);

-- Policy: Users can create payment terms for their company
CREATE POLICY "Users can create payment_terms for their company"
ON payment_terms
FOR INSERT
WITH CHECK (
  company_id IN (
    SELECT company_id 
    FROM profiles 
    WHERE user_id = auth.uid()
  )
);

-- Policy: Users can update payment terms from their company
CREATE POLICY "Users can update payment_terms from their company"
ON payment_terms
FOR UPDATE
USING (
  company_id IN (
    SELECT company_id 
    FROM profiles 
    WHERE user_id = auth.uid()
  )
)
WITH CHECK (
  company_id IN (
    SELECT company_id 
    FROM profiles 
    WHERE user_id = auth.uid()
  )
);

-- Policy: Users can delete payment terms from their company
CREATE POLICY "Users can delete payment_terms from their company"
ON payment_terms
FOR DELETE
USING (
  company_id IN (
    SELECT company_id 
    FROM profiles 
    WHERE user_id = auth.uid()
  )
);

-- Policy: Admins can access all payment terms
CREATE POLICY "Admins can access all payment_terms"
ON payment_terms
FOR ALL
USING (is_admin_user());