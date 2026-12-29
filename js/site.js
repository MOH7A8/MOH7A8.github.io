(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const preview = !!document.body.dataset.preview, still = document.body.dataset.still, relay = document.body.dataset.relay, rtl = document.documentElement.dir === 'rtl';

  /* ---------- قياس الزيارات: من غير كوكيز ---------- */
  const send = (kind, label = '', val = 0) => {
    if (preview || still || navigator.webdriver) return;
    const data = JSON.stringify({ kind, label, val, path: location.pathname, ref: kind === 'view' ? document.referrer : '', w: innerWidth });
    if (!navigator.sendBeacon?.('/api/e', data)) fetch('/api/e', { method: 'POST', body: data, keepalive: true }).catch(() => {});
  };
  function trackVisit() {
    send('view');
    let seen = document.hidden ? 0 : performance.now(), total = 0, sent = 0;
    addEventListener('visibilitychange', () => {
      if (!document.hidden) { seen = performance.now(); return; }
      total += performance.now() - seen;
      const s = Math.min(1800, Math.round(total / 1000));
      if (s > sent) { send('time', '', s - sent); sent = s; }
    });
    addEventListener('click', (e) => { const a = e.target.closest?.('[data-track]'); if (a) send('click', a.dataset.track + (a.dataset.label ? ' | ' + a.dataset.label : '')); });
  }

  /* ---------- أول الصفحة: كل تخصص بيبدّل الشغل اللي حوالين موحا ---------- */
  function initHero() {
    const box = $('[data-hero]'); if (!box || !$('[data-hold]', box)) return;
    const sets = $$('[data-set]', box), tabs = $$('[data-spec]', box), hold = $('[data-hold]', box); let k = 0, timer, near = true, held = false;
    const show = (i) => { k = i % sets.length; sets.forEach((s, n) => { s.hidden = n !== k; }); tabs.forEach((t, n) => t.setAttribute('aria-pressed', n === k)); };
    const plan = () => { clearInterval(timer); hold.setAttribute('aria-pressed', held); if (near && !held && !calm) timer = setInterval(() => { if (!document.hidden && !$('.pics:hover, .pics :focus-visible', box)) show(k + 1); }, 4500); };
    // أول ما الزائر يختار بنفسه، التبديل التلقائي بيقف
    tabs.forEach((t, i) => t.addEventListener('click', () => { show(i); held = true; plan(); send('click', 'spec | ' + $('strong', t).textContent); }));
    if (calm) return;
    hold.hidden = false; hold.addEventListener('click', () => { held = !held; plan(); });
    new IntersectionObserver((list) => { near = list[0].isIntersecting; plan(); }, { threshold: .15 }).observe(box);
  }

  /* ---------- المشوار: النقطة الصفرا بتنزل مع السكرول، والسكرول نفسه حر ---------- */
  function initTrip() {
    const list = $('.trip'); if (!list || calm) return;
    const stops = $$('li', list), dot = document.createElement('i'); let q = 0, on = -1;
    dot.className = 'dot'; dot.setAttribute('aria-hidden', 'true'); dot.innerHTML = '<b></b><b></b>'; list.append(dot); list.classList.add('live');
    const draw = () => {
      q = 0; const r = list.getBoundingClientRect(); if (r.bottom < -200 || r.top > innerHeight + 200) return;
      const last = stops.at(-1).offsetTop, y = Math.max(0, Math.min(last, innerHeight * .5 - r.top)); list.style.setProperty('--y', y + 'px');
      let now = 0; stops.forEach((s, i) => { const hit = s.offsetTop <= y + 4; if (hit) now = i; s.classList.toggle('past', hit); });
      if (now !== on) { on = now; stops.forEach((s, i) => s.classList.toggle('here', i === now)); dot.classList.remove('hop'); dot.getBoundingClientRect(); dot.classList.add('hop'); }
    };
    const ask = () => { q ||= requestAnimationFrame(draw); };
    addEventListener('scroll', ask, { passive: true }); addEventListener('resize', ask); draw();
  }

  /* ---------- عيون 7 و ح بتبص على الماوس ---------- */
  function initLook() {
    const arts = $$('[data-look]'); if (!arts.length || !matchMedia('(hover:hover) and (prefers-reduced-motion:no-preference)').matches) return;
    addEventListener('pointermove', (e) => {
      const k = (v) => Math.max(-6, Math.min(6, v / 60)).toFixed(1) + 'px';
      arts.forEach((art) => { const r = art.getBoundingClientRect(); if (r.bottom < 0 || r.top > innerHeight) return; art.style.setProperty('--lx', k(e.clientX - r.left - r.width / 2)); art.style.setProperty('--ly', k(e.clientY - r.top - r.height / 2)); });
    }, { passive: true });
  }

  /* ---------- الظهور: الحركة بتستنى لحد ما العنصر يوصل للشاشة ---------- */
  const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
  function initReveal() {
    if (calm) return;
    const io = new IntersectionObserver((list) => list.forEach((x) => { if (x.isIntersecting) { io.unobserve(x.target); x.target.classList.remove('wait'); x.target.dispatchEvent(new Event('seen')); } }), { threshold: .25 });
    $$('[data-reveal]').forEach((el) => { if (el.getBoundingClientRect().top > innerHeight) el.classList.add('wait'); io.observe(el); });
  }

  /* ---------- فولدرات الشغل: واحد مفتوح في المرة ---------- */
  function initFiles() {
    const files = $$('[data-files] a'); if (!files.length) return;
    const boxes = files.map((a) => document.getElementById(a.hash.slice(1))); let now = -1;
    const open = (k) => { now = k; files.forEach((a, i) => { a.setAttribute('aria-expanded', i === k); boxes[i].hidden = i !== k; }); };
    const shut = () => { const a = files[now]; open(-1); history.replaceState(null, '', location.pathname + location.search); a.scrollIntoView({ block: 'center', behavior: 'instant' }); a.focus({ preventScroll: true }); };
    // لينك لفولدر أو لمشروع جواه: #f-… أو #p-…
    const fromHash = (move) => { const el = location.hash.length > 1 && document.getElementById(decodeURIComponent(location.hash.slice(1))), k = el ? boxes.findIndex((b) => b.contains(el)) : -1; if (k < 0) return; open(k); if (move) el.scrollIntoView({ behavior: 'instant' }); };
    files.forEach((a, k) => a.addEventListener('click', (e) => {
      if (e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault(); if (now === k) { shut(); return; }
      open(k); history.replaceState(null, '', a.hash); boxes[k].focus({ preventScroll: true }); boxes[k].scrollIntoView(); send('click', 'folder | ' + $('strong', a).textContent);
    }));
    boxes.forEach((b) => { const x = $('[data-shut]', b); x.hidden = false; x.addEventListener('click', shut); });
    open(-1); fromHash(performance.getEntriesByType('navigation')[0]?.type !== 'back_forward'); addEventListener('hashchange', () => fromHash(true));
  }

  /* ---------- كارت المشروع: الصورة المختارة، واختبار المقاس ---------- */
  function initShow() {
    $$('[data-show]').forEach((show) => {
      const main = $('[data-main]', show), picks = $$('[data-pick]', show);
      picks.forEach((b) => b.addEventListener('click', () => {
        const t = $('img', b); picks.forEach((x) => x.setAttribute('aria-pressed', x === b));
        if (t.srcset) main.srcset = t.srcset; else main.removeAttribute('srcset');
        main.src = t.getAttribute('src'); main.alt = b.getAttribute('aria-label').replace(/^[^:]*:\s*/, ''); show.dispatchEvent(new Event('pick'));
        if (!calm) main.animate([{ transform: 'scale(.94) rotate(-1.5deg)' }, { transform: 'none' }], { duration: 350, easing: 'cubic-bezier(.2,.7,.1,1)' });
      }));
    });
    $$('[data-scale]').forEach((box) => {
      const MIN = 168, stage = $('.stage', box), img = $('[data-main]', box), range = $('input', box), out = $('output b', box);
      const draw = () => { const full = stage.clientWidth; if (!full) return; const w = Math.round(MIN + (full - MIN) * range.value / 100); img.style.setProperty('--px', w + 'px'); out.textContent = w; range.setAttribute('aria-valuetext', w + ' px'); };
      range.addEventListener('input', draw); new ResizeObserver(draw).observe(stage); $('[data-show]', box).addEventListener('pick', () => { range.value = 100; draw(); });
    });
    // الكروت لازقة فوق بعض: لو الكيبورد راح لكارت متغطي نرجعله
    $$('.box').forEach((box) => box.addEventListener('focusin', (e) => {
      const card = e.target.closest('.pj'); if (!card || !e.target.matches(':focus-visible')) return;
      const r = e.target.getBoundingClientRect(), top = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
      // السكرول الناعم ممكن يكون لسه ماوصلش، فالعنصر اللي بره الشاشة (top فاضي) بنرجعله برضه
      if (card.contains(top) || (!top && getComputedStyle(card).position !== 'sticky')) return;
      card.previousElementSibling.scrollIntoView({ behavior: 'instant' }); e.target.scrollIntoView({ block: 'nearest', behavior: 'instant' });
    }));
  }

  /* ---------- سبورة المدرسين: كومة بتترمي أو تتفرد ---------- */
  function initDeck() {
    $$('[data-deck]').forEach((box) => {
      const list = $('.deck', box), cards = $$('li', list), now = $('[data-now]', box), spread = $('[data-spread]', box), next = $('[data-throw]', box), guys = $$('.guy', box);
      const ease = 'cubic-bezier(.2,.7,.1,1)'; let order = [...cards], open = false, busy = false, used = false;
      if (cards.length < 2) return;
      // اللي تحت سادس كارت مستخبي، فصورته ماتنزلش غير لما دورها يقرّب
      const draw = (keep) => order.forEach((li, i) => { li.style.setProperty('--i', i); li.style.zIndex = cards.length - i; li.inert = !open && i > 0; const off = !open && i > 5 && li !== keep; if (li.hidden && !off) li.style.animation = 'none'; li.hidden = off; });
      const hop = () => guys.forEach((g, i) => { g.classList.remove('hop'); g.getBoundingClientRect(); setTimeout(() => g.classList.add('hop'), i * 90); });
      const toss = async (dir = 1, x = 0, y = 0) => {
        if (busy || open) return; busy = true; const li = order[0], far = dir * list.clientWidth * .95; hop();
        if (!calm) await li.animate([{ translate: `${x}px ${y}px`, rotate: `${x / 24}deg` }, { translate: `${far}px ${y - 60}px`, rotate: `${dir * 22}deg` }], { duration: 260, easing: 'ease-out' }).finished;
        order.push(order.shift()); li.style.translate = li.style.rotate = ''; draw(li);
        if (!calm) await li.animate([{ translate: `${far}px -60px`, rotate: `${dir * 22}deg` }, { translate: '0 0' }], { duration: 420, easing: ease }).finished;
        draw(); busy = false; if (used) now.textContent = $('img', order[0]).alt;
      };
      list.classList.add('pile'); cards.forEach((li, i) => li.style.setProperty('--n', Math.max(0, 6 - i))); draw(); $('.deck-ctl', box).hidden = false;
      next.addEventListener('click', () => { used = true; toss(document.dir === 'rtl' ? -1 : 1); });
      spread.addEventListener('click', () => {
        if (busy) return; used = true; const top = order[0].getBoundingClientRect(), old = cards.map((li) => (li.hidden ? top : li.getBoundingClientRect()));
        open = !open; list.classList.toggle('pile', !open); box.classList.toggle('open', open); next.hidden = open; spread.textContent = open ? spread.dataset.on : spread.dataset.off; draw();
        if (!calm) cards.forEach((li, i) => { li.style.animation = 'none'; const a = old[i], b = li.getBoundingClientRect(); if (!b.width) return; li.animate([{ translate: `${a.left + a.width / 2 - b.left - b.width / 2}px ${a.top + a.height / 2 - b.top - b.height / 2}px`, scale: a.width / b.width }, { translate: '0 0', scale: 1 }], { duration: 650, delay: Math.min(i, 12) * 25, easing: ease, fill: 'backwards' }); });
      });
      let from = null, moved = false;
      list.addEventListener('dragstart', (e) => e.preventDefault());
      list.addEventListener('pointerdown', (e) => { moved = false; if (open || busy || e.button || !order[0].contains(e.target)) return; used = true; from = [e.clientX, e.clientY]; });
      list.addEventListener('pointermove', (e) => {
        if (!from) return; const x = e.clientX - from[0], y = e.clientY - from[1], li = order[0];
        if (!moved && Math.hypot(x, y) < 7) return;
        if (!moved) { moved = true; li.style.animation = 'none'; li.classList.add('held'); list.setPointerCapture(e.pointerId); }
        li.style.translate = `${x}px ${y}px`; li.style.rotate = `${x / 24}deg`;
      });
      const drop = (e) => {
        if (!from) return; const x = e.clientX - from[0], y = e.clientY - from[1], li = order[0]; from = null; li.classList.remove('held'); if (!moved) return;
        if (e.type === 'pointerup' && Math.abs(x) > 80) { toss(Math.sign(x), x, y); return; }
        li.style.translate = li.style.rotate = ''; if (!calm) li.animate([{ translate: `${x}px ${y}px` }, { translate: '0 0' }], { duration: 300, easing: ease });
      };
      list.addEventListener('pointerup', drop); list.addEventListener('pointercancel', drop);
      list.addEventListener('click', (e) => { if (moved) { e.preventDefault(); moved = false; } }, true);
      // رمية واحدة لوحدها عشان الزائر يفهم إنها بتتلعب
      list.addEventListener('seen', () => setTimeout(() => { if (!used) toss(document.dir === 'rtl' ? -1 : 1); }, 2100), { once: true });
    });
  }

  /* ---------- استيكرز صفحة عني بتتسحب ---------- */
  function initStick() {
    if (!matchMedia('(hover:hover)').matches) return;
    $$('[data-stick] li').forEach((li) => {
      let from = null, x = 0, y = 0;
      li.addEventListener('pointerdown', (e) => { if (e.button) return; from = [e.clientX - x, e.clientY - y]; li.setPointerCapture(e.pointerId); li.style.zIndex = 5; });
      li.addEventListener('pointermove', (e) => { if (!from) return; x = e.clientX - from[0]; y = e.clientY - from[1]; li.style.translate = `${x}px ${y}px`; });
      ['pointerup', 'pointercancel'].forEach((k) => li.addEventListener(k, () => { from = null; li.style.zIndex = ''; }));
    });
  }

  /* ---------- عارض الصور ---------- */
  function initViewer() {
    const box = $('.viewer'), links = $$('[data-zoom]'); if (!links.length || !box.showModal) return;
    const img = $('img', box), alt = $('.viewer-alt', box), n = $('.viewer-n', box); let i = 0;
    const show = (k) => { i = (k + links.length) % links.length; const t = $('img', links[i]); img.src = links[i].href; img.alt = alt.textContent = t.alt; n.textContent = `${i + 1} / ${links.length}`; };
    links.forEach((a, k) => a.addEventListener('click', (e) => { if (e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault(); show(k); box.showModal(); }));
    $('[data-next]', box).addEventListener('click', () => show(i + 1)); $('[data-prev]', box).addEventListener('click', () => show(i - 1)); $('[data-close]', box).addEventListener('click', () => box.close());
    box.addEventListener('keydown', (e) => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d) show(i + (rtl ? -d : d)); });
    box.addEventListener('close', () => { links[i].scrollIntoView({ block: 'nearest' }); links[i].focus({ preventScroll: true }); });
    let x0 = null;
    img.addEventListener('pointerdown', (e) => { x0 = e.isPrimary && e.pointerType === 'touch' ? e.clientX : null; });
    img.addEventListener('pointerup', (e) => { if (x0 === null) return; const d = e.clientX - x0; x0 = null; if (Math.abs(d) > 50) show(i + ((d < 0) === rtl ? -1 : 1)); });
  }

  /* ---------- موحا في قسم التواصل: مكالمة، مشي، وبعدها بيشاور ---------- */
  function initScene() {
    const box = $('[data-scene]'); if (!box) return;
    const guy = $('.moh7a', box); let timers = [];
    const act = (name, mood) => { box.dataset.act = name; guy.dataset.mood = mood; };
    const play = () => {
      timers.forEach(clearTimeout); box.classList.remove('go'); act('call', 'shock');
      timers = [setTimeout(() => guy.dataset.mood = 'chill', 900), setTimeout(() => act('walk', 'chill'), 1800), setTimeout(() => { box.classList.add('go'); act('point', 'laugh'); }, 3300)];
    };
    // اللي بيتنقل بالكيبورد مايستناش الحركة
    box.addEventListener('focusin', (e) => { if (e.target.closest('.tile') && box.dataset.act !== 'point') { timers.forEach(clearTimeout); act('point', 'laugh'); } });
    [['.tiles-a', rtl ? 'hot-r' : 'hot-l'], ['.tiles-b', rtl ? 'hot-l' : 'hot-r']].forEach(([s, k]) => { const t = $(s, box); ['pointerenter', 'focusin'].forEach((e) => t.addEventListener(e, () => box.classList.add(k))); ['pointerleave', 'focusout'].forEach((e) => t.addEventListener(e, () => box.classList.remove(k))); });
    if (calm) { $('[data-replay]', box).disabled = true; return; }
    if (box.getBoundingClientRect().top > innerHeight) act('call', 'shock');
    $('[data-replay]', box).addEventListener('click', play);
    new IntersectionObserver((list, io) => { if (list[0].isIntersecting) { io.disconnect(); play(); } }, { threshold: .3 }).observe(box);
  }

  /* ---------- حروف الاسم في آخر الصفحة ---------- */
  function initCrew() {
    const foot = $('[data-crew]'); if (!foot || calm) return;
    const b = $('[data-pause]', foot); let on = true, near = false, timer;
    const draw = () => foot.classList.toggle('off', !near || !on);
    foot.classList.remove('live'); b.hidden = false; draw();
    new IntersectionObserver((list) => { near = list[0].isIntersecting; draw(); clearTimeout(timer); if (near && on) timer = setTimeout(() => foot.classList.add('live'), 900); }, { threshold: .35 }).observe(foot);
    // الوقوف بيرجّعهم حروف عادية
    b.addEventListener('click', () => { on = !on; clearTimeout(timer); foot.classList.toggle('live', on); b.textContent = on ? b.dataset.off : b.dataset.on; draw(); });
    $$('.lt', foot).forEach((l) => { l.addEventListener('click', () => { l.classList.remove('boing'); l.getBoundingClientRect(); l.classList.add('boing'); }); l.addEventListener('animationend', (e) => { if (e.target === l) l.classList.remove('boing'); }); });
  }

  /* ---------- فورم التواصل ---------- */
  function initForm() {
    const f = $('#cform'); if (!f) return;
    const st = $('.status', f), b = $('.btn', f);
    f.addEventListener('submit', async (e) => {
      e.preventDefault();
      const d = Object.fromEntries(new FormData(f)), need = ['name', 'reach', 'body'], miss = need.find((k) => !d[k].trim());
      need.forEach((k) => f.elements[k].toggleAttribute('aria-invalid', !d[k].trim()));
      if (miss) { st.textContent = f.dataset.bad; f.elements[miss].focus(); return; }
      if (preview) { st.textContent = f.dataset.demo; return; }
      if (still) { // نسخة GitHub: مفيش سيرفر يستقبل، فالرسالة بتروح على واتساب
        if (d.website) return;
        if (relay) {
          b.disabled = true;
          try {
            const r = await fetch(relay, { method: 'POST', body: JSON.stringify(d), signal: AbortSignal.timeout(15000) }); // نص عادي عشان مايحتاجش preflight
            if (!(await r.json()).ok) throw new Error('relay');
            st.textContent = f.dataset.ok; f.reset();
          } catch { const a = document.createElement('a'); a.href = `https://wa.me/${still}?text=${encodeURIComponent([d.body, '', d.service, d.name, d.reach].join('\n'))}`; a.target = '_blank'; a.rel = 'noopener'; a.textContent = f.dataset.wa; st.replaceChildren(f.dataset.err + ' ', a); }
          b.disabled = false; return;
        }
        const to = `https://wa.me/${still}?text=${encodeURIComponent([d.body, '', d.service, d.name, d.reach].join('\n'))}`, w = window.open(to, '_blank');
        if (w) { w.opener = null; st.textContent = f.dataset.ok; } else location.href = to;
        return;
      }
      b.disabled = true;
      try {
        const r = await fetch('/api/message', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ ...d, lang: document.documentElement.lang }) });
        if (!r.ok) throw new Error(r.status);
        st.textContent = f.dataset.ok; f.reset(); send('click', 'form');
      } catch { st.textContent = f.dataset.err; }
      b.disabled = false;
    });
  }

  $$('[data-year]').forEach((n) => { n.textContent = new Date().getFullYear(); });
  trackVisit(); initHero(); initTrip(); initLook(); initFiles(); initShow(); initDeck(); initStick(); initScene(); initCrew(); initReveal(); initViewer(); initForm();
})();
