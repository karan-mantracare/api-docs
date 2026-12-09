-- 003_grant_app_runtime.sql: Allow migration owner to SET LOCAL ROLE app_runtime
GRANT app_runtime TO CURRENT_USER;
