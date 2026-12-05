// ---------- reveal on scroll ----------
const io = new IntersectionObserver((entries) => {
  for (const e of entries) if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
}, { threshold: 0.12 });
document.querySelectorAll('.reveal').forEach((el) => io.observe(el));

// ---------- copy buttons ----------
document.querySelectorAll('.copy').forEach((b) => {
  b.addEventListener('click', async () => {
    const text = b.previousElementSibling.textContent;
    try { await navigator.clipboard.writeText(text); b.textContent = 'copied'; }
    catch { b.textContent = 'failed'; }
    setTimeout(() => (b.textContent = 'copy'), 1400);
  });
});

// ---------- terminal demo ----------
const LOGO = [
  '███╗   ██╗██╗███╗   ███╗ ██████╗ ███████╗',
  '████╗  ██║██║████╗ ████║██╔═══██╗██╔════╝',
  '██╔██╗ ██║██║██╔████╔██║██║   ██║███████╗',
  '██║╚██╗██║██║██║╚██╔╝██║██║   ██║╚════██║',
  '██║ ╚████║██║██║ ╚═╝ ██║╚██████╔╝███████║',
  '╚═╝  ╚═══╝╚═╝╚═╝     ╚═╝ ╚═════╝ ╚══════╝',
].join('\n');

const SCRIPT = [
  { out: `<span class="logo">${LOGO}</span>\n<span class="d">  NimOS 1.0.0 (Arch-based) · kernel linux · shell fish</span>\n\n` },
  { cmd: 'nim-pkg install btop neovim' },
  { out: '<span class="c">nim-pkg</span> saving rollback point… <span class="p">✓</span>\n<span class="p">✓</span> Installed: btop neovim\n\n' },
  { cmd: 'nim-aur && yay -S google-chrome' },
  { out: '<span class="p">✓</span> AUR ready (yay)\n<span class="d">:: Building google-chrome…</span>\n<span class="p">✓</span> google-chrome installed\n\n' },
  { cmd: 'nim-desktop gpu' },
  { out: 'Graphics hardware\n  NVIDIA GeForce RTX 5070 <span class="d">· nvidia</span>\n  Intel UHD Graphics <span class="d">· i915</span>\n  Run on NVIDIA:  <span class="c">prime-run &lt;program&gt;</span>\n\n' },
  { cmd: 'nim-update' },
  { out: '<span class="c">nim-update</span> rollback point saved\n<span class="w">::</span> Synchronizing package databases…\n<span class="p">✓</span> System is up to date\n\n' },
];

const term = document.getElementById('term');
const PROMPT = '<span class="p">nim@nimos</span> <span class="c">~</span>&gt; ';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

async function runTerm() {
  while (true) {
    let html = '';
    for (const step of SCRIPT) {
      if (step.out) { html += step.out; term.innerHTML = html + PROMPT + '<span class="cursor"></span>'; await sleep(reduced ? 0 : 500); continue; }
      html += PROMPT;
      for (let i = 1; i <= step.cmd.length; i++) {
        term.innerHTML = html + step.cmd.slice(0, i).replace(/&/g, '&amp;') + '<span class="cursor"></span>';
        if (!reduced) await sleep(38 + Math.random() * 50);
      }
      html += step.cmd.replace(/&/g, '&amp;') + '\n';
      await sleep(reduced ? 0 : 380);
      // keep the window from growing forever: drop the oldest lines
      const lines = html.split('\n');
      if (lines.length > 22) html = lines.slice(lines.length - 22).join('\n');
    }
    if (reduced) return;
    await sleep(4000);
  }
}
if (term) runTerm();

// ---------- desktops ----------
const DESKTOPS = [
  { id: 'xfce', name: 'XFCE', tags: ['lightweight', 'X11', 'classic'], bg: 'linear-gradient(135deg,#0d3550,#1b5e7a 60%,#07090d)', bars: ['top'], text: 'Light and dependable. A good pick for older laptops and for anyone who wants a classic desktop with panels.' },
  { id: 'plasma', name: 'KDE Plasma', tags: ['feature-rich', 'Wayland', 'customizable'], bg: 'linear-gradient(135deg,#1d1f4a,#3a5bd9 55%,#0a0c1f)', bars: ['bottom'], text: 'Polished and highly customizable, with widgets, effects and a very capable file manager.' },
  { id: 'gnome', name: 'GNOME', tags: ['modern', 'Wayland', 'touch-friendly'], bg: 'linear-gradient(135deg,#2a1b3d,#6b4fbb 55%,#120b1c)', bars: ['top'], text: 'Clean, focused workflow built around activities and workspaces. Works well on touchpads and touchscreens.' },
  { id: 'lxqt', name: 'LXQt', tags: ['ultra-light', 'Qt', 'X11'], bg: 'linear-gradient(135deg,#0b2b2b,#178f8f 55%,#061414)', bars: ['bottom'], text: 'Very light and Qt-based. Runs well on low-end hardware and starts up fast.' },
  { id: 'mate', name: 'MATE', tags: ['traditional', 'X11', 'stable'], bg: 'linear-gradient(135deg,#17331a,#4a9c3c 55%,#08140a)', bars: ['top', 'bottom'], text: 'The traditional two-panel desktop: simple, stable and familiar.' },
  { id: 'cinnamon', name: 'Cinnamon', tags: ['familiar', 'X11', 'Windows-like'], bg: 'linear-gradient(135deg,#3a2410,#c2772b 55%,#140b05)', bars: ['bottom'], text: 'Feels familiar if you are coming from Windows: start menu, taskbar and system tray.' },
  { id: 'sway', name: 'Sway', tags: ['tiling', 'Wayland', 'keyboard-driven'], bg: 'linear-gradient(135deg,#101418,#2b3a44 55%,#05070a)', bars: ['top'], text: 'A tiling Wayland compositor driven by the keyboard. Very fast, for people who like to control everything.' },
];

const tabs = document.getElementById('deTabs');
const prev = document.getElementById('dePreview');
const info = document.getElementById('deInfo');

function showDE(d) {
  tabs.querySelectorAll('.de-tab').forEach((t) => t.classList.toggle('on', t.dataset.id === d.id));
  prev.style.setProperty('--de-bg', d.bg);
  prev.innerHTML =
    d.bars.map((p) => `<div class="bar ${p}"><b style="color:#5fd3ff">N</b> ${d.name} <span style="margin-left:auto">12:00</span></div>`).join('') +
    `<div class="win"><b>nim@nimos</b> ~&gt; nim-desktop ${d.id}\n<br>✓ ${d.name} installed\n<br>✓ display manager enabled\n<br><span style="color:#5b6779">Log out to start ${d.name}.</span></div>`;
  info.innerHTML = `<h3>${d.name}</h3><div>${d.tags.map((t) => `<span class="tag">${t}</span>`).join('')}</div>
    <p style="margin:14px 0 18px">${d.text}</p>
    <div class="code"><code>nim-desktop ${d.id}</code><button class="copy" onclick="navigator.clipboard.writeText('nim-desktop ${d.id}');this.textContent='copied';setTimeout(()=>this.textContent='copy',1400)">copy</button></div>`;
}

if (tabs) {
  DESKTOPS.forEach((d) => {
    const b = document.createElement('button');
    b.className = 'de-tab'; b.textContent = d.name; b.dataset.id = d.id;
    b.onclick = () => showDE(d);
    tabs.appendChild(b);
  });
  showDE(DESKTOPS[0]);
}
