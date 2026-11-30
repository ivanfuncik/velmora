/* ==========================================================================
   VELMORA - script.js
   Moduli: slike/placeholderi · logo · header · mobilni meni · aktivna navigacija
           · reveal animacije · lightbox · forma za upit
   ========================================================================== */
(function () {
  'use strict';

  /* ---------------------------------------------------------------------
     KONFIGURACIJA
     INQUIRY_ENDPOINT: kada bude postojao backend ili servis za email
     (npr. Formspree, sopstveni API), upiši URL ovde. Dok je prazno, forma
     se samo validira i ne šalje podatke nikuda.
     --------------------------------------------------------------------- */
  const CONFIG = {
    INQUIRY_ENDPOINT: '',
    SCROLL_THRESHOLD: 40
  };

  const $ = (sel, ctx = document) => ctx.querySelector(sel);
  const $$ = (sel, ctx = document) => Array.from(ctx.querySelectorAll(sel));
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  /* ---------------------------------------------------------------------
     1. SLIKE - placeholder kada fotografija nedostaje
     --------------------------------------------------------------------- */
  function initMedia() {
    $$('.media img').forEach((img) => {
      const figure = img.closest('.media');
      const markMissing = () => figure.classList.add('is-missing');
      const markLoaded = () => figure.classList.remove('is-missing');

      if (img.complete) {
        // slika je već pokušala da se učita pre nego što se skripta izvršila
        if (img.naturalWidth === 0) markMissing();
      }
      img.addEventListener('error', markMissing);
      img.addEventListener('load', markLoaded);
    });
  }

  /* ---------------------------------------------------------------------
     2. LOGO - ako assets/images/logo.svg postoji, zamenjuje tekstualni wordmark
     --------------------------------------------------------------------- */
  function initLogo() {
    $$('img[data-logo]').forEach((img) => {
      const brand = img.closest('.brand');
      const ok = () => { brand.classList.add('has-logo'); img.alt = 'VELMORA'; };
      const fail = () => img.remove();
      if (img.complete) {
        img.naturalWidth > 0 ? ok() : fail();
      } else {
        img.addEventListener('load', ok, { once: true });
        img.addEventListener('error', fail, { once: true });
      }
    });
  }

  /* ---------------------------------------------------------------------
     3. HEADER - puna pozadina nakon skrolovanja
     --------------------------------------------------------------------- */
  function initHeader() {
    const header = $('#siteHeader');
    if (!header) return;
    let ticking = false;
    const update = () => {
      header.classList.toggle('is-scrolled', window.scrollY > CONFIG.SCROLL_THRESHOLD);
      ticking = false;
    };
    window.addEventListener('scroll', () => {
      if (!ticking) { window.requestAnimationFrame(update); ticking = true; }
    }, { passive: true });
    update();
  }

  /* ---------------------------------------------------------------------
     3b. BOJA LOGA PREMA SEKCIJI ISPOD (desktop)
     Header je na desktopu providan, pa logo menja boju: beo na tamnim
     sekcijama i fotografijama, taman na svetlim. Kada je logo tačno na
     granici dve sekcije, gornji deo je u boji jedne, a donji u boji druge.
     Na tablet/mobilnom header pri skrolovanju dobija svetlu pozadinu, pa tamo
     logo zadržava svoje uobičajeno ponašanje.
     --------------------------------------------------------------------- */
  function initLogoTone() {
    const header = $('#siteHeader');
    const brand = header && $('.brand', header);
    const mark = brand && $('.brand__wordmark', brand);
    if (!mark) return;
    const desktop = window.matchMedia('(min-width: 1025px)');
    const LIGHT = '#F3EFE6';   // --c-light-text
    const DARK = '#292D29';    // --c-text
    const DARK_SEL = '.hero, .section--dark, .amenities, .final-cta, .site-footer';
    const PHOTO_SEL = '.hero, .final-cta';
    const regions = $$('main > section, .site-footer').map((el) => ({
      el, dark: el.matches(DARK_SEL), photo: el.matches(PHOTO_SEL)
    }));

    const regionAt = (y) => {
      for (const rg of regions) {
        const b = rg.el.getBoundingClientRect();
        if (y >= b.top && y < b.bottom) return { ...rg, bottom: b.bottom };
      }
      return null;
    };
    const reset = () => {
      brand.classList.remove('has-tone');
      header.classList.remove('logo-on-photo');
      mark.classList.remove('is-split');
      mark.style.removeProperty('color');
    };

    let ticking = false;
    const update = () => {
      ticking = false;
      if (!desktop.matches) { reset(); return; }
      const r = mark.getBoundingClientRect();
      const top = regionAt(r.top + 1);
      const bot = regionAt(r.bottom - 1);
      if (!top || !bot) { reset(); return; }
      brand.classList.add('has-tone');
      header.classList.toggle('logo-on-photo', top.photo || bot.photo);
      if (top.el === bot.el || top.dark === bot.dark) {
        mark.classList.remove('is-split');
        mark.style.color = top.dark ? LIGHT : DARK;
        return;
      }
      // granica sekcija prolazi kroz logo: oštar prelaz na tom mestu
      const pct = Math.max(0, Math.min(100, ((top.bottom - r.top) / r.height) * 100));
      mark.style.setProperty('--logo-top', top.dark ? LIGHT : DARK);
      mark.style.setProperty('--logo-bottom', bot.dark ? LIGHT : DARK);
      mark.style.setProperty('--logo-split', `${pct.toFixed(1)}%`);
      mark.classList.add('is-split');
    };
    const queue = () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } };
    window.addEventListener('scroll', queue, { passive: true });
    window.addEventListener('resize', queue);
    desktop.addEventListener('change', queue);
    // header se pri skrolovanju smanji (96 → 84px), pa se logo pomeri: izmeri ponovo
    header.addEventListener('transitionend', queue);
    update();
  }

  /* ---------------------------------------------------------------------
     4. MOBILNI MENI
     --------------------------------------------------------------------- */
  function initMobileNav() {
    const toggle = $('#navToggle');
    const nav = $('#siteNav');
    const header = $('#siteHeader');
    if (!toggle || !nav) return;
    const mq = window.matchMedia('(max-width: 1024px)');

    const setOpen = (open) => {
      toggle.setAttribute('aria-expanded', String(open));
      toggle.setAttribute('aria-label', open ? 'Zatvori meni' : 'Otvori meni');
      nav.classList.toggle('is-open', open);
      header.classList.toggle('menu-open', open);
      document.body.classList.toggle('is-locked', open);
      if (open) {
        const first = $('a', nav);
        if (first) first.focus({ preventScroll: true });
      }
    };
    const isOpen = () => toggle.getAttribute('aria-expanded') === 'true';

    toggle.addEventListener('click', () => setOpen(!isOpen()));

    // zatvaranje klikom na link
    $$('a', nav).forEach((link) => link.addEventListener('click', () => {
      if (isOpen()) setOpen(false);
    }));

    // Escape + jednostavno zadržavanje fokusa unutar menija
    document.addEventListener('keydown', (e) => {
      if (!isOpen()) return;
      if (e.key === 'Escape') { setOpen(false); toggle.focus(); return; }
      if (e.key === 'Tab') {
        const items = [toggle, ...$$('a', nav)];
        const first = items[0];
        const last = items[items.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    });

    // ako se ekran proširi na desktop dok je meni otvoren
    mq.addEventListener('change', (e) => { if (!e.matches && isOpen()) setOpen(false); });
  }

  /* ---------------------------------------------------------------------
     5. AKTIVNA STAVKA NAVIGACIJE
     --------------------------------------------------------------------- */
  function initActiveNav() {
    const links = $$('.nav__link');
    const map = new Map();
    links.forEach((link) => {
      const id = link.getAttribute('href').slice(1);
      const section = document.getElementById(id);
      if (section) map.set(section, link);
    });
    if (!('IntersectionObserver' in window) || !map.size) return;

    /* Klizni indikator (desktop): pozadina koja mirno klizi do aktivne stavke. */
    const list = $('.nav__list');
    const nav = $('#siteNav');
    const indicator = document.createElement('span');
    indicator.className = 'nav__indicator';
    indicator.setAttribute('aria-hidden', 'true');
    list.appendChild(indicator);
    nav.classList.add('has-indicator');

    // Mirno klizanje bez prebačaja: pozadina blago ubrzava, a pred kraj se
    // lagano usporava i staje tačno na stavci.
    const EASE = 'cubic-bezier(.45, 0, .2, 1)';
    let current = null;
    let pos = { x: 0, w: 0 };
    let anim = null;
    const moveIndicator = (link, animate = true) => {
      if (!link) { indicator.classList.remove('is-visible'); return; }
      const to = { x: link.offsetLeft, w: link.offsetWidth };
      const tf = (p) => ({ transform: 'translateX(' + p.x + 'px)', width: p.w + 'px' });
      // prvo pojavljivanje i ponovno merenje: bez klizanja, odmah na mesto
      const jump = !animate || !indicator.classList.contains('is-visible') ||
                   prefersReducedMotion.matches || !indicator.animate;

      if (anim) {
        // nastavi od trenutne pozicije ako se prethodno klizanje još nije završilo
        const m = new DOMMatrixReadOnly(getComputedStyle(indicator).transform);
        pos = { x: m.m41, w: indicator.getBoundingClientRect().width };
        anim.cancel();
        anim = null;
      }
      Object.assign(indicator.style, tf(to));
      indicator.classList.add('is-visible');

      if (!jump && to.x !== pos.x) {
        const dist = Math.abs(to.x - pos.x);
        anim = indicator.animate([tf(pos), tf(to)], {
          duration: Math.round(380 + Math.min(dist, 700) * 0.3),   // ~0,4–0,6 s prema daljini
          easing: EASE
        });
        anim.onfinish = () => { anim = null; };
      }
      pos = to;
    };

    const setActive = (link) => {
      if (link === current) return;
      current = link;
      links.forEach((l) => { l.classList.remove('is-active'); l.removeAttribute('aria-current'); });
      if (link) {
        link.classList.add('is-active');
        link.setAttribute('aria-current', 'true');
      }
      moveIndicator(link);
    };

    // Klik: indikator odmah ide na kliknutu stavku i ne „preskače“ preko
    // sekcija kroz koje stranica prolazi tokom glatkog skrolovanja.
    let lock = null;
    let lockTimer = 0;
    const release = () => { lock = null; clearTimeout(lockTimer); apply(); };
    links.forEach((link) => link.addEventListener('click', () => {
      lock = link;
      setActive(link);
      clearTimeout(lockTimer);
      lockTimer = setTimeout(release, 1200);
    }));
    window.addEventListener('scrollend', release);

    let observed = null;   // stavka koju određuje sekcija na sredini ekrana
    function apply() {
      if (!lock) setActive(observed);
    }

    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) { observed = map.get(entry.target) || null; apply(); }
      });
    }, { rootMargin: '-45% 0px -50% 0px' });

    // ponovo izmeri posle učitavanja fontova i promene veličine ekrana
    const remeasure = () => moveIndicator(current, false);
    window.addEventListener('resize', remeasure);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(remeasure);

    map.forEach((_, section) => observer.observe(section));
    // sekcije koje nisu u navigaciji (npr. rezervacije) uklanjaju aktivno stanje
    $$('main > section[id]').filter((s) => !map.has(s)).forEach((s) => observer.observe(s));
    apply();
  }

  /* ---------------------------------------------------------------------
     6. REVEAL - blagi fade-in pri ulasku u viewport
     --------------------------------------------------------------------- */
  function initReveal() {
    const items = $$('.reveal, .reveal-img, .reveal-group, .reveal-tile');
    // galerija: kašnjenje po koloni (0-3), jer se svaka fotografija posmatra posebno
    $$('.reveal-tile').forEach((tile, i) => tile.style.setProperty('--i', i % 4));
    // redni broj stavki u grupi, za kaskadno pojavljivanje (najviše ~1 s kašnjenja)
    $$('.reveal-group').forEach((group) => {
      Array.from(group.children).forEach((child, i) => child.style.setProperty('--i', Math.min(i, 11)));
    });
    if (prefersReducedMotion.matches || !('IntersectionObserver' in window)) {
      items.forEach((el) => el.classList.add('is-visible'));
      return;
    }
    const show = (el) => { el.classList.add('is-visible'); observer.unobserve(el); };
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => { if (entry.isIntersecting) show(entry.target); });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });

    items.forEach((el) => observer.observe(el));

    // Rezervna provera po položaju: ako observer iz bilo kog razloga ne javi
    // ulazak u ekran (ili se preskoči skokom na sidro), element se ipak otkriva.
    // Sve što je iznad trenutnog dna ekrana se prikazuje, pa ništa ne ostaje skriveno.
    let pending = false;
    const sweep = () => {
      pending = false;
      const limit = window.innerHeight * 0.95;
      items.forEach((el) => {
        if (!el.classList.contains('is-visible') && el.getBoundingClientRect().top < limit) show(el);
      });
    };
    const queue = () => { if (!pending) { pending = true; setTimeout(sweep, 150); } };
    window.addEventListener('scroll', queue, { passive: true });
    window.addEventListener('resize', queue);
    window.addEventListener('load', queue);
    queue();
  }

  /* ---------------------------------------------------------------------
     6a. PARALAKSA - slika u okviru [data-parallax] klizi sporije od stranice,
     pa se pri skrolovanju gore/dole otkriva drugi deo fotografije.
     Slika je u CSS-u 80% viša od okvira (40% gore i dole); pomeraj je najviše ±36% visine.
     --------------------------------------------------------------------- */
  function initParallax() {
    const frames = $$('[data-parallax]');
    if (!frames.length || prefersReducedMotion.matches) return;
    let ticking = false;
    const update = () => {
      ticking = false;
      const vh = window.innerHeight;
      frames.forEach((frame) => {
        const r = frame.getBoundingClientRect();
        if (r.bottom < -100 || r.top > vh + 100) return;   // van ekrana - ništa ne radi
        // -1 kada okvir tek ulazi odozdo, 0 na sredini ekrana, 1 kada izlazi gore
        const p = Math.max(-1, Math.min(1, (vh / 2 - (r.top + r.height / 2)) / (vh / 2 + r.height / 2)));
        frame.style.setProperty('--parallax', `${(p * r.height * 0.36).toFixed(1)}px`);
      });
    };
    const queue = () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } };
    window.addEventListener('scroll', queue, { passive: true });
    window.addEventListener('resize', queue);
    update();
  }

  /* ---------------------------------------------------------------------
     6b. SADRŽAJI - lista levo, fotografija i opis desno (tabovi)
     Bez JS-a svi paneli su vidljivi jedan ispod drugog.
     --------------------------------------------------------------------- */
  function initShowcase() {
    $$('[data-showcase]').forEach((box) => {
      const tabs = $$('[role="tab"]', box);
      const panels = tabs.map((t) => document.getElementById(t.getAttribute('aria-controls')));
      const list = $('[role="tablist"]', box);
      if (!tabs.length || panels.includes(null)) return;
      box.classList.add('is-enhanced');

      /* Automatska promena svakih 5 s (trajanje daje CSS animacija trake
         napretka). Pauza: mišem preko liste levo, fokus tastaturom unutar nje,
         sekcija van ekrana ili skrivena kartica pregledača. Isključeno za
         prefers-reduced-motion. */
      const fill = $('.showcase__progress-fill', box);
      const progress = $('.showcase__progress', box);
      const auto = Boolean(fill) && !prefersReducedMotion.matches;
      if (!auto && progress) progress.hidden = true;
      let current = 0;
      let hovered = false;
      let keyFocus = false;
      let inView = false;
      const updatePause = () => {
        box.classList.toggle('is-paused', hovered || keyFocus || !inView || document.hidden);
      };
      const restart = () => {
        if (!auto) return;
        box.classList.remove('is-playing');
        void fill.offsetWidth;   // ponovo pokreni animaciju trake od nule
        box.classList.add('is-playing');
      };
      if (auto) {
        fill.addEventListener('animationend', () => select((current + 1) % tabs.length));
        // pauza samo dok je miš iznad liste levo (ne iznad fotografije)
        list.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') { hovered = true; updatePause(); } });
        list.addEventListener('pointerleave', () => { hovered = false; updatePause(); });
        box.addEventListener('focusin', (e) => { keyFocus = e.target.matches(':focus-visible'); updatePause(); });
        box.addEventListener('focusout', (e) => {
          if (!box.contains(e.relatedTarget)) { keyFocus = false; updatePause(); }
        });
        document.addEventListener('visibilitychange', updatePause);
        if ('IntersectionObserver' in window) {
          new IntersectionObserver(([entry]) => { inView = entry.isIntersecting; updatePause(); },
            { threshold: 0.35 }).observe(box);
        } else {
          inView = true;
        }
        updatePause();
      }

      const select = (i, focus = false) => {
        current = i;
        tabs.forEach((t, k) => {
          const on = k === i;
          t.setAttribute('aria-selected', String(on));
          t.tabIndex = on ? 0 : -1;
          panels[k].classList.toggle('is-active', on);
          panels[k].hidden = false;
          panels[k].setAttribute('aria-hidden', String(!on));
        });
        if (focus) tabs[i].focus({ preventScroll: true });
        // na mobilnom: aktivna stavka ostaje vidljiva u vodoravnoj traci
        if (list.scrollWidth > list.clientWidth) {
          const t = tabs[i];
          const left = t.offsetLeft - (list.clientWidth - t.offsetWidth) / 2;
          list.scrollTo({ left, behavior: prefersReducedMotion.matches ? 'auto' : 'smooth' });
        }
        restart();   // svaka promena (klik ili automatski) kreće traku od nule
      };

      tabs.forEach((tab, i) => {
        tab.addEventListener('click', () => select(i));
        tab.addEventListener('keydown', (e) => {
          const keys = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 };
          let next = null;
          if (keys[e.key]) next = (i + keys[e.key] + tabs.length) % tabs.length;
          else if (e.key === 'Home') next = 0;
          else if (e.key === 'End') next = tabs.length - 1;
          if (next === null) return;
          e.preventDefault();
          select(next, true);
        });
      });
      select(Math.max(0, tabs.findIndex((t) => t.getAttribute('aria-selected') === 'true')));
    });
  }

  /* ---------------------------------------------------------------------
     7. LIGHTBOX GALERIJA
     --------------------------------------------------------------------- */
  function initLightbox() {
    const box = $('#lightbox');
    const frame = $('#lightboxFrame');
    const caption = $('#lightboxCaption');
    const count = $('#lightboxCount');
    const triggers = $$('#galleryGrid .gallery__btn');
    if (!box || !triggers.length) return;

    const items = triggers.map((btn) => {
      const img = $('img', btn);
      return {
        src: img.getAttribute('src'),
        alt: img.getAttribute('alt') || '',
        label: $('.media', btn).dataset.label,
        caption: btn.dataset.caption || ''
      };
    });

    let current = 0;
    let lastFocus = null;

    const render = () => {
      const item = items[current];
      frame.innerHTML = '';
      const img = new Image();
      img.alt = item.alt;
      img.decoding = 'async';
      img.addEventListener('error', () => {
        frame.innerHTML = '';
        const ph = document.createElement('div');
        ph.className = 'lightbox__placeholder';
        ph.textContent = `Fotografija · ${item.label}`;
        frame.appendChild(ph);
      }, { once: true });
      img.src = item.src;
      frame.appendChild(img);
      caption.textContent = item.caption;
      count.textContent = `${current + 1} / ${items.length}`;
    };

    const open = (index) => {
      lastFocus = document.activeElement;
      current = index;
      render();
      box.hidden = false;
      document.body.classList.add('is-locked');
      requestAnimationFrame(() => box.classList.add('is-open'));
      $('[data-lb-close]', box).focus();
    };

    const close = () => {
      box.classList.remove('is-open');
      document.body.classList.remove('is-locked');
      const done = () => { box.hidden = true; frame.innerHTML = ''; };
      prefersReducedMotion.matches ? done() : setTimeout(done, 300);
      if (lastFocus) lastFocus.focus();
    };

    const go = (step) => {
      current = (current + step + items.length) % items.length;
      render();
    };

    triggers.forEach((btn, i) => btn.addEventListener('click', () => open(i)));
    $('[data-lb-close]', box).addEventListener('click', close);
    $('[data-lb-prev]', box).addEventListener('click', () => go(-1));
    $('[data-lb-next]', box).addEventListener('click', () => go(1));

    // klik van fotografije zatvara lightbox
    box.addEventListener('click', (e) => {
      const insidePhoto = e.target.closest('.lightbox__frame img, .lightbox__placeholder, .lightbox__close, .lightbox__nav, .lightbox__caption');
      if (!insidePhoto) close();
    });

    document.addEventListener('keydown', (e) => {
      if (box.hidden) return;
      if (e.key === 'Escape') close();
      else if (e.key === 'ArrowRight') go(1);
      else if (e.key === 'ArrowLeft') go(-1);
      else if (e.key === 'Tab') {
        const focusables = $$('button', box);
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    });
  }

  /* ---------------------------------------------------------------------
     7b. IZBOR DATUMA - sopstveni kalendar umesto podrazumevanog HTML-a
     Originalni <input type="date"> ostaje skriven i čuva vrednost (ISO
     yyyy-mm-dd), pa validacija, min datumi i prenos u formu rade kao pre.
     Prikazuje se dugme sa datumom u formatu dd.mm.yyyy i kalendar.
     --------------------------------------------------------------------- */
  function initDatePickers() {
    const natives = $$('input[type="date"]');
    if (!natives.length) return;

    const MONTHS = ['januar', 'februar', 'mart', 'april', 'maj', 'jun', 'jul',
      'avgust', 'septembar', 'oktobar', 'novembar', 'decembar'];
    const DAYS = ['Po', 'Ut', 'Sr', 'Če', 'Pe', 'Su', 'Ne'];
    const PAIRS = { quickArrival: 'quickDeparture', arrival: 'departure' };   // dolazak → odlazak
    const ICON = '<svg class="dp-trigger__icon" viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="5" width="17" height="15.5" rx="2"/><path d="M3.5 10h17M8 3v4M16 3v4"/></svg>';
    const ARROW = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;

    const pad = (n) => String(n).padStart(2, '0');
    const iso = (y, m, d) => `${y}-${pad(m + 1)}-${pad(d)}`;
    const parse = (v) => {
      const [y, m, d] = v.split('-').map(Number);
      return { y, m: m - 1, d };
    };
    const display = (v) => { const p = parse(v); return `${pad(p.d)}.${pad(p.m + 1)}.${p.y}`; };
    const now = new Date();
    const todayISO = iso(now.getFullYear(), now.getMonth(), now.getDate());
    const addDays = (v, n) => {
      const p = parse(v);
      const dt = new Date(p.y, p.m, p.d + n);
      return iso(dt.getFullYear(), dt.getMonth(), dt.getDate());
    };

    const valueDesc = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value');
    const pickers = new Map();   // native id → { native, trigger, render }

    /* --- jedan zajednički popup --- */
    const pop = document.createElement('div');
    pop.className = 'dp';
    pop.setAttribute('role', 'dialog');
    pop.hidden = true;
    pop.innerHTML = `
      <div class="dp__head">
        <button class="dp__nav" type="button" data-step="-1" aria-label="Prethodni mesec">${ARROW('M15 5l-7 7 7 7')}</button>
        <p class="dp__title" aria-live="polite"></p>
        <button class="dp__nav" type="button" data-step="1" aria-label="Sledeći mesec">${ARROW('M9 5l7 7-7 7')}</button>
      </div>
      <div class="dp__week" aria-hidden="true">${DAYS.map((d) => `<span>${d}</span>`).join('')}</div>
      <div class="dp__grid"></div>`;
    document.body.appendChild(pop);
    const titleEl = $('.dp__title', pop);
    const gridEl = $('.dp__grid', pop);
    const prevBtn = $('[data-step="-1"]', pop);

    let active = null;            // picker koji je otvoren
    let view = { y: 0, m: 0 };    // prikazani mesec
    let focusISO = '';            // dan sa fokusom (tastatura)
    let hoverISO = '';            // dan ispod miša (prikaz perioda pri biranju odlaska)

    const rangeFor = (p) => {
      // period dolazak → odlazak za označavanje u kalendaru
      const startId = Object.keys(PAIRS).find((k) => PAIRS[k] === p.native.id);
      if (startId) {   // biramo odlazak
        const start = pickers.get(startId);
        const s = start ? start.native.value : '';
        const e = p.native.value || (hoverISO && s && hoverISO > s ? hoverISO : '');
        return { s, e };
      }
      const end = pickers.get(PAIRS[p.native.id]);
      return { s: p.native.value, e: end ? end.native.value : '' };
    };

    const renderGrid = () => {
      if (!active) return;
      const min = active.native.min || '';
      const sel = active.native.value;
      titleEl.textContent = `${MONTHS[view.m].charAt(0).toUpperCase() + MONTHS[view.m].slice(1)} ${view.y}`;
      prevBtn.disabled = Boolean(min) && iso(view.y, view.m, 1) <= min.slice(0, 8) + '01';

      const first = new Date(view.y, view.m, 1);
      const lead = (first.getDay() + 6) % 7;   // nedelja počinje ponedeljkom
      const count = new Date(view.y, view.m + 1, 0).getDate();
      let html = '<span class="dp__blank"></span>'.repeat(lead);
      for (let d = 1; d <= count; d++) {
        const v = iso(view.y, view.m, d);
        const off = Boolean(min) && v < min;
        html += `<button type="button" class="dp__day${v === todayISO ? ' is-today' : ''}" data-date="${v}"
          tabindex="${v === focusISO ? 0 : -1}" ${off ? 'aria-disabled="true"' : ''}
          ${v === sel ? 'aria-pressed="true"' : ''}
          aria-label="${d}. ${MONTHS[view.m]} ${view.y}${v === todayISO ? ', danas' : ''}"><span class="dp__num">${d}</span></button>`;
      }
      gridEl.innerHTML = html;
      paintRange();
    };

    // označavanje izabranog dana i perioda - bez ponovnog crtanja (čuva fokus)
    const paintRange = () => {
      if (!active) return;
      const sel = active.native.value;
      const { s, e } = rangeFor(active);
      const range = Boolean(s && e && s < e);
      $$('.dp__day', gridEl).forEach((btn) => {
        const v = btn.dataset.date;
        btn.classList.toggle('is-selected', v === sel);
        btn.classList.toggle('is-start', range && v === s);
        btn.classList.toggle('is-end', range && v === e);
        btn.classList.toggle('in-range', range && v > s && v < e);
        btn.classList.toggle('is-edge', !range && (v === s || v === e) && v !== sel);
      });
    };

    const position = () => {
      if (!active) return;
      const anchor = active.trigger.closest('.quick__field, .field') || active.trigger;
      const r = anchor.getBoundingClientRect();
      const w = pop.offsetWidth;
      const h = pop.offsetHeight;
      const gap = 10;
      const left = Math.min(Math.max(16, r.left), window.innerWidth - w - 16);
      const below = r.bottom + gap + h <= window.innerHeight;
      const above = r.top - gap - h >= 0;
      const top = (!below && above) ? r.top - gap - h : r.bottom + gap;
      pop.classList.toggle('is-above', !below && above);
      pop.style.left = `${left + window.scrollX}px`;
      pop.style.top = `${top + window.scrollY}px`;
    };

    const focusDay = (v) => {
      const p = parse(v);
      if (p.y !== view.y || p.m !== view.m) view = { y: p.y, m: p.m };
      focusISO = v;
      renderGrid();
      const btn = $(`[data-date="${v}"]`, gridEl);
      if (btn) btn.focus();
    };

    const close = (returnFocus = false) => {
      if (!active) return;
      const p = active;
      active = null;
      hoverISO = '';
      pop.classList.remove('is-open');
      pop.hidden = true;
      p.trigger.setAttribute('aria-expanded', 'false');
      if (returnFocus) p.trigger.focus();
      if (p.native.value) p.native.dispatchEvent(new Event('blur'));   // validacija pri napuštanju polja
    };

    const open = (p) => {
      if (active === p) return;
      close();
      active = p;
      const min = p.native.min || '';
      const start = p.native.value || (min && min > todayISO ? min : todayISO);
      const sp = parse(start);
      view = { y: sp.y, m: sp.m };
      focusISO = start;
      pop.setAttribute('aria-label', p.label);
      pop.hidden = false;
      renderGrid();
      position();
      void pop.offsetWidth;   // početno stanje pre animacije pojavljivanja
      pop.classList.add('is-open');
      p.trigger.setAttribute('aria-expanded', 'true');
      const btn = $(`[data-date="${focusISO}"]`, gridEl) || $('.dp__day:not([aria-disabled])', gridEl);
      if (btn) btn.focus({ preventScroll: true });
    };

    const choose = (v) => {
      const p = active;
      p.native.value = v;   // presretnuti setter osvežava prikaz
      p.native.dispatchEvent(new Event('input', { bubbles: true }));
      p.native.dispatchEvent(new Event('change', { bubbles: true }));
      close(true);
      // posle dolaska odmah ponudi izbor odlaska
      const next = pickers.get(PAIRS[p.native.id]);
      if (next && (!next.native.value || next.native.value <= v)) {
        setTimeout(() => open(next), prefersReducedMotion.matches ? 0 : 140);
      }
    };

    /* --- događaji popupa --- */
    pop.addEventListener('click', (e) => {
      const nav = e.target.closest('.dp__nav');
      if (nav && !nav.disabled) {
        const step = Number(nav.dataset.step);
        const dt = new Date(view.y, view.m + step, 1);
        view = { y: dt.getFullYear(), m: dt.getMonth() };
        const fp = parse(focusISO || todayISO);
        const last = new Date(view.y, view.m + 1, 0).getDate();
        focusISO = iso(view.y, view.m, Math.min(fp.d, last));
        renderGrid();
        return;
      }
      const day = e.target.closest('.dp__day');
      if (day && day.getAttribute('aria-disabled') !== 'true') choose(day.dataset.date);
    });
    pop.addEventListener('mouseover', (e) => {
      const day = e.target.closest('.dp__day');
      const v = day && day.getAttribute('aria-disabled') !== 'true' ? day.dataset.date : '';
      if (v !== hoverISO && active && !active.native.value) { hoverISO = v; paintRange(); }
    });
    pop.addEventListener('mouseleave', () => { if (hoverISO) { hoverISO = ''; paintRange(); } });
    pop.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') { e.preventDefault(); close(true); return; }
      const day = e.target.closest('.dp__day');
      if (!day) return;
      const moves = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 };
      const v = day.dataset.date;
      let target = '';
      if (moves[e.key]) target = addDays(v, moves[e.key]);
      else if (e.key === 'Home') target = addDays(v, -((new Date(v + 'T00:00:00').getDay() + 6) % 7));
      else if (e.key === 'End') target = addDays(v, 6 - ((new Date(v + 'T00:00:00').getDay() + 6) % 7));
      else if (e.key === 'PageUp' || e.key === 'PageDown') {
        const p = parse(v);
        const dt = new Date(p.y, p.m + (e.key === 'PageUp' ? -1 : 1), 1);
        const last = new Date(dt.getFullYear(), dt.getMonth() + 1, 0).getDate();
        target = iso(dt.getFullYear(), dt.getMonth(), Math.min(p.d, last));
      }
      if (!target) return;
      e.preventDefault();
      const min = active.native.min || '';
      if (min && target < min) target = min;
      focusDay(target);
    });
    pop.addEventListener('focusout', (e) => {
      if (!active) return;
      const to = e.relatedTarget;
      if (to && (pop.contains(to) || to === active.trigger)) return;
      if (to) close();
    });
    document.addEventListener('pointerdown', (e) => {
      if (!active || pop.contains(e.target) || active.trigger.contains(e.target)) return;
      close();
    });
    window.addEventListener('resize', position);

    /* --- pretvaranje svakog datumskog polja --- */
    natives.forEach((native) => {
      const label = native.id ? $(`label[for="${native.id}"]`) : null;
      const labelText = label ? label.textContent.replace('*', '').trim() : 'Datum';

      const trigger = document.createElement('button');
      trigger.type = 'button';
      trigger.className = `${native.className} dp-trigger`;
      trigger.id = `${native.id}-btn`;
      trigger.setAttribute('aria-haspopup', 'dialog');
      trigger.setAttribute('aria-expanded', 'false');
      if (native.hasAttribute('aria-describedby')) {
        trigger.setAttribute('aria-describedby', native.getAttribute('aria-describedby'));
      }
      trigger.innerHTML = `<span class="dp-trigger__value"></span>${ICON}`;
      const valueEl = trigger.firstElementChild;

      native.className = 'dp-native';
      native.tabIndex = -1;
      native.setAttribute('aria-hidden', 'true');
      native.before(trigger);
      if (label) label.htmlFor = trigger.id;

      const render = () => {
        const v = valueDesc.get.call(native);
        valueEl.textContent = v ? display(v) : 'dd.mm.gggg';
        trigger.classList.toggle('is-empty', !v);
        trigger.setAttribute('aria-label', `${labelText}: ${v ? display(v) : 'nije izabran'}`);
      };
      // svaka programska promena vrednosti (npr. prenos iz hero panela) osvežava prikaz
      Object.defineProperty(native, 'value', {
        configurable: true,
        get() { return valueDesc.get.call(this); },
        set(v) { valueDesc.set.call(this, v); render(); }
      });
      native.addEventListener('change', render);
      if (native.form) native.form.addEventListener('reset', () => setTimeout(render));
      // fokus na skriveno polje (validacija, hero panel) prebacuje se na dugme
      native.focus = (opts) => trigger.focus(opts);
      native.addEventListener('focus', () => trigger.focus());
      // stanje greške se prenosi na dugme (čitači ekrana)
      new MutationObserver(() => {
        const inv = native.getAttribute('aria-invalid');
        if (inv) trigger.setAttribute('aria-invalid', inv); else trigger.removeAttribute('aria-invalid');
      }).observe(native, { attributes: true, attributeFilter: ['aria-invalid'] });

      const picker = { native, trigger, render, label: `Izaberite: ${labelText.toLowerCase()}` };
      pickers.set(native.id, picker);
      trigger.addEventListener('click', () => (active === picker ? close() : open(picker)));
      trigger.addEventListener('keydown', (e) => {
        if (e.key === 'ArrowDown' && active !== picker) { e.preventDefault(); open(picker); }
      });
      render();
    });
  }

  /* ---------------------------------------------------------------------
     7c. BROJ GOSTIJU - dugmad − / + levo i desno od broja
     Polje ostaje <input type="number"> (može da se kuca i menja strelicama
     na tastaturi); dugmad samo smanjuju/povećavaju vrednost u granicama min/max.
     --------------------------------------------------------------------- */
  function initSteppers() {
    const ICONS = {
      '-1': '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 12h12"/></svg>',
      '1': '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 6v12M6 12h12"/></svg>'
    };
    $$('input[type="number"][name="guests"]').forEach((input) => {
      const wrap = document.createElement('div');
      wrap.className = `stepper ${input.classList.contains('field__input') ? 'stepper--field' : 'stepper--quick'}`;
      input.before(wrap);

      const makeBtn = (dir) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'stepper__btn';
        btn.tabIndex = -1;   // tastatura: strelice gore/dole u samom polju
        btn.setAttribute('aria-label', dir > 0 ? 'Povećaj broj gostiju' : 'Smanji broj gostiju');
        if (input.id) btn.setAttribute('aria-controls', input.id);
        btn.innerHTML = ICONS[dir];
        btn.addEventListener('pointerdown', (e) => e.preventDefault());   // fokus ostaje gde je bio
        btn.addEventListener('click', () => step(dir));
        return btn;
      };
      const minus = makeBtn(-1);
      const plus = makeBtn(1);
      wrap.append(minus, input, plus);
      input.classList.add('stepper__input');

      const limits = () => ({
        min: input.min !== '' ? Number(input.min) : 1,
        max: input.max !== '' ? Number(input.max) : Infinity
      });
      const update = () => {
        const { min, max } = limits();
        const v = parseInt(input.value, 10);
        minus.disabled = Number.isNaN(v) || v <= min;
        plus.disabled = !Number.isNaN(v) && v >= max;
      };
      const step = (dir) => {
        const { min, max } = limits();
        let v = parseInt(input.value, 10);
        if (Number.isNaN(v)) v = dir > 0 ? min - 1 : min;
        input.value = String(Math.min(max, Math.max(min, v + dir)));
        input.dispatchEvent(new Event('input', { bubbles: true }));
        input.dispatchEvent(new Event('change', { bubbles: true }));
      };
      input.addEventListener('input', update);
      if (input.form) input.form.addEventListener('reset', () => setTimeout(update));
      // programska promena (npr. prenos iz hero panela) osvežava dugmad
      const desc = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value');
      Object.defineProperty(input, 'value', {
        configurable: true,
        get() { return desc.get.call(this); },
        set(v) { desc.set.call(this, v); update(); }
      });
      update();
    });
  }

  /* ---------------------------------------------------------------------
     7d. SKOK NA REZERVACIJU
     Na telefonu/tabletu (jedna kolona) tekst sekcije Rezervacije stoji iznad
     forme, pa klik na „Rezervacija“ (meni, završni CTA, hero panel) vodi
     pravo do kartice sa poljima, a ne na vrh sekcije. Na desktopu ostaje vrh.
     --------------------------------------------------------------------- */
  const singleColumn = window.matchMedia('(max-width: 1024px)');
  function scrollToBooking() {
    const target = (singleColumn.matches && $('.booking__card')) || $('#rezervacija');
    if (!target) return;
    target.scrollIntoView({ behavior: prefersReducedMotion.matches ? 'auto' : 'smooth', block: 'start' });
  }
  function initBookingLinks() {
    document.addEventListener('click', (e) => {
      const link = e.target.closest('a[href="#rezervacija"]');
      if (!link || !singleColumn.matches || e.defaultPrevented) return;
      e.preventDefault();
      if (location.hash !== '#rezervacija') history.pushState(null, '', '#rezervacija');
      scrollToBooking();
    });
  }

  /* ---------------------------------------------------------------------
     8. FORMA ZA UPIT - validacija i priprema za backend
     --------------------------------------------------------------------- */
  function initBookingForm() {
    const form = $('#bookingForm');
    if (!form) return;
    const success = $('#formSuccess');
    const successText = $('#formSuccessText');
    const successDev = $('#formSuccessDev');
    const resetBtn = $('#formReset');
    const arrival = form.elements.arrival;
    const departure = form.elements.departure;

    const toISO = (d) => {
      const tz = d.getTimezoneOffset() * 60000;
      return new Date(d.getTime() - tz).toISOString().slice(0, 10);
    };
    const todayISO = toISO(new Date());
    arrival.min = todayISO;
    departure.min = todayISO;

    // datum odlaska ne može biti pre (ni isti kao) datum dolaska
    arrival.addEventListener('change', () => {
      if (!arrival.value) { departure.min = todayISO; return; }
      const next = new Date(arrival.value + 'T00:00:00');
      next.setDate(next.getDate() + 1);
      departure.min = toISO(next);
      if (departure.value && departure.value <= arrival.value) departure.value = '';
    });

    const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
    const PHONE_RE = /^\+?[\d\s()/.-]{6,20}$/;

    const rules = {
      arrival: (v) => {
        if (!v) return 'Izaberite datum dolaska.';
        if (v < todayISO) return 'Datum dolaska ne može biti u prošlosti.';
        return '';
      },
      departure: (v) => {
        if (!v) return 'Izaberite datum odlaska.';
        if (arrival.value && v <= arrival.value) return 'Datum odlaska mora biti posle datuma dolaska.';
        return '';
      },
      guests: (v) => {
        const n = Number(v);
        if (!v) return 'Unesite broj gostiju.';
        if (!Number.isInteger(n) || n < 1) return 'Broj gostiju mora biti ceo broj veći od nule.';
        const max = Number(form.elements.guests.max);
        if (max && n > max) return `Maksimalan broj gostiju je ${max}.`;
        return '';
      },
      fullName: (v) => (v.trim().length < 3 || !v.trim().includes(' ')
        ? 'Unesite ime i prezime.' : ''),
      email: (v) => {
        if (!v.trim()) return 'Unesite email adresu.';
        return EMAIL_RE.test(v.trim()) ? '' : 'Unesite ispravnu email adresu.';
      },
      phone: (v) => {
        if (!v.trim()) return 'Unesite broj telefona.';
        return PHONE_RE.test(v.trim()) ? '' : 'Unesite ispravan broj telefona.';
      }
    };

    const setError = (name, message) => {
      const input = form.elements[name];
      const field = input.closest('.field');
      const errorEl = $(`#${name}-error`);
      field.classList.toggle('has-error', Boolean(message));
      input.setAttribute('aria-invalid', message ? 'true' : 'false');
      if (errorEl) errorEl.textContent = message;
    };

    const validateField = (name) => {
      const msg = rules[name](form.elements[name].value);
      setError(name, msg);
      return !msg;
    };

    // validacija pri napuštanju polja, i ponovo dok korisnik ispravlja grešku
    Object.keys(rules).forEach((name) => {
      const input = form.elements[name];
      input.addEventListener('blur', () => { if (input.value) validateField(name); });
      input.addEventListener('input', () => {
        if (input.closest('.field').classList.contains('has-error')) validateField(name);
      });
    });
    arrival.addEventListener('change', () => { if (departure.value) validateField('departure'); });

    const formatDate = (iso) => {
      const [y, m, d] = iso.split('-');
      return `${d}.${m}.${y}.`;
    };

    /**
     * Slanje upita. Kada se postavi CONFIG.INQUIRY_ENDPOINT, podaci se šalju
     * kao JSON POST zahtev. Prilagodi format servisu koji koristiš.
     */
    const submitInquiry = async (data) => {
      if (!CONFIG.INQUIRY_ENDPOINT) return { sent: false };
      const res = await fetch(CONFIG.INQUIRY_ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify(data)
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return { sent: true };
    };

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const results = Object.keys(rules).map(validateField);
      if (results.includes(false)) {
        const firstInvalid = $('.field.has-error .field__input', form);
        if (firstInvalid) firstInvalid.focus();
        return;
      }

      const data = Object.fromEntries(new FormData(form).entries());
      data.guests = Number(data.guests);
      const submitBtn = $('button[type="submit"]', form);
      submitBtn.disabled = true;

      try {
        const { sent } = await submitInquiry(data);
        const firstName = data.fullName.trim().split(/\s+/)[0];
        successText.textContent = sent
          ? `${firstName}, vaš upit za period ${formatDate(data.arrival)} – ${formatDate(data.departure)} je poslat. Javićemo vam se na ${data.email}.`
          : `${firstName}, vaš upit za period ${formatDate(data.arrival)} – ${formatDate(data.departure)} je uspešno popunjen.`;
        successDev.hidden = sent;
        form.hidden = true;
        success.hidden = false;
        success.focus();
      } catch (err) {
        console.error('Slanje upita nije uspelo:', err);
        alertInline('Upit trenutno nije moguće poslati. Pokušajte ponovo ili nas kontaktirajte telefonom ili emailom.');
      } finally {
        submitBtn.disabled = false;
      }
    });

    function alertInline(text) {
      let box = $('.form__alert', form);
      if (!box) {
        box = document.createElement('p');
        box.className = 'field__error form__alert';
        box.setAttribute('role', 'alert');
        form.appendChild(box);
      }
      box.textContent = text;
    }

    resetBtn.addEventListener('click', () => {
      form.reset();
      departure.min = todayISO;
      Object.keys(rules).forEach((name) => setError(name, ''));
      success.hidden = true;
      form.hidden = false;
      arrival.focus();
    });
  }

  /* ---------------------------------------------------------------------
     9. BRZI UPIT U HERO SEKCIJI - prenosi podatke u glavnu formu
     --------------------------------------------------------------------- */
  function initQuickForm() {
    const quick = $('#quickForm');
    const booking = $('#bookingForm');
    if (!quick || !booking) return;
    const qa = $('#quickArrival');
    const qd = $('#quickDeparture');
    const qg = $('#quickGuests');
    const error = $('#quickError');

    const toISO = (d) => new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
    const today = toISO(new Date());
    qa.min = today;
    qd.min = today;
    qa.addEventListener('change', () => {
      if (!qa.value) { qd.min = today; return; }
      const next = new Date(qa.value + 'T00:00:00');
      next.setDate(next.getDate() + 1);
      qd.min = toISO(next);
      if (qd.value && qd.value <= qa.value) qd.value = '';
    });
    // podrazumevane vrednosti: dolazak = današnji datum, gosti = 1
    if (!qa.value || qa.value < today) qa.value = today;
    qa.dispatchEvent(new Event('change'));   // pomeri min za odlazak na sutra
    if (!qg.value) qg.value = '1';
    [qa, qd, qg].forEach((el) => el.addEventListener('input', () => { error.textContent = ''; }));

    quick.addEventListener('submit', (e) => {
      e.preventDefault();
      if (qa.value && qa.value < today) { error.textContent = 'Datum dolaska ne može biti u prošlosti.'; qa.focus(); return; }
      if (qa.value && qd.value && qd.value <= qa.value) {
        error.textContent = 'Datum odlaska mora biti posle datuma dolaska.';
        qd.focus();
        return;
      }
      if (qg.value && (!Number.isInteger(Number(qg.value)) || Number(qg.value) < 1)) {
        error.textContent = 'Broj gostiju mora biti ceo broj veći od nule.';
        qg.focus();
        return;
      }
      if (qg.max && Number(qg.value) > Number(qg.max)) {
        error.textContent = `Maksimalan broj gostiju je ${qg.max}.`;
        qg.focus();
        return;
      }

      const { arrival, departure, guests } = booking.elements;
      if (qa.value) { arrival.value = qa.value; arrival.dispatchEvent(new Event('change')); }
      if (qd.value) departure.value = qd.value;
      if (qg.value) guests.value = qg.value;

      scrollToBooking();
      // fokus na prvo nepopunjeno obavezno polje, nakon skrolovanja
      const firstEmpty = $$('[required]', booking).find((el) => !el.value);
      setTimeout(() => (firstEmpty || booking.elements.fullName).focus({ preventScroll: true }),
        prefersReducedMotion.matches ? 0 : 700);
    });
  }

  /* ---------------------------------------------------------------------
     INIT
     --------------------------------------------------------------------- */
  document.addEventListener('DOMContentLoaded', () => {
    initMedia();
    initLogo();
    initHeader();
    initLogoTone();
    initMobileNav();
    initActiveNav();
    initReveal();
    initShowcase();
    initParallax();
    initLightbox();
    initDatePickers();   // pre formi: one postavljaju vrednosti i fokus na datumska polja
    initSteppers();
    initBookingForm();
    initQuickForm();
    initBookingLinks();
  });
})();
