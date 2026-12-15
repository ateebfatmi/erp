-- ==============================================================================
-- Harden Public Schema RLS & Function Search Path Security Advisors
-- ==============================================================================

ALTER FUNCTION public.current_tenant_id() SET search_path = public;
ALTER FUNCTION public.current_user_id() SET search_path = public;

ALTER TABLE IF EXISTS public.platform_subscriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.role_permissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.permissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.student_guardians ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.fee_transaction_allocations ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.assignment_submissions ENABLE ROW LEVEL SECURITY;

-- Reference metadata readable to authenticated sessions only
DROP POLICY IF EXISTS read_platform_subscriptions_auth ON public.platform_subscriptions;
CREATE POLICY read_platform_subscriptions_auth ON public.platform_subscriptions
  FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS read_roles_auth ON public.roles;
CREATE POLICY read_roles_auth ON public.roles
  FOR SELECT TO authenticated USING (tenant_id IS NULL OR tenant_id = public.current_tenant_id());

DROP POLICY IF EXISTS read_permissions_auth ON public.permissions;
CREATE POLICY read_permissions_auth ON public.permissions
  FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS read_role_permissions_auth ON public.role_permissions;
CREATE POLICY read_role_permissions_auth ON public.role_permissions
  FOR SELECT TO authenticated USING (true);

-- User and join tables locked to authenticated owner/tenant context (service_role retains admin access)
DROP POLICY IF EXISTS own_user_profile ON public.users;
CREATE POLICY own_user_profile ON public.users
  FOR SELECT TO authenticated USING (id = public.current_user_id());

DROP POLICY IF EXISTS tenant_student_guardians ON public.student_guardians;
CREATE POLICY tenant_student_guardians ON public.student_guardians
  FOR ALL TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.students s
      WHERE s.id = student_guardians.student_id
        AND s.tenant_id = public.current_tenant_id()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.students s
      WHERE s.id = student_guardians.student_id
        AND s.tenant_id = public.current_tenant_id()
    )
  );

DROP POLICY IF EXISTS tenant_fee_tx_allocations ON public.fee_transaction_allocations;
CREATE POLICY tenant_fee_tx_allocations ON public.fee_transaction_allocations
  FOR ALL TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.fee_transactions ft
      WHERE ft.id = fee_transaction_allocations.transaction_id
        AND ft.tenant_id = public.current_tenant_id()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.fee_transactions ft
      WHERE ft.id = fee_transaction_allocations.transaction_id
        AND ft.tenant_id = public.current_tenant_id()
    )
  );

DROP POLICY IF EXISTS tenant_assignment_submissions ON public.assignment_submissions;
CREATE POLICY tenant_assignment_submissions ON public.assignment_submissions
  FOR ALL TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.assignments a
      WHERE a.id = assignment_submissions.assignment_id
        AND a.tenant_id = public.current_tenant_id()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.assignments a
      WHERE a.id = assignment_submissions.assignment_id
        AND a.tenant_id = public.current_tenant_id()
    )
  );
