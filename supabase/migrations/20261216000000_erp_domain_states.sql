-- ==============================================================================
-- VidyaOS Persistent Operational Domain State Store (JSONB + Multi-Tenant RLS)
-- ==============================================================================

CREATE TABLE IF NOT EXISTS erp_domain_states (
  tenant_id text NOT NULL,
  domain_key text NOT NULL,
  payload jsonb NOT NULL DEFAULT '{}'::jsonb,
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (tenant_id, domain_key)
);

CREATE INDEX IF NOT EXISTS idx_erp_domain_states_tenant_updated
  ON erp_domain_states (tenant_id, updated_at DESC);

ALTER TABLE erp_domain_states ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS tenant_isolation_erp_domain_states ON erp_domain_states;
CREATE POLICY tenant_isolation_erp_domain_states ON erp_domain_states
  FOR ALL
  TO authenticated
  USING (tenant_id = current_setting('app.current_tenant_id', true))
  WITH CHECK (tenant_id = current_setting('app.current_tenant_id', true));
