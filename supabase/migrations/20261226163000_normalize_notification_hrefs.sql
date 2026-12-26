-- Migration: Phase 21 - Normalize existing notification hrefs to locale-neutral canonical routes

UPDATE public.notifications
SET href = regexp_replace(href, '^/(es|en)/', '/')
WHERE href ~ '^/(es|en)/';

UPDATE public.notifications
SET href = '/bounties/'
WHERE href IN ('/rankings/?tab=bounties', '/rankings?tab=bounties');

UPDATE public.notifications
SET href = '/gotw/'
WHERE href IN ('/rankings/?tab=gotw', '/rankings?tab=gotw');
