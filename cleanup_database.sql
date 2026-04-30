-- RUN THIS FIRST to clean up existing objects
-- Then run setup_database_safe.sql after

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
DROP TRIGGER IF EXISTS update_profiles_updated_at ON public.profiles;
DROP TRIGGER IF EXISTS update_study_sessions_updated_at ON public.study_sessions;
DROP TRIGGER IF EXISTS update_group_activities_updated_at ON public.group_activities;

DROP TABLE IF EXISTS public.private_messages CASCADE;
DROP TABLE IF EXISTS public.reviews CASCADE;
DROP TABLE IF EXISTS public.group_activities CASCADE;
DROP TABLE IF EXISTS public.assignment_posts CASCADE;
DROP TABLE IF EXISTS public.timeline_posts CASCADE;
DROP TABLE IF EXISTS public.messages CASCADE;
DROP TABLE IF EXISTS public.study_sessions CASCADE;
DROP TABLE IF EXISTS public.profiles CASCADE;

DROP TYPE IF EXISTS public.gender_type CASCADE;
DROP TYPE IF EXISTS public.meeting_type CASCADE;
DROP TYPE IF EXISTS public.session_status CASCADE;
DROP TYPE IF EXISTS public.report_status CASCADE;

DROP FUNCTION IF EXISTS public.handle_new_user() CASCADE;
DROP FUNCTION IF EXISTS public.update_updated_at_column() CASCADE;
