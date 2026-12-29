-- S1.1: Drop the legacy tables after confirming their contents at STOP B.
-- RESTRICT makes this fail safely if another object depends on these tables.
DROP TABLE IF EXISTS
  public.personal_info,
  public.professional_info,
  public.game_accounts,
  public.social_links,
  public.vault_items
RESTRICT;
