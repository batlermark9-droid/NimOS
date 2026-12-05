# NimOS
A fast, minimal Linux built on **Arch Linux**. Website: https://batlermark9-droid.github.io/NimOS/

Live USB + guided installer + the `nim-*` tools.
Real `pacman`, the AUR (Google Chrome etc.), NVIDIA's own driver, and a graphical desktop of your choice.

## 1. Get the ISO
Download the latest ISO from [Releases](https://github.com/batlermark9-droid/NimOS/releases/latest).

Every change to the OS files on `main` rebuilds it automatically (**Actions → Build NimOS ISO**, about 15–30 minutes), and you can also press **Run workflow** there. The finished ISO replaces the one in the release for the version in `airootfs/usr/local/share/nimos/os-release`. To publish a new version, change `VERSION_ID` there.

(On an Arch machine you can also build it yourself with `sudo bash mkarchiso/build-iso.sh`.)

## 2. Write it to a USB stick
- **Rufus:** select the ISO and, when asked, choose **DD Image mode**.
- Or **Balena Etcher**, which always writes the image exactly.

## 3. Boot it
Boot the laptop from the USB (F12 / Esc / F2). If it won't boot, turn **Secure Boot** off in firmware setup.
You land on a root prompt automatically.

## 4. Install
```
nmtui          # Wi-Fi: Activate a connection (installation downloads packages)
nim-install
```
`nim-install` checks the internet, **checks every package exists before it erases anything**, asks for
disk, hostname, user, password, timezone, keyboard, desktop (XFCE, KDE Plasma, GNOME, LXQt, MATE, Cinnamon, Sway),
and NVIDIA driver (RTX 20 series and newer, including RTX 50), then installs and **verifies the boot files**
before telling you to reboot. If it stops, it prints the exact line that failed. Backup plan: `archinstall`.

## After install
| Command | What it does |
|---|---|
| `nim-pkg install name` | Install a package (pacman) |
| `nim-aur` then `yay -S google-chrome` | Set up the AUR and install Chrome |
| `nim-desktop` / `nim-desktop gpu` | Switch desktop / show graphics + NVIDIA status |
| `nim-update` | Update everything (with a rollback point) |
| `nim-info`, `nim-dash` | Dashboard and menu |
| `prime-run <program>` | Run a program on the NVIDIA GPU (laptops with two GPUs) |

## Layout
```
.github/workflows/build.yml     builds the ISO in an Arch container and publishes it to Releases
mkarchiso/build-iso.sh          starts from Arch's official "releng" profile and applies NimOS
mkarchiso/packages.txt          extra packages in the live ISO
airootfs/                       files copied into the live ISO (installer + tools)
docs/                           the website and forum (GitHub Pages)
```

## Website
The NimOS website lives in [`docs/`](docs/): a homepage (`index.html`) and a community forum (`forum.html`).
To put it online, open **Settings → Pages** and choose **Deploy from a branch → `main` / `docs`**.

The forum works right away in preview mode (posts are saved in each visitor's browser only). To make it shared for everyone:
1. Create a free project at [supabase.com](https://supabase.com).
2. In its **SQL Editor**, run [`docs/supabase.sql`](docs/supabase.sql).
3. Paste the project URL and the `anon public` key into [`docs/assets/config.js`](docs/assets/config.js).
