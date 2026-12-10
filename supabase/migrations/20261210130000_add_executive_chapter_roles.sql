-- Add distinct chapter executive roles. Keep legacy roles for compatibility.
alter type public.chapter_role add value if not exists 'vice_president';
alter type public.chapter_role add value if not exists 'general_secretary';
alter type public.chapter_role add value if not exists 'assistant_secretary_general';
alter type public.chapter_role add value if not exists 'public_relations_officer';
alter type public.chapter_role add value if not exists 'financial_secretary';
alter type public.chapter_role add value if not exists 'treasurer';
alter type public.chapter_role add value if not exists 'welfare_secretary';
alter type public.chapter_role add value if not exists 'director_socials';
alter type public.chapter_role add value if not exists 'director_sports';
