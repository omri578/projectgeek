/* Project Geek – אתר + ממשק ניהול (דמו מקומי, ללא שרת) */
(function () {
  'use strict';

  // ---- הגדרות ----
  // הכניסה לניהול: project-geek/#/pg-control  (או 5 לחיצות על ה-© בפוטר)
  // הסיסמה כאן היא לדמו בלבד – בשלב Azure היא תוחלף בהתחברות אמיתית בצד השרת.
  const CONFIG = { adminRoute: 'pg-control', adminPassword: 'geek2026', storageKey: 'pg-data-v1' };
  const CATS = window.CATEGORIES;

  // ---- Storage ----
  const clone = (o) => JSON.parse(JSON.stringify(o));
  function load() {
    try { const raw = localStorage.getItem(CONFIG.storageKey); if (raw) return JSON.parse(raw); } catch (e) {}
    return clone(window.SEED);
  }
  let DB = load();
  function save() {
    try { localStorage.setItem(CONFIG.storageKey, JSON.stringify(DB)); return true; }
    catch (e) { toast('האחסון המקומי בדפדפן מלא – נסה קבצים קטנים יותר', true); return false; }
  }
  const ss = {
    get(k) { try { return sessionStorage.getItem(k); } catch (e) { return null; } },
    set(k, v) { try { sessionStorage.setItem(k, v); } catch (e) {} },
    del(k) { try { sessionStorage.removeItem(k); } catch (e) {} }
  };

  // ---- Helpers ----
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const uid = () => Math.random().toString(36).slice(2, 9);
  const fmtDate = (ts) => new Date(ts).toLocaleDateString('he-IL', { day: 'numeric', month: 'long', year: 'numeric' });
  const ago = (ts) => {
    const m = (Date.now() - ts) / 60000;
    if (m < 60) return `לפני ${Math.max(1, Math.round(m))} דק׳`;
    const h = m / 60; if (h < 24) return `לפני ${Math.round(h)} שעות`;
    const d = h / 24; if (d < 7) return `לפני ${Math.round(d)} ימים`;
    return fmtDate(ts);
  };
  const text = (html) => String(html || '').replace(/<[^>]+>/g, ' ');
  const readTime = (html) => Math.max(1, Math.round(text(html).split(/\s+/).filter(Boolean).length / 180));
  const fsize = (b) => b < 1024 ? b + ' B' : b < 1048576 ? (b / 1024).toFixed(0) + ' KB' : (b / 1048576).toFixed(1) + ' MB';
  const ext = (n) => (String(n).split('.').pop() || 'file').slice(0, 4);
  const published = () => DB.articles.filter((a) => a.status === 'published').sort((a, b) => b.date - a.date);
  const catOf = (a) => CATS[a.category] || CATS.dev;
  const kc = (a) => `--kc:${catOf(a).k}`;
  const STATUS = { live: 'באוויר', wip: 'בפיתוח', done: 'הושלם' };

  let toastT;
  function toast(msg, err) {
    const t = $('#toast'); t.textContent = msg; t.className = 'show' + (err ? ' err' : '');
    clearTimeout(toastT); toastT = setTimeout(() => (t.className = ''), 2600);
  }

  function cover(item, glyphOverride) {
    if (item.cover) return `<div class="cover"><img src="${item.cover}" alt="" loading="lazy"></div>`;
    let c1, c2, g;
    if (item.palette) { [c1, c2] = item.palette; g = glyphOverride || item.title.slice(0, 2).toUpperCase(); }
    else { const c = catOf(item); c1 = c.c1; c2 = c.c2; g = c.glyph; }
    return `<div class="cover gen" style="--c1:${c1};--c2:${c2}"><span class="glyph">${esc(g)}</span></div>`;
  }
  const kicker = (a) => `<span class="kicker" style="${kc(a)}">${esc(catOf(a).name)}</span>`;
  const meta = (a) => `<div class="meta"><span>${esc(a.author)}</span><i class="dot"></i><span>${ago(a.date)}</span><i class="dot"></i><span>${readTime(a.body)} דק׳ קריאה</span></div>`;

  // ---- Files ----
  function readFile(file) {
    return new Promise((resolve, reject) => {
      const r = new FileReader();
      r.onerror = reject;
      r.onload = () => resolve(r.result);
      r.readAsDataURL(file);
    });
  }
  async function readImage(file, max = 1400) {
    const data = await readFile(file);
    if (!/^image\/(png|jpe?g|webp)$/.test(file.type)) return data;
    return new Promise((resolve) => {
      const img = new Image();
      img.onload = () => {
        const s = Math.min(1, max / Math.max(img.width, img.height));
        const c = document.createElement('canvas');
        c.width = Math.round(img.width * s); c.height = Math.round(img.height * s);
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        resolve(c.toDataURL('image/jpeg', 0.82));
      };
      img.onerror = () => resolve(data);
      img.src = data;
    });
  }
  async function toMedia(file) {
    if (!file.type.startsWith('image/') && file.size > 3 * 1048576) { toast(`${file.name}: מקסימום 3MB בדמו המקומי`, true); return null; }
    const data = file.type.startsWith('image/') ? await readImage(file) : await readFile(file);
    return { id: uid(), name: file.name, type: file.type || 'application/octet-stream', size: file.size, data, date: Date.now() };
  }

  /* =========================================================
     PUBLIC SITE
     ========================================================= */
  function shell(content, active) {
    const pubs = published();
    const tick = DB.settings.ticker && pubs.length ? pubs.slice(0, 6).map((a) => `<a href="#/article/${a.id}">${esc(a.title)}</a>`).join('') : '';
    const navItem = (href, key, label) => `<a href="${href}" class="${active === key ? 'on' : ''}">${label}</a>`;
    return `
    <div class="topbar"><div class="wrap">
      <span class="date">${new Date().toLocaleDateString('he-IL', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</span>
      ${tick ? `<div class="ticker"><span class="label">מבזק</span><div class="track"><div class="items">${tick}${tick}</div></div></div>` : '<div style="flex:1"></div>'}
    </div></div>
    <header class="header"><div class="wrap">
      <a href="#/" class="logo" aria-label="Project Geek – דף הבית"><span class="mark">&lt;/&gt;</span><span class="txt">project<b>-geek</b></span></a>
      <nav class="nav" id="nav">
        ${navItem('#/', 'home', 'ראשי')}
        ${navItem('#/news', 'news', 'חדשות טכנולוגיה')}
        ${navItem('#/projects', 'projects', 'פרויקטים')}
        ${navItem('#/about', 'about', 'קצת עליי')}
      </nav>
      <div class="hactions">
        <form class="search" id="searchForm" role="search"><span aria-hidden="true">⌕</span><input id="searchQ" placeholder="חיפוש כתבות…" aria-label="חיפוש"></form>
        <button class="iconbtn" id="themeBtn" aria-label="מצב תצוגה">◐</button>
        <button class="iconbtn menubtn" id="menuBtn" aria-label="תפריט">☰</button>
      </div>
    </div></header>
    ${active === 'home' || active === 'news' ? `<div class="catbar"><div class="wrap">${Object.entries(CATS).map(([k, c]) => `<a href="#/news?cat=${k}"><i style="background:${c.c2}"></i>${c.name}</a>`).join('')}</div></div>` : ''}
    <main><div class="wrap">${content}</div></main>
    <footer class="footer"><div class="wrap">
      <div class="cols">
        <div><div class="logo"><span class="mark">&lt;/&gt;</span><span class="txt">project<b>-geek</b></span></div><p style="margin:0;max-width:340px">${esc(DB.settings.tagline)}</p></div>
        <div><h5>מדורים</h5>${Object.entries(CATS).slice(0, 4).map(([k, c]) => `<a href="#/news?cat=${k}">${c.name}</a>`).join('')}</div>
        <div><h5>האתר</h5><a href="#/news">כל החדשות</a><a href="#/projects">פרויקטים</a><a href="#/about">קצת עליי</a></div>
      </div>
      <div class="bottom"><span class="copy" id="copy">© ${new Date().getFullYear()} Project Geek. כל הזכויות שמורות.</span><span>נבנה עם ☕ ו-&lt;/&gt;</span></div>
    </div></footer>`;
  }

  function cardHTML(a) {
    return `<a class="card" href="#/article/${a.id}">${cover(a)}${kicker(a)}<h3>${esc(a.title)}</h3><p>${esc(a.subtitle)}</p>${meta(a)}</a>`;
  }

  function pageHome() {
    const pubs = published();
    if (!pubs.length) return `<div class="empty"><b>🛰️</b>עוד אין כתבות. היכנס לממשק הניהול וכתוב את הראשונה.</div>`;
    const feat = pubs.filter((a) => a.featured);
    const main = feat[0] || pubs[0];
    const side = [...feat.slice(1), ...pubs.filter((a) => !a.featured)].filter((a) => a !== main).slice(0, 2);
    const used = new Set([main, ...side].map((a) => a.id));
    const latest = pubs.filter((a) => !used.has(a.id)).slice(0, 6);
    const most = [...pubs].sort((a, b) => b.views - a.views).slice(0, 5);
    const projs = [...DB.projects].sort((a, b) => b.date - a.date).slice(0, 3);
    const catsWith = Object.keys(CATS).filter((k) => pubs.some((a) => a.category === k)).slice(0, 2);

    return `
    <section class="hero">
      <a class="hero-main" href="#/article/${main.id}">${cover(main)}<div class="shade"></div>
        <div class="body">${kicker(main)}<h1>${esc(main.title)}</h1><p>${esc(main.subtitle)}</p>${meta(main)}</div></a>
      <div class="hero-side">${side.map((a) => `<a class="card" href="#/article/${a.id}">${cover(a)}<div class="txt">${kicker(a)}<h3>${esc(a.title)}</h3>${meta(a)}</div></a>`).join('')}</div>
    </section>

    <div class="layout sec">
      <section>
        <div class="sec-head"><h2><i></i>האחרונות</h2><a href="#/news">לכל החדשות ←</a></div>
        ${latest.map((a) => `<a class="list-item card" href="#/article/${a.id}">${cover(a)}<div>${kicker(a)}<h3>${esc(a.title)}</h3><p>${esc(a.subtitle)}</p>${meta(a)}</div></a>`).join('')}
      </section>
      <aside>
        <div class="box"><h4>🔥 הנקראות ביותר</h4><div class="most">${most.map((a) => `<a href="#/article/${a.id}">${esc(a.title)}</a>`).join('')}</div></div>
        <div class="box"><h4>🛠️ פרויקטים אחרונים</h4>${projs.map((p) => `<a class="mini-proj" href="#/project/${p.id}">${cover(p)}<div><b>${esc(p.title)}</b><span>${esc(p.short)}</span></div></a>`).join('')}
          <a class="btn ghost sm" href="#/projects" style="width:100%;margin-top:12px">לכל הפרויקטים</a></div>
      </aside>
    </div>

    ${catsWith.map((k) => {
      const list = pubs.filter((a) => a.category === k).slice(0, 3);
      return `<section class="sec"><div class="sec-head" style="--kc:${CATS[k].k}"><h2><i></i>${CATS[k].name}</h2><a href="#/news?cat=${k}">עוד ב${CATS[k].name} ←</a></div><div class="grid3">${list.map(cardHTML).join('')}</div></section>`;
    }).join('')}

    <section class="cta">
      <div><h3>הניוזלטר של Project Geek</h3><p>פעם בשבוע: החדשות החשובות, פרויקטים חדשים וקצת קוד.</p></div>
      <form id="nlForm"><input type="email" required placeholder="המייל שלך" aria-label="מייל"><button class="btn light">הרשמה</button></form>
    </section>`;
  }

  function pageNews(q) {
    const cat = q.get('cat'); const term = (q.get('q') || '').trim().toLowerCase();
    let list = published();
    if (cat && CATS[cat]) list = list.filter((a) => a.category === cat);
    if (term) list = list.filter((a) => (a.title + ' ' + a.subtitle + ' ' + text(a.body) + ' ' + a.tags.join(' ')).toLowerCase().includes(term));
    const title = term ? `תוצאות עבור "${esc(term)}"` : cat && CATS[cat] ? CATS[cat].name : 'חדשות טכנולוגיה';
    return `
    <div class="page-head"><h1>${title}</h1><p>${list.length} כתבות</p></div>
    <div class="chips"><a class="chip ${!cat ? 'on' : ''}" href="#/news">הכל</a>${Object.entries(CATS).map(([k, c]) => `<a class="chip ${cat === k ? 'on' : ''}" href="#/news?cat=${k}">${c.name}</a>`).join('')}</div>
    ${list.length ? `<div class="grid3">${list.map(cardHTML).join('')}</div>` : `<div class="empty"><b>🔍</b>לא נמצאו כתבות</div>`}`;
  }

  function pageArticle(id) {
    const a = DB.articles.find((x) => x.id === id);
    if (!a || (a.status !== 'published' && ss.get('pg-auth') !== '1')) return page404();
    if (!ss.get('pg-v-' + id)) { a.views++; ss.set('pg-v-' + id, '1'); save(); }
    const related = published().filter((x) => x.id !== a.id && x.category === a.category).slice(0, 3);
    const more = related.length ? related : published().filter((x) => x.id !== a.id).slice(0, 3);
    const av = DB.about.avatar ? `<img src="${DB.about.avatar}" alt="">` : esc(a.author.slice(0, 1));
    return `
    <article class="article">
      ${a.status !== 'published' ? '<div class="box" style="background:#fff4d6;color:#7a5600">👁️ תצוגה מקדימה – הכתבה עדיין טיוטה</div>' : ''}
      <div class="crumbs"><a href="#/">ראשי</a>/<a href="#/news?cat=${a.category}">${esc(catOf(a).name)}</a></div>
      ${kicker(a)}
      <h1>${esc(a.title)}</h1>
      <p class="lead">${esc(a.subtitle)}</p>
      <div class="byline"><div class="who"><div class="avatar">${av}</div><div><b>${esc(a.author)}</b><div class="meta"><span>${fmtDate(a.date)}</span><i class="dot"></i><span>${readTime(a.body)} דק׳ קריאה</span><i class="dot"></i><span>${a.views.toLocaleString('he-IL')} צפיות</span></div></div></div>
        <div class="share"><button class="iconbtn" data-copy title="העתקת קישור">🔗</button><a class="iconbtn" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(a.title)}" title="וואטסאפ">💬</a></div></div>
      ${cover(a)}
      <div class="prose">${a.body}</div>
      ${a.tags.length ? `<div class="tags">${a.tags.map((t) => `<a class="tag" href="#/news?q=${encodeURIComponent(t)}">#${esc(t)}</a>`).join('')}</div>` : ''}
    </article>
    ${more.length ? `<section class="sec"><div class="sec-head"><h2><i></i>עוד כתבות שכדאי לקרוא</h2></div><div class="grid3">${more.map(cardHTML).join('')}</div></section>` : ''}`;
  }

  function pageProjects(q) {
    const tech = q.get('tech');
    const all = [...DB.projects].sort((a, b) => (b.featured - a.featured) || (b.date - a.date));
    const techs = [...new Set(all.flatMap((p) => p.stack))].slice(0, 12);
    const list = tech ? all.filter((p) => p.stack.includes(tech)) : all;
    return `
    <section class="proj-hero">
      <div><span class="kicker">פרויקטים</span><h1>דברים <span>שבניתי</span><br>ושאני בונה עכשיו</h1><p>קוד פתוח, ניסויים וכלים קטנים – כל פרויקט עם הסבר, קבצים וקישורים.</p></div>
      <div class="terminal"><div class="dots"><i></i><i></i><i></i></div>
        <div><span class="g">omri@project-geek</span>:<span class="b">~/projects</span>$ ls</div>
        <div>${all.slice(0, 5).map((p) => esc(p.title.toLowerCase().replace(/\s+/g, '-'))).join('&nbsp;&nbsp;')}</div>
        <div><span class="g">omri@project-geek</span>:<span class="b">~/projects</span>$ echo $STATUS</div>
        <div><span class="m">#</span> ${all.filter((p) => p.status === 'live').length} live · ${all.filter((p) => p.status === 'wip').length} in progress · ${all.filter((p) => p.status === 'done').length} done</div>
        <div><span class="g">omri@project-geek</span>:<span class="b">~/projects</span>$ <span style="animation:blink 1s steps(2) infinite">▋</span></div>
      </div>
    </section>
    <div class="chips"><a class="chip ${!tech ? 'on' : ''}" href="#/projects">הכל</a>${techs.map((t) => `<a class="chip mono ${tech === t ? 'on' : ''}" href="#/projects?tech=${encodeURIComponent(t)}" style="direction:ltr">${esc(t)}</a>`).join('')}</div>
    ${list.length ? `<div class="grid3">${list.map(projCard).join('')}</div>` : `<div class="empty"><b>🧪</b>אין פרויקטים עדיין</div>`}`;
  }
  function projCard(p) {
    return `<a class="pcard" href="#/project/${p.id}">${cover(p)}<div class="inner">
      <div class="top"><span class="pill ${p.status}">${STATUS[p.status]}</span>${p.files.length ? `<span class="meta">📎 ${p.files.length} קבצים</span>` : ''}</div>
      <h3>${esc(p.title)}</h3><p>${esc(p.short)}</p>
      <div class="stack">${p.stack.map((t) => `<span class="tag">${esc(t)}</span>`).join('')}</div></div></a>`;
  }

  function pageProject(id) {
    const p = DB.projects.find((x) => x.id === id);
    if (!p) return page404();
    return `
    <div class="crumbs"><a href="#/">ראשי</a>/<a href="#/projects">פרויקטים</a></div>
    <div class="proj-page">
      <div>
        <span class="pill ${p.status}">${STATUS[p.status]}</span>
        <h1>${esc(p.title)}</h1>
        <p class="lead" style="font-size:20px;color:var(--ink-2);margin:0 0 24px">${esc(p.short)}</p>
        ${cover(p)}
        <div class="prose" style="margin-top:28px">${p.body}</div>
      </div>
      <aside class="sticky-side">
        <div class="box"><h4>🔗 קישורים</h4><div style="display:grid;gap:8px">
          ${p.github ? `<a class="btn" href="${esc(p.github)}" target="_blank" rel="noopener">קוד ב-GitHub</a>` : ''}
          ${p.demo ? `<a class="btn ghost" href="${esc(p.demo)}" target="_blank" rel="noopener">דמו חי ↗</a>` : ''}
          ${!p.github && !p.demo ? '<span class="meta">אין קישורים</span>' : ''}</div></div>
        <div class="box"><h4>🧰 טכנולוגיות</h4><div class="stack">${p.stack.map((t) => `<span class="tag">${esc(t)}</span>`).join('')}</div></div>
        <div class="box"><h4>📎 קבצים להורדה</h4>${p.files.length ? `<div class="files">${p.files.map(fileRow).join('')}</div>` : '<span class="meta">אין קבצים מצורפים</span>'}</div>
        <div class="meta">עודכן ${fmtDate(p.date)}</div>
      </aside>
    </div>`;
  }
  const fileRow = (f) => `<a class="file" href="${f.data}" download="${esc(f.name)}"><span class="ic">${esc(ext(f.name))}</span><span class="nm"><b>${esc(f.name)}</b><small>${fsize(f.size)}</small></span><span>⬇</span></a>`;

  function pageAbout() {
    const ab = DB.about;
    const av = ab.avatar ? `<img src="${ab.avatar}" alt="">` : esc(ab.name.slice(0, 1));
    const pubs = published();
    return `
    <section class="about-hero">
      <div class="avatar">${av}</div>
      <div style="position:relative">
        <span class="kicker">קצת עליי</span>
        <h1>${esc(ab.name)}</h1>
        <div class="role">${esc(ab.role)}</div>
        <div class="prose" style="font-size:18px">${ab.bio}</div>
        <div class="links">
          ${ab.links.github ? `<a class="btn" href="${esc(ab.links.github)}" target="_blank" rel="noopener">GitHub</a>` : ''}
          ${ab.links.linkedin ? `<a class="btn ghost" href="${esc(ab.links.linkedin)}" target="_blank" rel="noopener">LinkedIn</a>` : ''}
          ${ab.links.email ? `<a class="btn ghost" href="mailto:${esc(ab.links.email)}">✉ ${esc(ab.links.email)}</a>` : ''}
        </div>
      </div>
    </section>
    <div class="stats" style="margin-top:22px">
      <div class="stat" data-ic="📰"><div class="n">${pubs.length}</div><div class="l">כתבות שפורסמו</div></div>
      <div class="stat" data-ic="🛠️"><div class="n">${DB.projects.length}</div><div class="l">פרויקטים</div></div>
      <div class="stat" data-ic="👀"><div class="n">${pubs.reduce((s, a) => s + a.views, 0).toLocaleString('he-IL')}</div><div class="l">צפיות</div></div>
      <div class="stat" data-ic="⚡"><div class="n">${ab.skills.length}</div><div class="l">טכנולוגיות</div></div>
    </div>
    <div class="about-grid">
      <div class="box"><h4>🧰 במה אני עובד</h4><div class="stack">${ab.skills.map((s) => `<span class="tag" style="font-size:13px;padding:6px 12px">${esc(s)}</span>`).join('')}</div></div>
      <div class="box"><h4>🗺️ הדרך שלי</h4><div class="timeline">${ab.timeline.map((t) => `<div class="tl"><span class="yr">${esc(t.year)}</span><div><b>${esc(t.title)}</b><span>${esc(t.text)}</span></div></div>`).join('')}</div></div>
    </div>`;
  }

  const page404 = () => `<div class="empty"><b class="mono">404</b>העמוד לא נמצא. <a href="#/" style="color:var(--accent)">חזרה לדף הבית</a></div>`;

  function bindPublic() {
    $('#themeBtn').onclick = () => {
      const cur = document.documentElement.getAttribute('data-theme') || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
      const next = cur === 'dark' ? 'light' : 'dark';
      document.documentElement.setAttribute('data-theme', next);
      try { localStorage.setItem('pg-theme', next); } catch (e) {}
    };
    $('#menuBtn').onclick = () => $('#nav').classList.toggle('open');
    $('#searchForm').onsubmit = (e) => { e.preventDefault(); const v = $('#searchQ').value.trim(); if (v) location.hash = '#/news?q=' + encodeURIComponent(v); };
    const nl = $('#nlForm'); if (nl) nl.onsubmit = (e) => { e.preventDefault(); toast('נרשמת! (בדמו – בלי שליחה אמיתית)'); nl.reset(); };
    const cp = $('[data-copy]'); if (cp) cp.onclick = () => { navigator.clipboard?.writeText(location.href); toast('הקישור הועתק'); };
    // כניסה נסתרת: 5 לחיצות מהירות על ה-©
    let clicks = 0, t;
    $('#copy').onclick = () => { clicks++; clearTimeout(t); t = setTimeout(() => (clicks = 0), 1200); if (clicks >= 5) location.hash = '#/' + CONFIG.adminRoute; };
  }

  /* =========================================================
     ADMIN
     ========================================================= */
  const authed = () => ss.get('pg-auth') === '1';
  const A = '#/' + CONFIG.adminRoute;

  function renderAdmin(parts) {
    document.body.classList.add('is-admin');
    document.title = 'ניהול · Project Geek';
    if (!authed()) return renderLogin();
    const sec = parts[0] || 'dashboard';
    const views = {
      dashboard: adminDashboard, articles: adminArticles, article: () => adminArticleEditor(parts[1]),
      projects: adminProjects, project: () => adminProjectEditor(parts[1]), media: adminMedia, about: adminAbout, settings: adminSettings
    };
    const view = (views[sec] || adminDashboard)();
    const navSec = sec === 'article' ? (parts[1] === 'new' ? 'article-new' : 'articles') : sec === 'project' ? (parts[1] === 'new' ? 'project-new' : 'projects') : sec;
    const link = (key, href, ic, label) => `<a href="${A}${href}" class="${navSec === key ? 'on' : ''}"><span class="ic">${ic}</span>${label}</a>`;
    const drafts = DB.articles.filter((a) => a.status === 'draft').length;
    $('#app').innerHTML = `
    <div class="amobile"><span class="logo" style="font-size:18px"><span class="mark" style="width:30px;height:30px;font-size:12px">&lt;/&gt;</span>Studio</span><button class="iconbtn" id="sideBtn" style="background:none;color:#fff;border-color:#333">☰</button></div>
    <div class="admin">
      <aside class="side" id="side">
        <a href="${A}" class="logo"><span class="mark">&lt;/&gt;</span><span class="txt">geek<b>studio</b></span></a>
        ${link('dashboard', '', '◧', 'לוח בקרה')}
        <div class="grp">תוכן</div>
        ${link('articles', '/articles', '📰', `כתבות${drafts ? ` <span class="pill draft" style="margin-right:auto">${drafts}</span>` : ''}`)}
        ${link('article-new', '/article/new', '✍️', 'כתבה חדשה')}
        ${link('projects', '/projects', '🛠️', 'פרויקטים')}
        ${link('project-new', '/project/new', '➕', 'פרויקט חדש')}
        ${link('media', '/media', '📁', 'קבצים ומדיה')}
        <div class="grp">אתר</div>
        ${link('about', '/about', '👤', 'עמוד "קצת עליי"')}
        ${link('settings', '/settings', '⚙️', 'הגדרות')}
        <div class="spacer"></div>
        <a href="#/" target="_blank"><span class="ic">↗</span>צפייה באתר</a>
        <a href="#" id="logout"><span class="ic">⎋</span>יציאה</a>
      </aside>
      <section class="amain">${view.html}</section>
    </div>`;
    $('#logout').onclick = (e) => { e.preventDefault(); ss.del('pg-auth'); location.hash = '#/'; };
    $('#sideBtn').onclick = () => $('#side').classList.toggle('open');
    view.bind && view.bind();
  }

  function renderLogin() {
    $('#app').innerHTML = `
    <div class="login"><form id="loginForm" autocomplete="off">
      <div class="logo"><span class="mark">&lt;/&gt;</span><span class="txt" style="color:#fff">geek<b>studio</b></span></div>
      <p>אזור ניהול פרטי</p>
      <input type="password" id="pw" placeholder="סיסמה" aria-label="סיסמה" autofocus>
      <button class="btn">כניסה</button>
      <div class="hint">דמו מקומי · הסיסמה מוגדרת ב-app.js</div>
    </form></div>`;
    $('#loginForm').onsubmit = (e) => {
      e.preventDefault();
      if ($('#pw').value === CONFIG.adminPassword) { ss.set('pg-auth', '1'); route(); }
      else { toast('סיסמה שגויה', true); $('#pw').value = ''; }
    };
  }

  const atop = (title, sub, acts = '') => `<div class="atop"><div><h1>${title}</h1>${sub ? `<p>${sub}</p>` : ''}</div><div class="acts">${acts}</div></div>`;

  function adminDashboard() {
    const pubs = published();
    const views = DB.articles.reduce((s, a) => s + a.views, 0);
    const byCat = Object.entries(CATS).map(([k, c]) => ({ c, n: DB.articles.filter((a) => a.category === k).reduce((s, a) => s + a.views, 0) }));
    const maxV = Math.max(1, ...byCat.map((x) => x.n));
    const recent = [...DB.articles].sort((a, b) => b.date - a.date).slice(0, 6);
    return { html: `
      ${atop(`שלום, ${esc(DB.about.name)} 👋`, 'הנה מה שקורה ב-Project Geek', `<a class="btn" href="${A}/article/new">✍️ כתבה חדשה</a>`)}
      <div class="stats">
        <div class="stat" data-ic="📰"><div class="n">${pubs.length}</div><div class="l">כתבות שפורסמו</div></div>
        <div class="stat" data-ic="📝"><div class="n">${DB.articles.length - pubs.length}</div><div class="l">טיוטות</div></div>
        <div class="stat" data-ic="🛠️"><div class="n">${DB.projects.length}</div><div class="l">פרויקטים</div></div>
        <div class="stat" data-ic="👀"><div class="n">${views.toLocaleString('he-IL')}</div><div class="l">סה״כ צפיות</div></div>
      </div>
      <div class="dash2">
        <div class="panel"><h3>כתבות אחרונות <a class="btn ghost sm" href="${A}/articles">הכל</a></h3><div class="tscroll">${articlesTable(recent)}</div></div>
        <div style="display:grid;gap:20px;align-content:start">
          <div class="panel"><h3>פעולות מהירות</h3><div class="pb quick">
            <a href="${A}/article/new"><span>✍️</span>לכתוב כתבה</a>
            <a href="${A}/project/new"><span>🚀</span>לשתף פרויקט</a>
            <a href="${A}/media"><span>📤</span>להעלות קבצים</a></div></div>
          <div class="panel"><h3>צפיות לפי מדור</h3><div class="pb bars">${byCat.map((x) => `<div class="r"><span>${x.c.name}</span><div class="bt"><i style="width:${(x.n / maxV) * 100}%;background:linear-gradient(90deg,${x.c.c1},${x.c.c2})"></i></div><span class="mono">${x.n}</span></div>`).join('')}</div></div>
        </div>
      </div>`, bind: bindArticleRows };
  }

  function articlesTable(list) {
    if (!list.length) return '<div class="empty"><b>✍️</b>אין כתבות עדיין</div>';
    return `<table class="table"><thead><tr><th>כתבה</th><th>מדור</th><th>סטטוס</th><th>צפיות</th><th>תאריך</th><th></th></tr></thead><tbody>
      ${list.map((a) => `<tr><td><div class="t">${cover(a)}<span>${esc(a.title)}${a.featured ? ' ⭐' : ''}</span></div></td><td>${esc(catOf(a).name)}</td>
        <td><span class="pill ${a.status === 'published' ? 'live' : 'draft'}">${a.status === 'published' ? 'פורסם' : 'טיוטה'}</span></td>
        <td class="mono">${a.views}</td><td style="white-space:nowrap">${fmtDate(a.date)}</td>
        <td><div class="row-acts"><a class="btn ghost sm" href="${A}/article/${a.id}">עריכה</a><a class="btn ghost sm" href="#/article/${a.id}" target="_blank">צפייה</a><button class="btn ghost sm" data-del-article="${a.id}" title="מחיקה">🗑</button></div></td></tr>`).join('')}
    </tbody></table>`;
  }
  function bindArticleRows() {
    $$('[data-del-article]').forEach((b) => b.onclick = () => {
      const a = DB.articles.find((x) => x.id === b.dataset.delArticle);
      if (a && confirm(`למחוק את "${a.title}"?`)) { DB.articles = DB.articles.filter((x) => x !== a); save(); toast('הכתבה נמחקה'); route(); }
    });
  }

  function adminArticles() {
    const list = [...DB.articles].sort((a, b) => b.date - a.date);
    return { html: `${atop('כתבות', `${list.length} כתבות במערכת`, `<a class="btn" href="${A}/article/new">✍️ כתבה חדשה</a>`)}<div class="panel tscroll">${articlesTable(list)}</div>`, bind: bindArticleRows };
  }

  // ---- Rich text editor ----
  const toolbarHTML = `<div class="toolbar">
    <button type="button" data-cmd="formatBlock" data-v="h2" title="כותרת">H2</button>
    <button type="button" data-cmd="formatBlock" data-v="h3" title="כותרת משנה">H3</button>
    <button type="button" data-cmd="formatBlock" data-v="p" title="פסקה">¶</button>
    <span class="sep"></span>
    <button type="button" data-cmd="bold" title="מודגש"><b>B</b></button>
    <button type="button" data-cmd="italic" title="נטוי"><i>I</i></button>
    <button type="button" data-cmd="underline" title="קו תחתון"><u>U</u></button>
    <span class="sep"></span>
    <button type="button" data-cmd="insertUnorderedList" title="רשימה">• רשימה</button>
    <button type="button" data-cmd="insertOrderedList" title="רשימה ממוספרת">1. רשימה</button>
    <button type="button" data-cmd="formatBlock" data-v="blockquote" title="ציטוט">❝ ציטוט</button>
    <button type="button" data-cmd="formatBlock" data-v="pre" title="קוד">&lt;/&gt; קוד</button>
    <span class="sep"></span>
    <button type="button" data-act="link" title="קישור">🔗 קישור</button>
    <button type="button" data-act="image" title="תמונה">🖼 תמונה</button>
    <button type="button" data-act="file" title="קובץ להורדה">📎 קובץ</button>
    <input type="file" id="rteImg" accept="image/*" hidden><input type="file" id="rteFile" hidden>
  </div>`;
  function bindRTE(ed) {
    let range = null;
    const keep = () => { const s = getSelection(); if (s.rangeCount && ed.contains(s.anchorNode)) range = s.getRangeAt(0); };
    const restore = () => { ed.focus(); if (range) { const s = getSelection(); s.removeAllRanges(); s.addRange(range); } };
    ed.addEventListener('keyup', keep); ed.addEventListener('mouseup', keep); ed.addEventListener('blur', keep);
    $$('.toolbar [data-cmd]').forEach((b) => b.onmousedown = (e) => { e.preventDefault(); document.execCommand(b.dataset.cmd, false, b.dataset.v ? `<${b.dataset.v}>` : null); });
    $('.toolbar [data-act="link"]').onmousedown = (e) => { e.preventDefault(); keep(); const u = prompt('כתובת הקישור:', 'https://'); if (u) { restore(); document.execCommand('createLink', false, u); } };
    $('.toolbar [data-act="image"]').onmousedown = (e) => { e.preventDefault(); keep(); $('#rteImg').click(); };
    $('.toolbar [data-act="file"]').onmousedown = (e) => { e.preventDefault(); keep(); $('#rteFile').click(); };
    $('#rteImg').onchange = async (e) => { const f = e.target.files[0]; if (!f) return; const d = await readImage(f, 1200); restore(); document.execCommand('insertImage', false, d); e.target.value = ''; };
    $('#rteFile').onchange = async (e) => {
      const f = e.target.files[0]; if (!f) return; const m = await toMedia(f); if (!m) return;
      DB.media.push(m); restore();
      document.execCommand('insertHTML', false, `<p><a class="file-link" href="${m.data}" download="${esc(m.name)}">📎 ${esc(m.name)} · ${fsize(m.size)}</a></p>`);
      e.target.value = ''; toast('הקובץ צורף ונשמר בספריית המדיה');
    };
  }
  function bindDrop(zone, input, onFiles) {
    zone.addEventListener('dragover', (e) => { e.preventDefault(); zone.classList.add('over'); });
    zone.addEventListener('dragleave', () => zone.classList.remove('over'));
    zone.addEventListener('drop', (e) => { e.preventDefault(); zone.classList.remove('over'); onFiles([...e.dataTransfer.files]); });
    input.onchange = () => { onFiles([...input.files]); input.value = ''; };
  }
  function coverField(state) {
    return `<div class="field"><label>תמונה ראשית</label><div id="coverBox"></div>
      <label class="drop" id="coverDrop"><b>🖼</b>גרור תמונה או לחץ לבחירה<input type="file" id="coverInp" accept="image/*" hidden></label>
      <small>בלי תמונה – יוצג עיצוב גרפי אוטומטי</small></div>`;
  }
  function bindCover(state) {
    const paint = () => {
      $('#coverBox').innerHTML = state.cover ? `<div class="cover-prev"><div class="cover"><img src="${state.cover}" alt=""></div><button type="button" class="btn danger sm x" id="coverX">הסרה</button></div>` : '';
      const x = $('#coverX'); if (x) x.onclick = () => { state.cover = null; paint(); };
    };
    paint();
    bindDrop($('#coverDrop'), $('#coverInp'), async (files) => { const f = files.find((f) => f.type.startsWith('image/')); if (f) { state.cover = await readImage(f); paint(); } });
  }

  function adminArticleEditor(id) {
    const isNew = id === 'new' || !id;
    const src = isNew ? { id: uid(), title: '', subtitle: '', category: 'ai', body: '', tags: [], author: DB.about.name, date: Date.now(), status: 'draft', featured: false, views: 0, cover: null } : DB.articles.find((a) => a.id === id);
    if (!src) return { html: '<div class="empty"><b>?</b>הכתבה לא נמצאה</div>' };
    const st = clone(src);
    return {
      html: `
      ${atop(isNew ? 'כתבה חדשה' : 'עריכת כתבה', isNew ? 'כתוב, עצב ופרסם' : `נוצרה ${fmtDate(st.date)} · ${st.views} צפיות`,
        `${!isNew ? `<a class="btn ghost" href="#/article/${st.id}" target="_blank">👁 תצוגה</a>` : ''}<button class="btn ghost" data-save="draft">שמירת טיוטה</button><button class="btn" data-save="published">🚀 פרסום</button>`)}
      <div class="editor">
        <div class="panel"><div class="pb">
          <input class="inp title-inp" id="f-title" placeholder="כותרת הכתבה" value="${esc(st.title)}">
          <input class="inp sub-inp" id="f-sub" placeholder="כותרת משנה – משפט אחד שמסביר על מה הכתבה" value="${esc(st.subtitle)}">
          <div class="rte">${toolbarHTML}<div class="prose" id="f-body" contenteditable="true" data-ph="מתחילים לכתוב כאן…">${st.body}</div></div>
        </div></div>
        <div class="sticky-side">
          <div class="panel"><h3>פרסום</h3><div class="pb">
            <div class="field"><label>סטטוס</label><div class="seg">
              <label><input type="radio" name="status" value="draft" ${st.status !== 'published' ? 'checked' : ''}><span>טיוטה</span></label>
              <label><input type="radio" name="status" value="published" ${st.status === 'published' ? 'checked' : ''}><span>מפורסם</span></label></div></div>
            <label class="switch">⭐ כתבה ראשית בעמוד הבית<input type="checkbox" id="f-feat" ${st.featured ? 'checked' : ''}></label>
            ${!isNew ? '<button class="btn ghost sm" id="delBtn" style="width:100%;color:var(--hot);margin-top:8px">מחיקת הכתבה</button>' : ''}
          </div></div>
          <div class="panel"><h3>פרטים</h3><div class="pb">
            <div class="field"><label>מדור</label><select class="inp sel" id="f-cat">${Object.entries(CATS).map(([k, c]) => `<option value="${k}" ${st.category === k ? 'selected' : ''}>${c.name}</option>`).join('')}</select></div>
            <div class="field"><label>תגיות</label><input class="inp" id="f-tags" value="${esc(st.tags.join(', '))}" placeholder="AI, סייבר, מדריך"><small>מופרדות בפסיק</small></div>
            <div class="field"><label>כותב</label><input class="inp" id="f-author" value="${esc(st.author)}"></div>
            ${coverField(st)}
          </div></div>
        </div>
      </div>`,
      bind() {
        bindRTE($('#f-body')); bindCover(st);
        const collect = (status) => {
          st.title = $('#f-title').value.trim(); st.subtitle = $('#f-sub').value.trim();
          st.body = $('#f-body').innerHTML; st.category = $('#f-cat').value; st.author = $('#f-author').value.trim() || DB.about.name;
          st.tags = $('#f-tags').value.split(',').map((t) => t.trim()).filter(Boolean); st.featured = $('#f-feat').checked;
          st.status = status || $('input[name=status]:checked').value;
          if (st.status === 'published' && src.status !== 'published') st.date = Date.now();
        };
        $$('[data-save]').forEach((b) => b.onclick = () => {
          collect(b.dataset.save);
          if (!st.title) { toast('צריך כותרת', true); $('#f-title').focus(); return; }
          const i = DB.articles.findIndex((a) => a.id === st.id);
          if (i >= 0) DB.articles[i] = st; else DB.articles.push(st);
          if (save()) { toast(st.status === 'published' ? 'הכתבה פורסמה 🚀' : 'הטיוטה נשמרה'); location.hash = `${A}/articles`; }
        });
        const d = $('#delBtn'); if (d) d.onclick = () => { if (confirm('למחוק את הכתבה?')) { DB.articles = DB.articles.filter((a) => a.id !== st.id); save(); toast('נמחק'); location.hash = `${A}/articles`; } };
      }
    };
  }

  function adminProjects() {
    const list = [...DB.projects].sort((a, b) => b.date - a.date);
    return {
      html: `${atop('פרויקטים', `${list.length} פרויקטים`, `<a class="btn" href="${A}/project/new">➕ פרויקט חדש</a>`)}
      <div class="panel tscroll">${list.length ? `<table class="table"><thead><tr><th>פרויקט</th><th>סטטוס</th><th>טכנולוגיות</th><th>קבצים</th><th></th></tr></thead><tbody>
      ${list.map((p) => `<tr><td><div class="t">${cover(p)}<span style="direction:ltr">${esc(p.title)}</span></div></td><td><span class="pill ${p.status}">${STATUS[p.status]}</span></td>
      <td><div class="stack">${p.stack.slice(0, 3).map((t) => `<span class="tag">${esc(t)}</span>`).join('')}</div></td><td class="mono">${p.files.length}</td>
      <td><div class="row-acts"><a class="btn ghost sm" href="${A}/project/${p.id}">עריכה</a><a class="btn ghost sm" href="#/project/${p.id}" target="_blank">צפייה</a><button class="btn ghost sm" data-del-proj="${p.id}">🗑</button></div></td></tr>`).join('')}
      </tbody></table>` : '<div class="empty"><b>🚀</b>אין פרויקטים</div>'}</div>`,
      bind() {
        $$('[data-del-proj]').forEach((b) => b.onclick = () => {
          const p = DB.projects.find((x) => x.id === b.dataset.delProj);
          if (p && confirm(`למחוק את "${p.title}"?`)) { DB.projects = DB.projects.filter((x) => x !== p); save(); toast('נמחק'); route(); }
        });
      }
    };
  }

  const PALETTES = [['#6a5cff', '#00c2ff'], ['#05261c', '#00c98a'], ['#ff5a36', '#ffb347'], ['#ff2e7e', '#7a3dff'], ['#12224a', '#2f6bff'], ['#07081f', '#5a46d6']];
  function adminProjectEditor(id) {
    const isNew = id === 'new' || !id;
    const src = isNew ? { id: uid(), title: '', short: '', body: '', status: 'wip', stack: [], github: '', demo: '', cover: null, files: [], date: Date.now(), featured: false, palette: PALETTES[DB.projects.length % PALETTES.length] } : DB.projects.find((p) => p.id === id);
    if (!src) return { html: '<div class="empty"><b>?</b>הפרויקט לא נמצא</div>' };
    const st = clone(src);
    return {
      html: `
      ${atop(isNew ? 'פרויקט חדש' : 'עריכת פרויקט', 'שתף את מה שבנית – עם קוד, קבצים וקישורים', `<button class="btn" id="saveProj">💾 שמירה</button>`)}
      <div class="editor">
        <div class="panel"><div class="pb">
          <input class="inp title-inp" id="p-title" placeholder="שם הפרויקט" value="${esc(st.title)}">
          <input class="inp sub-inp" id="p-short" placeholder="תיאור קצר במשפט אחד" value="${esc(st.short)}">
          <div class="rte">${toolbarHTML}<div class="prose" id="f-body" contenteditable="true" data-ph="ספר על הפרויקט: מה הוא עושה, איך בנית אותו, מה למדת…">${st.body}</div></div>
          <div class="field" style="margin-top:20px"><label>📎 קבצים להורדה</label><div class="files" id="pfiles"></div>
            <label class="drop" id="pDrop" style="margin-top:8px"><b>📤</b>גרור קבצים לכאן (zip, pdf, קוד…) או לחץ לבחירה<input type="file" id="pInp" multiple hidden></label></div>
        </div></div>
        <div class="sticky-side">
          <div class="panel"><h3>הגדרות</h3><div class="pb">
            <div class="field"><label>סטטוס</label><div class="seg">${Object.entries(STATUS).map(([k, v]) => `<label><input type="radio" name="pstatus" value="${k}" ${st.status === k ? 'checked' : ''}><span>${v}</span></label>`).join('')}</div></div>
            <label class="switch">⭐ להציג ראשון<input type="checkbox" id="p-feat" ${st.featured ? 'checked' : ''}></label>
            <div class="field"><label>טכנולוגיות</label><input class="inp" id="p-stack" value="${esc(st.stack.join(', '))}" placeholder="React, Node.js, Azure" style="direction:ltr;text-align:right"></div>
            <div class="field"><label>קישור GitHub</label><input class="inp" id="p-gh" value="${esc(st.github)}" placeholder="https://github.com/…" style="direction:ltr"></div>
            <div class="field"><label>קישור לדמו</label><input class="inp" id="p-demo" value="${esc(st.demo)}" placeholder="https://…" style="direction:ltr"></div>
            ${coverField(st)}
          </div></div>
        </div>
      </div>`,
      bind() {
        bindRTE($('#f-body')); bindCover(st);
        const paintFiles = () => {
          $('#pfiles').innerHTML = st.files.map((f, i) => `<div class="file"><span class="ic">${esc(ext(f.name))}</span><span class="nm"><b>${esc(f.name)}</b><small>${fsize(f.size)}</small></span><button type="button" class="btn ghost sm" data-rm="${i}">הסרה</button></div>`).join('');
          $$('[data-rm]').forEach((b) => b.onclick = () => { st.files.splice(+b.dataset.rm, 1); paintFiles(); });
        };
        paintFiles();
        bindDrop($('#pDrop'), $('#pInp'), async (files) => {
          for (const f of files) { const m = await toMedia(f); if (m) st.files.push({ id: m.id, name: m.name, size: m.size, type: m.type, data: m.data }); }
          paintFiles();
        });
        $('#saveProj').onclick = () => {
          st.title = $('#p-title').value.trim(); st.short = $('#p-short').value.trim(); st.body = $('#f-body').innerHTML;
          st.status = $('input[name=pstatus]:checked').value; st.featured = $('#p-feat').checked;
          st.stack = $('#p-stack').value.split(',').map((t) => t.trim()).filter(Boolean);
          st.github = $('#p-gh').value.trim(); st.demo = $('#p-demo').value.trim(); st.date = Date.now();
          if (!st.title) { toast('צריך שם לפרויקט', true); return; }
          const i = DB.projects.findIndex((p) => p.id === st.id);
          if (i >= 0) DB.projects[i] = st; else DB.projects.push(st);
          if (save()) { toast('הפרויקט נשמר 🚀'); location.hash = `${A}/projects`; }
        };
      }
    };
  }

  function adminMedia() {
    const used = DB.media.reduce((s, m) => s + m.data.length, 0);
    return {
      html: `${atop('קבצים ומדיה', `${DB.media.length} קבצים · ${fsize(used * 0.75)} בשימוש`, '')}
      <label class="drop" id="mDrop" style="padding:36px;margin-bottom:22px"><b>📤</b>גרור קבצים לכאן או לחץ להעלאה<br><small>תמונות, PDF, ZIP, קוד – בדמו המקומי עד 3MB לקובץ</small><input type="file" id="mInp" multiple hidden></label>
      ${DB.media.length ? `<div class="media-grid">${[...DB.media].reverse().map((m) => `<div class="mitem"><a class="th" href="${m.data}" download="${esc(m.name)}">${m.type.startsWith('image/') ? `<img src="${m.data}" alt="">` : esc(ext(m.name))}</a>
        <div class="inf"><b>${esc(m.name)}</b><div class="r"><span>${fsize(m.size)}</span><button data-mdel="${m.id}">מחיקה</button></div></div></div>`).join('')}</div>` : '<div class="empty"><b>🗂️</b>עוד לא הועלו קבצים</div>'}`,
      bind() {
        bindDrop($('#mDrop'), $('#mInp'), async (files) => {
          let n = 0; for (const f of files) { const m = await toMedia(f); if (m) { DB.media.push(m); n++; } }
          if (n && save()) { toast(`${n} קבצים הועלו`); route(); }
        });
        $$('[data-mdel]').forEach((b) => b.onclick = () => { if (confirm('למחוק את הקובץ?')) { DB.media = DB.media.filter((m) => m.id !== b.dataset.mdel); save(); route(); } });
      }
    };
  }

  function adminAbout() {
    const ab = clone(DB.about);
    return {
      html: `${atop('עמוד "קצת עליי"', 'מה שהגולשים יראו עליך', `<a class="btn ghost" href="#/about" target="_blank">👁 תצוגה</a><button class="btn" id="saveAbout">💾 שמירה</button>`)}
      <div class="editor">
        <div class="panel"><div class="pb">
          <div class="field"><label>שם</label><input class="inp" id="ab-name" value="${esc(ab.name)}"></div>
          <div class="field"><label>תפקיד / שורת תיאור</label><input class="inp" id="ab-role" value="${esc(ab.role)}"></div>
          <div class="field"><label>ביוגרפיה</label><div class="rte">${toolbarHTML}<div class="prose" id="f-body" contenteditable="true" style="min-height:200px">${ab.bio}</div></div></div>
          <div class="field"><label>הדרך שלי (ציר זמן)</label><div id="tl"></div><button type="button" class="btn ghost sm" id="tlAdd">+ הוספת שורה</button></div>
        </div></div>
        <div class="sticky-side"><div class="panel"><h3>פרטים</h3><div class="pb">
          <div class="field"><label>תמונת פרופיל</label><div style="display:flex;gap:12px;align-items:center"><div class="avatar" id="avPrev" style="width:64px;height:64px;font-size:24px"></div>
            <label class="btn ghost sm">העלאה<input type="file" id="avInp" accept="image/*" hidden></label><button type="button" class="btn ghost sm" id="avX">הסרה</button></div></div>
          <div class="field"><label>כישורים</label><input class="inp" id="ab-skills" value="${esc(ab.skills.join(', '))}" style="direction:ltr;text-align:right"><small>מופרדים בפסיק</small></div>
          <div class="field"><label>GitHub</label><input class="inp" id="ab-gh" value="${esc(ab.links.github)}" style="direction:ltr"></div>
          <div class="field"><label>LinkedIn</label><input class="inp" id="ab-li" value="${esc(ab.links.linkedin)}" style="direction:ltr"></div>
          <div class="field"><label>מייל</label><input class="inp" id="ab-mail" value="${esc(ab.links.email)}" style="direction:ltr"></div>
        </div></div></div>
      </div>`,
      bind() {
        bindRTE($('#f-body'));
        const paintAv = () => { $('#avPrev').innerHTML = ab.avatar ? `<img src="${ab.avatar}" alt="">` : esc(($('#ab-name').value || '?').slice(0, 1)); };
        paintAv();
        $('#avInp').onchange = async (e) => { const f = e.target.files[0]; if (f) { ab.avatar = await readImage(f, 600); paintAv(); } };
        $('#avX').onclick = () => { ab.avatar = null; paintAv(); };
        const readTl = () => $$('.tl-row').map((r) => ({ year: r.children[0].value, title: r.children[1].value, text: r.children[2].value }));
        const paintTl = () => {
          $('#tl').innerHTML = ab.timeline.map((t, i) => `<div class="tl-row"><input class="inp" value="${esc(t.year)}" placeholder="שנה"><input class="inp" value="${esc(t.title)}" placeholder="כותרת"><input class="inp" value="${esc(t.text)}" placeholder="תיאור"><button type="button" class="btn ghost sm" data-tlrm="${i}" style="height:44px">✕</button></div>`).join('');
          $$('[data-tlrm]').forEach((b) => b.onclick = () => { ab.timeline = readTl(); ab.timeline.splice(+b.dataset.tlrm, 1); paintTl(); });
        };
        paintTl();
        $('#tlAdd').onclick = () => { ab.timeline = readTl(); ab.timeline.push({ year: String(new Date().getFullYear()), title: '', text: '' }); paintTl(); };
        $('#saveAbout').onclick = () => {
          ab.name = $('#ab-name').value.trim(); ab.role = $('#ab-role').value.trim(); ab.bio = $('#f-body').innerHTML;
          ab.skills = $('#ab-skills').value.split(',').map((s) => s.trim()).filter(Boolean);
          ab.links = { github: $('#ab-gh').value.trim(), linkedin: $('#ab-li').value.trim(), email: $('#ab-mail').value.trim() };
          ab.timeline = readTl().filter((t) => t.title || t.text);
          DB.about = ab; if (save()) toast('עמוד "קצת עליי" עודכן');
        };
      }
    };
  }

  function adminSettings() {
    return {
      html: `${atop('הגדרות', 'הגדרות כלליות של האתר', `<button class="btn" id="saveSet">💾 שמירה</button>`)}
      <div style="display:grid;gap:20px;max-width:720px">
        <div class="panel"><h3>כללי</h3><div class="pb">
          <div class="field"><label>סלוגן האתר</label><input class="inp" id="s-tag" value="${esc(DB.settings.tagline)}"></div>
          <label class="switch">פס מבזקים רץ בראש האתר<input type="checkbox" id="s-tick" ${DB.settings.ticker ? 'checked' : ''}></label>
        </div></div>
        <div class="panel"><h3>גישה לממשק הניהול</h3><div class="pb" style="font-size:15px;color:var(--ink-2)">
          <p style="margin-top:0">אין קישור לממשק מהאתר. נכנסים דרך הכתובת <code class="mono" style="direction:ltr;display:inline-block">#/${CONFIG.adminRoute}</code> או ב-5 לחיצות מהירות על ה-© בפוטר.</p>
          <p style="margin-bottom:0">כדי לשנות כתובת או סיסמה – ערוך את <code class="mono">CONFIG</code> בראש <code class="mono">app.js</code>. בשלב Azure זה יוחלף בהתחברות מאובטחת (למשל Entra ID).</p>
        </div></div>
        <div class="panel"><h3>נתונים</h3><div class="pb" style="display:flex;gap:10px;flex-wrap:wrap">
          <button class="btn ghost" id="exp">⬇ ייצוא גיבוי (JSON)</button>
          <label class="btn ghost">⬆ ייבוא גיבוי<input type="file" id="imp" accept="application/json" hidden></label>
          <button class="btn danger" id="reset">איפוס לתוכן הדמו</button>
        </div></div>
      </div>`,
      bind() {
        $('#saveSet').onclick = () => { DB.settings.tagline = $('#s-tag').value.trim(); DB.settings.ticker = $('#s-tick').checked; if (save()) toast('ההגדרות נשמרו'); };
        $('#exp').onclick = () => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(DB, null, 2)], { type: 'application/json' })); a.download = 'project-geek-backup.json'; a.click(); };
        $('#imp').onchange = async (e) => { const f = e.target.files[0]; if (!f) return; try { const d = JSON.parse(await f.text()); if (!d.articles) throw 0; DB = d; save(); toast('הגיבוי יובא'); route(); } catch (err) { toast('קובץ לא תקין', true); } };
        $('#reset').onclick = () => { if (confirm('למחוק את כל השינויים ולחזור לתוכן הדמו?')) { DB = clone(window.SEED); save(); toast('אופס'); route(); } };
      }
    };
  }

  /* ---- Router ---- */
  function route() {
    const h = location.hash.replace(/^#\/?/, '');
    const [path, qs] = h.split('?');
    const parts = path.split('/').filter(Boolean);
    const q = new URLSearchParams(qs || '');
    window.scrollTo(0, 0);
    if (parts[0] === CONFIG.adminRoute) return renderAdmin(parts.slice(1));
    document.body.classList.remove('is-admin');
    document.title = 'Project Geek – חדשות טכנולוגיה ופרויקטים';
    const pages = { '': pageHome, news: () => pageNews(q), article: () => pageArticle(parts[1]), projects: () => pageProjects(q), project: () => pageProject(parts[1]), about: pageAbout };
    const key = parts[0] || '';
    const html = (pages[key] || page404)();
    const active = key === '' ? 'home' : key === 'article' ? 'news' : key === 'project' ? 'projects' : key;
    $('#app').innerHTML = shell(html, active);
    bindPublic();
  }
  window.addEventListener('hashchange', route);
  route();
})();
