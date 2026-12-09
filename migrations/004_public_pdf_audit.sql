-- 004_public_pdf_audit.sql: Allow recording pdf_download audit events without token session
CREATE OR REPLACE FUNCTION auth_log_pdf_download(p_page TEXT, p_document_id TEXT)
RETURNS VOID
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  INSERT INTO audit_logs (user_id, page, action, document_id)
  VALUES (NULL, p_page, 'pdf_download', p_document_id);
$$;

GRANT EXECUTE ON FUNCTION auth_log_pdf_download(TEXT, TEXT) TO app_runtime;
