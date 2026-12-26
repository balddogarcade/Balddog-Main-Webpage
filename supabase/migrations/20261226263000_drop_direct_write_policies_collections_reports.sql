-- Phase 01: Drop direct client write RLS policies on public.collections and public.content_reports.
-- Close 60 AP burn bypass and is_official = true spoofing on public.collections.
-- SELECT remains governed by "Public collections readable" (is_public = true OR owner_id = auth.uid()).
-- Writes go exclusively through create_extra_collection, update_my_collection, delete_my_collection.
DROP POLICY IF EXISTS "Owner manages collections" ON public.collections;

-- Force all content reports through public.report_content() so 3-unique-reports auto-hide always runs.
DROP POLICY IF EXISTS "Users manage own reports" ON public.content_reports;
