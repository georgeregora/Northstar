(() => {
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

  $$('[data-year]').forEach(e => (e.textContent = new Date().getFullYear()));

  // header shadow
  const head = $('.site-head');
  const stuck = () => head.classList.toggle('stuck', scrollY > 60);
  addEventListener('scroll', stuck, { passive: true }); stuck();

  // mobile menu
  const burger = $('.burger'), nav = $('#nav');
  const setMenu = open => {
    burger.setAttribute('aria-expanded', open);
    nav.classList.toggle('open', open);
  };
  burger.addEventListener('click', () => setMenu(burger.getAttribute('aria-expanded') !== 'true'));
  nav.addEventListener('click', e => e.target.closest('a') && setMenu(false));
  addEventListener('keydown', e => { if (e.key === 'Escape' && nav.classList.contains('open')) { setMenu(false); burger.focus(); } });
  document.addEventListener('click', e => { if (!head.contains(e.target)) setMenu(false); });
  head.addEventListener('focusout', e => { if (e.relatedTarget && !head.contains(e.relatedTarget)) setMenu(false); });
  matchMedia('(min-width: 1161px)').addEventListener('change', e => e.matches && setMenu(false));

  // FAQ
  $$('.qa button').forEach(b => b.addEventListener('click', () => {
    const open = b.getAttribute('aria-expanded') !== 'true';
    b.setAttribute('aria-expanded', open);
    document.getElementById(b.getAttribute('aria-controls')).classList.toggle('open', open);
  }));

  // featured services preview
  const items = $$('.feat-list li'), shots = $$('.feat-stage figure');
  items.forEach((li, i) => {
    const show = () => {
      items.forEach((x, k) => { x.classList.toggle('on', k === i); x.toggleAttribute('data-active', k === i); });
      shots.forEach((x, k) => x.classList.toggle('on', k === i));
    };
    li.addEventListener('pointerenter', show);
    li.addEventListener('focusin', show);
    li.addEventListener('pointerdown', show, {passive:true});
  });

  // If the form script could not load (for example, the page was opened as a file), say so instead of doing nothing.
  $$('[data-form]').forEach(form => form.addEventListener('submit', e => {
    if (form.dataset.ready) return;
    e.preventDefault();
    const status = $('.status', form);
    status.className = 'status bad';
    status.textContent = 'This copy of the page cannot send forms. Open the published website. Nothing was sent.';
  }));

  // testimonials
  const quotes = $$('.quote'); let q = 0;
  $$('[data-q]').forEach(b => b.addEventListener('click', () => {
    q = (q + Number(b.dataset.q) + quotes.length) % quotes.length;
    quotes.forEach((x, k) => x.classList.toggle('on', k === q));
  }));

  // gallery lightbox
  const lb = $('.lightbox');
  if (lb) {
    const pics = $$('.shot'), image = $('img', lb), cap = $('figcaption', lb); let n = 0;
    const show = i => {
      n = (i + pics.length) % pics.length;
      image.src = pics[n].dataset.full;
      image.alt = $('img', pics[n]).alt;
      cap.textContent = pics[n].dataset.cap;
    };
    pics.forEach((p, i) => p.addEventListener('click', () => { show(i); lb.showModal(); }));
    $('.lb-x', lb).addEventListener('click', () => lb.close());
    $('.lb-prev', lb).addEventListener('click', () => show(n - 1));
    $('.lb-next', lb).addEventListener('click', () => show(n + 1));
    lb.addEventListener('click', e => e.target === lb && lb.close());
    lb.addEventListener('keydown', e => {
      if (e.key === 'ArrowLeft') show(n - 1);
      if (e.key === 'ArrowRight') show(n + 1);
    });
  }

  // service filter with a sliding active surface (keeps the tag interaction calm and clear)
  const filters = $$('.filters button');
  const filterBar = $('.filters');
  let filterIndicator = null;
  const moveFilterIndicator = active => {
    if (!filterBar || !active || !filterIndicator) return;
    filterIndicator.style.width = `${active.offsetWidth}px`;
    filterIndicator.style.height = `${active.offsetHeight}px`;
    filterIndicator.style.transform = `translate3d(${active.offsetLeft}px,${active.offsetTop}px,0)`;
  };
  if (filterBar && filters.length) {
    filterIndicator = document.createElement('span');
    filterIndicator.className = 'filter-indicator';
    filterIndicator.setAttribute('aria-hidden','true');
    filterBar.prepend(filterIndicator);
    moveFilterIndicator(filters.find(b => b.getAttribute('aria-pressed') === 'true') || filters[0]);
    if ('ResizeObserver' in window) new ResizeObserver(() => moveFilterIndicator(filters.find(b => b.getAttribute('aria-pressed') === 'true') || filters[0])).observe(filterBar);
  }
  filters.forEach(b => b.addEventListener('click', () => {
    filters.forEach(x => x.setAttribute('aria-pressed', x === b));
    moveFilterIndicator(b);
    let count = 0;
    $$('.slist li').forEach(li => {
      li.hidden = b.dataset.f !== 'all' && li.dataset.kind !== b.dataset.f;
      if (!li.hidden) count++;
    });
    $('#f-status').textContent = `${count} services shown`;
    if (window.gsap && !calm) gsap.fromTo('.slist li:not([hidden])', { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: .45, stagger: .04, ease: 'power2.out', clearProps: 'all' });
    window.ScrollTrigger?.refresh();
  }));

  // Interactive Google Maps embed. The embed is usable without a Google Maps API key.
  const mapFrame = $('#google-service-map');
  const mapOpenLink = $('#map-open-link');
  const places = [
    {id:'dallas',name:'Dallas',lat:32.7767,lng:-96.7970},
    {id:'fort-worth',name:'Fort Worth',lat:32.7555,lng:-97.3308},
    {id:'arlington',name:'Arlington',lat:32.7357,lng:-97.1081},
    {id:'plano',name:'Plano',lat:33.0198,lng:-96.6989},
    {id:'irving',name:'Irving',lat:32.8140,lng:-96.9489},
    {id:'frisco',name:'Frisco',lat:33.1507,lng:-96.8236},
    {id:'mckinney',name:'McKinney',lat:33.1972,lng:-96.6398},
    {id:'garland',name:'Garland',lat:32.9126,lng:-96.6389},
    {id:'grand-prairie',name:'Grand Prairie',lat:32.7460,lng:-96.9978},
    {id:'mesquite',name:'Mesquite',lat:32.7668,lng:-96.5992},
    {id:'richardson',name:'Richardson',lat:32.9483,lng:-96.7299},
    {id:'carrollton',name:'Carrollton',lat:32.9756,lng:-96.8899},
    {id:'denton',name:'Denton',lat:33.2148,lng:-97.1331},
    {id:'lewisville',name:'Lewisville',lat:33.0462,lng:-96.9942},
    {id:'grapevine',name:'Grapevine',lat:32.9343,lng:-97.0781},
    {id:'southlake',name:'Southlake',lat:32.9412,lng:-97.1342},
    {id:'keller',name:'Keller',lat:32.9346,lng:-97.2290},
    {id:'mansfield',name:'Mansfield',lat:32.5632,lng:-97.1417}
  ];
  const cityButtons = $$('.cities [data-city]');
  const setCityActive = id => cityButtons.forEach(b => {
    const active = b.dataset.city === id;
    b.classList.toggle('on', active);
    b.setAttribute('aria-pressed', String(active));
  });
  const showMapSearch = query => {
    if (!mapFrame) return;
    const encoded = encodeURIComponent(query);
    mapFrame.src = `https://maps.google.com/maps?q=${encoded}&z=12&output=embed`;
    if (mapOpenLink) mapOpenLink.href = `https://www.google.com/maps/search/?api=1&query=${encoded}`;
  };
  cityButtons.forEach(button => button.addEventListener('click', () => {
    const place = places.find(item => item.id === button.dataset.city);
    if (!place) return;
    setCityActive(place.id);
    showMapSearch(`${place.name}, Texas`);
  }));

  // ZIP check against the demo's own sample list. Nothing is guessed from the digits.
  const zip = $('.zip');
  zip?.addEventListener('submit', async e => {
    e.preventDefault();
    const input = $('input', zip), out = $('.zip-out', zip), value = input.value.trim();
    const link = (href, text) => {
      const a = document.createElement('a');
      a.href = href; a.textContent = text;
      if (href.startsWith('https:')) { a.target = '_blank'; a.rel = 'noopener'; }
      out.append(' ', a);
    };
    const valid = /^\d{5}$/.test(value);
    input.setAttribute('aria-invalid', String(!valid));
    if (!valid) { out.textContent = 'Enter a 5-digit US ZIP code.'; input.focus(); return; }
    try {
      const { default: zips } = await import('./zips.js');
      const city = Object.hasOwn(zips, value) ? zips[value] : null;
      if (city) {
        showMapSearch(`${city}, TX ${value}`);
        setCityActive(places.find(p => p.name === city)?.id);
        out.textContent = `${value} is on this demo's sample list (${city}). Northstar is fictional, so no real service is offered.`;
        link(`contact.html?zip=${value}#request`, 'Try the request form');
      } else {
        setCityActive('');
        out.textContent = `${value} is not on this demo's sample list, so we can't say it is covered.`;
        link(`https://www.google.com/maps/search/?api=1&query=${value}%2C%20USA`, 'Look it up on Google Maps');
      }
    } catch {
      out.textContent = 'The ZIP list could not be loaded. Please try again.';
    }
  });

  addEventListener('pageshow', () => document.body.classList.remove('page-leave'));

  // Smooth page navigation: native View Transitions where available, graceful fallback elsewhere.
  if ('startViewTransition' in document) {
    document.body.classList.add('page-arrive');
  } else {
    document.body.classList.add('page-arrive');
    $$('a[href]').forEach(link => {
      const raw = link.getAttribute('href');
      if (!raw || raw.startsWith('#') || link.target || link.hasAttribute('download')) return;
      let target;
      try { target = new URL(raw, location.href); } catch { return; }
      if (target.origin !== location.origin || !/\.html?$/.test(target.pathname) || target.href === location.href) return;
      link.addEventListener('click', event => {
        if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
        event.preventDefault();
        if (document.body.classList.contains('page-leave')) return;
        document.body.classList.add('page-leave');
        window.setTimeout(() => { location.href = target.href; }, 190);
      });
    });
  }

  // Refined desktop cursor: a small dot and a softly springing outline.
  if (matchMedia('(hover:hover) and (pointer:fine)').matches && !calm) {
    const cursor = document.createElement('span');
    cursor.className = 'cursor-orbit';
    cursor.setAttribute('aria-hidden','true');
    cursor.innerHTML = '<i></i><b></b>';
    document.body.append(cursor);
    let x = innerWidth / 2, y = innerHeight / 2, tx = x, ty = y, raf = 0;
    const tick = () => {
      x += (tx - x) * .24; y += (ty - y) * .24;
      cursor.style.transform = `translate3d(${x}px,${y}px,0) translate(-50%,-50%)`;
      if (Math.abs(tx-x) + Math.abs(ty-y) > .15) raf = requestAnimationFrame(tick); else raf = 0;
    };
    addEventListener('pointermove', e => {
      tx = e.clientX; ty = e.clientY;
      const overHeader = !!e.target.closest('.site-head');
      cursor.classList.toggle('is-header', overHeader);
      cursor.classList.toggle('is-visible', !overHeader);
      if (!raf) raf = requestAnimationFrame(tick);
    }, {passive:true});
    addEventListener('pointerout', e => { if (!e.relatedTarget) cursor.classList.remove('is-visible'); });
    $$('.site-head a, .site-head button').forEach(el => {
      el.addEventListener('pointerenter', () => cursor.classList.add('is-header'));
      el.addEventListener('pointerleave', () => cursor.classList.remove('is-header'));
    });
    $$('a,button,[role="button"]').filter(el => !el.closest('.site-head')).forEach(el => {
      el.addEventListener('pointerenter', () => cursor.classList.add('is-hover'));
      el.addEventListener('pointerleave', () => cursor.classList.remove('is-hover'));
    });
    // Magnetic pull is restrained and only applied to primary request/estimate actions.
    $$('.btn-magnetic, .actions .btn-solid, .nav-mobile-cta .btn-solid').forEach(el => {
      el.addEventListener('pointermove', e => {
        if (e.pointerType !== 'mouse') return;
        const r = el.getBoundingClientRect();
        const dx = (e.clientX - (r.left + r.width/2)) * .12;
        const dy = (e.clientY - (r.top + r.height/2)) * .16;
        el.style.setProperty('--mx', `${dx}px`);
        el.style.setProperty('--my', `${dy}px`);
        el.classList.add('is-magnetic');
      });
      el.addEventListener('pointerleave', () => {
        el.style.setProperty('--mx','0px'); el.style.setProperty('--my','0px');
        el.classList.remove('is-magnetic');
      });
      el.addEventListener('pointerdown', () => el.classList.add('is-pressed'));
      ['pointerup','pointercancel'].forEach(type => el.addEventListener(type, () => el.classList.remove('is-pressed')));
    });
  }

  // motion. Content is visible by default, so nothing disappears if the library fails to load.
  if (!window.gsap || calm) return;
  gsap.registerPlugin(ScrollTrigger);
  // Keep the hero at its final geometry on first paint: no intro transforms or image zoom.
  gsap.set('.hero .ln>span, .hero-sub, .hero .actions, .hero-tag, .hero-bg img', { clearProps: 'all' });
  if ($('.phero-txt>*')) gsap.from('.phero-txt>*', { opacity: 0, y: 24, duration: .8, stagger: .09, ease: 'power3.out' });
  if ($('.phero-fig')) gsap.from('.phero-fig', { opacity: 0, x: 30, duration: 1.1, ease: 'power3.out' });
  const hidden = $$('[data-reveal]').filter(el => el.getBoundingClientRect().top > innerHeight * .9);
  gsap.set(hidden, { opacity: 0, y: 34 });
  ScrollTrigger.batch(hidden, {
    start: 'top 92%', once: true,
    onEnter: batch => gsap.to(batch, { opacity: 1, y: 0, duration: .85, stagger: .09, ease: 'power3.out', overwrite: true, clearProps: 'transform' })
  });
  // Anything that receives keyboard focus must be visible at once.
  document.addEventListener('focusin', e => {
    const r = e.target.closest('[data-reveal]');
    if (r) gsap.set(r, { opacity: 1, y: 0 });
  });
  $$('.process').forEach(p => {
    const bar = $('.process-line i', p), tall = matchMedia('(max-width: 860px)').matches;
    gsap.fromTo(bar, tall ? { scaleY: 0 } : { scaleX: 0 }, {
      scaleX: 1, scaleY: 1, ease: 'none',
      scrollTrigger: { trigger: p, start: 'top 82%', end: tall ? 'bottom 65%' : 'top 40%', scrub: .6 }
    });
  });
  addEventListener('load', () => ScrollTrigger.refresh());
})();
