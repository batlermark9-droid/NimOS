# NimOS
Just a distro based on arch

## Website
The NimOS website lives in [`docs/`](docs/): a homepage (`index.html`) and a community forum (`forum.html`).
To put it online, open **Settings → Pages** and choose **Deploy from a branch → `main` / `docs`**.

The forum works right away in preview mode (posts are saved in each visitor's browser only). To make it shared for everyone:
1. Create a free project at [supabase.com](https://supabase.com).
2. In its **SQL Editor**, run [`docs/supabase.sql`](docs/supabase.sql).
3. Paste the project URL and the `anon public` key into [`docs/assets/config.js`](docs/assets/config.js).
