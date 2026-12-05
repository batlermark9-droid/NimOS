// Forum storage settings.
//
// Leave both values empty and the forum saves posts in each visitor's own
// browser only (good for testing, but nobody else sees your posts).
//
// To make the forum shared for everyone, create a free project at
// https://supabase.com, run docs/supabase.sql in its SQL editor, then paste
// the Project URL and the Publishable key (or the older "anon public" key) below. The anon key is meant to
// be public; the database rules in supabase.sql decide what it can do.
window.NIMOS_FORUM = {
  supabaseUrl: '',      // e.g. 'https://abcdefgh.supabase.co'
  supabaseAnonKey: '',  // e.g. 'sb_publishable_...' or 'eyJhbGciOi...'
};
