(() => {
  'use strict';
  const $ = (q, root = document) => root.querySelector(q);
  const esc = value => String(value ?? '').replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
  const slug = value => String(value || '').toLowerCase().replace(/[^a-z0-9-]+/g, '-').replace(/^-|-$/g, '');
  const validColor = value => /^#[0-9a-f]{6}$/i.test(String(value || '')) ? value : '';
  const safeImage = value => {
    const text = String(value || '').trim();
    if (/^data:image\/(?:png|jpeg|webp|gif);base64,[a-z0-9+/=]+$/i.test(text)) return text;
    try { const u = new URL(text, location.origin); return u.protocol === 'https:' ? u.href : ''; } catch { return ''; }
  };
  const safeLink = value => {
    if (!String(value || '').trim()) return '';
    try { const u = new URL(String(value || ''), location.origin); return ['https:', 'mailto:', 'tel:'].includes(u.protocol) ? u.href : ''; } catch { return ''; }
  };
  const cap = value => String(value || '').trim().slice(0, 1).toUpperCase() || 'D';
  function withDefaults(saved, defaults) {
    return {
      ...defaults, ...saved,
      profile: { ...defaults.profile, ...(saved.profile || {}) },
      gallery: Array.isArray(saved.gallery) ? saved.gallery : [],
      sports: Array.isArray(saved.sports) ? saved.sports : [],
      appearance: {
        ...defaults.appearance, ...(saved.appearance || {}),
        sections: { ...defaults.appearance?.sections, ...(saved.appearance?.sections || {}) }
      }
    };
  }

  async function load() {
    let content;
    let localPreview = false;
    let defaults = {};
    try { const response = await fetch('content.json', { headers: { Accept: 'application/json' } }); if (response.ok) defaults = await response.json(); } catch { }
    try {
      const response = await fetch('/api/content', { headers: { Accept: 'application/json' } });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'The portfolio is unavailable.');
      content = withDefaults(data.content || {}, defaults);
    } catch (error) {
      if (!['localhost', '127.0.0.1'].includes(location.hostname)) {
        document.querySelector('main').innerHTML = `<div class="load-error"><h2>Portfolio is getting ready</h2><p>${esc(error.message)}</p><p>Please reload after the server and TiDB connection are available.</p></div>`;
        return;
      }
      try {
        const preview = await fetch('content.json', { headers: { Accept: 'application/json' } });
        if (!preview.ok) throw error;
        content = withDefaults(await preview.json(), defaults);
        localPreview = true;
      } catch {
        document.querySelector('main').innerHTML = `<div class="load-error"><h2>Portfolio is getting ready</h2><p>${esc(error.message)}</p><p>Open this project’s <code>public</code> folder with Live Server, or start the Node server with TiDB settings.</p></div>`;
        return;
      }
    }
    render(content);
    if (localPreview) {
      const notice = document.createElement('aside');
      notice.className = 'preview-notice';
      notice.textContent = 'Local preview · showing starter content. Admin editing and saved changes need the Node server and TiDB setup.';
      document.body.prepend(notice);
    }
  }

  function render(content) {
    window.portfolioContent = content;
    const p = content.profile || {};
    document.title = content.settings?.siteTitle || `${p.name || 'Portfolio'} | Portfolio`;
    const desc = $('meta[name="description"]');
    if (desc) desc.content = `${p.name || 'Deepak'} — ${p.role || 'Software developer'}. ${p.bio || ''}`.slice(0, 300);
    const ogTitle = $('meta[property="og:title"]');
    const ogDescription = $('meta[property="og:description"]');
    if (ogTitle) ogTitle.content = document.title;
    if (ogDescription) ogDescription.content = desc?.content || '';
    $('#hero-role').textContent = p.role || '';
    const statusText = String(p.status || '').trim();
    const statusBadge = $('#profile-status');
    statusBadge.hidden = !(p.statusVisible && statusText);
    $('#profile-status-text').textContent = statusText;
    $('#hero-title').innerHTML = esc(p.headline || 'I turn ideas into useful software.').replace(/(useful software|digital experiences|better products)/i, '<span class="headline-accent">$1</span>');
    $('#hero-bio').textContent = p.bio || '';
    const cardCopy = p.cardCopy || {};
    $('#profile-card-label').textContent = cardCopy.label || 'BUILDING WITH PURPOSE';
    $('#profile-card-kicker').textContent = cardCopy.kicker || 'CURRENTLY EXPLORING';
    $('#profile-card-exploring').textContent = cardCopy.exploring || 'Web · Cloud · AI';
    $('#profile-card-stack').textContent = cardCopy.stack || 'React · Node · SQL';
    $('#profile-card-caption').textContent = cardCopy.caption || 'A LITTLE LOGIC. A LOT OF CURIOSITY.';
    $('#profile-card-note').innerHTML = esc(cardCopy.note || 'From concept\nto launch').replace(/\n/g, '<br>');
    $('#portrait-index').innerHTML = `01 <i>/</i> ${esc(cardCopy.index || 'DEV')}`;
    $('.hero-edition').textContent = `${p.location ? p.location.split(',').at(-1).trim().toUpperCase() : 'INDIA'} · ${new Date().getFullYear()}`;
    $('#portrait-initial').textContent = cap(p.name);
    const avatar = safeImage(p.avatar);
    $('#portrait').classList.toggle('has-photo', Boolean(avatar));
    if (avatar) $('#portrait').insertAdjacentHTML('beforeend', `<img src="${esc(avatar)}" alt="Portrait of ${esc(p.name)}">`);

    const links = [
      ['GitHub', safeLink(p.github)], ['LinkedIn', safeLink(p.linkedin)], ['Website', safeLink(p.website)]
    ].filter(([, href]) => href);
    $('#hero-social').innerHTML = links.map(([name, href]) => `<a href="${esc(href)}" target="_blank" rel="noopener noreferrer">${esc(name)} ↗</a>`).join('');
    if (content.settings?.showResume !== false) {
      const resume = content.settings?.resume || {};
      const cta = document.createElement('a'); cta.className = 'button button-outline resume-button'; cta.href = safeImage(resume.file) || 'Deepak-Resume.pdf'; cta.download = resume.filename || 'Deepak-Resume.pdf'; cta.innerHTML = `${esc(resume.label || 'Download résumé')} <span>↓</span>`;
      $('.hero-actions').append(cta);
    }

    $('#about-copy').textContent = p.about || '';
    $('#about-detail').textContent = p.bio || '';
    const meta = [];
    if (p.location) meta.push(`<span class="meta-pill"><span>⌖</span>${esc(p.location)}</span>`);
    if (p.email) meta.push(`<a class="meta-pill" href="mailto:${esc(p.email)}"><span>✉</span>${esc(p.email)}</a>`);
    if (p.phone) meta.push(`<a class="meta-pill" href="tel:${esc(p.phone.replace(/[^+\d]/g, ''))}"><span>↗</span>${esc(p.phone)}</a>`);
    $('#about-meta').innerHTML = meta.join('');

    $('#metrics').innerHTML = (content.highlights || []).map((item, i) => `<div class="metric"><strong>${esc(item.value)}</strong><span>${esc(item.label)}</span><small>${esc(item.note)}</small></div>`).join('');

    const gallery = (content.gallery || []).map(item => ({ ...item, safe: safeImage(item.image) })).filter(item => item.safe);
    const gallerySection = $('#gallery');
    const galleryNav = $('.site-nav a[href="#gallery"]');
    const gallerySettings = content.gallerySettings || {};
    gallerySection.hidden = gallerySettings.visible === false;
    if (galleryNav) galleryNav.hidden = gallerySettings.visible === false;
    $('#gallery-kicker').textContent = gallerySettings.kicker || 'COLLECTED MOMENTS';
    $('#gallery-eyebrow').textContent = gallerySettings.eyebrow || 'A life in frames';
    $('#gallery-heading').innerHTML = esc(gallerySettings.heading || 'Moments along\nthe way.').replace(/\n/g, '<br>').replace(/(the way\.)/i, '<em>$1</em>');
    $('#gallery-description').textContent = gallerySettings.description || 'A personal gallery of projects, places and memories.';
    if (gallery.length) {
      const slides = gallery.map((item,i) => `<figure class="gallery-slide" data-gallery-slide="${i}" ${i ? 'hidden' : ''}><img src="${esc(item.safe)}" alt="${esc(item.alt || item.caption || `Gallery photo ${i + 1}`)}" ${i ? 'loading="lazy"' : 'fetchpriority="high"'}><figcaption>${item.caption ? `<span>${esc(item.caption)}</span>` : '<span>Portfolio gallery</span>'}<small>${String(i+1).padStart(2,'0')} <i>/</i> ${String(gallery.length).padStart(2,'0')}</small></figcaption></figure>`).join('');
      const dots = gallery.map((_,i) => `<button type="button" data-gallery-dot="${i}" aria-label="Show photo ${i+1}" aria-current="${i===0?'true':'false'}"></button>`).join('');
      $('#gallery-player').innerHTML = `<div class="gallery-stage" data-gallery-stage tabindex="0" aria-roledescription="carousel" aria-label="Portfolio photos">${slides}<button class="gallery-arrow gallery-prev" type="button" data-gallery-prev aria-label="Previous photo">←</button><button class="gallery-arrow gallery-next" type="button" data-gallery-next aria-label="Next photo">→</button></div><div class="gallery-controls"><div class="gallery-dots" aria-label="Choose a photo">${dots}</div><div class="gallery-control-actions"><span data-gallery-count aria-live="polite">01 / ${String(gallery.length).padStart(2,'0')}</span><button type="button" class="gallery-play" data-gallery-play aria-pressed="false">Play slideshow <span>▶</span></button></div></div>`;
    } else {
      $('#gallery-player').innerHTML = `<div class="gallery-empty"><div class="gallery-empty-art" aria-hidden="true"><div class="gallery-art-card gallery-art-one"><span>01</span><b>BUILD<br>WITH<br>PURPOSE</b><i>✳</i></div><div class="gallery-art-card gallery-art-two"><span>02</span><b>LEARN<br>BY<br>MAKING</b><i>↗</i></div><div class="gallery-art-orbit"></div></div><div class="gallery-empty-copy"><span class="gallery-overline">YOUR VISUAL STORY</span><h3>Your moments,<br><em>beautifully framed.</em></h3><p>Add your portrait, project photos and favorite memories in the admin studio. They’ll appear here as a swipeable slideshow.</p><a class="gallery-manage-link" href="admin.html">Add photos in Admin <span>↗</span></a></div></div>`;
    }

    const projects = content.projects || [];
    $('#project-grid').innerHTML = projects.map((project, i) => {
      const image = safeImage(project.image), tech = (project.technologies || []).slice(0, 5);
      const icon = ({ 'college-erp': '⌘', ecommerce: '↗', 'study-material': '▤' })[project.id] || String(i + 1).padStart(2, '0');
      const live = safeLink(project.liveUrl), repo = safeLink(project.repoUrl);
      return `<article class="project-card reveal"><div class="project-art">${image ? `<img src="${esc(image)}" alt="${esc(project.name)} project image" loading="lazy">` : ''}<span class="project-symbol">${esc(icon)}</span></div><div class="project-content"><div class="project-topline"><span>${esc(project.category || 'Selected project')}</span><span class="project-number">0${i + 1}</span></div><h3>${esc(project.name)}</h3><p>${esc(project.summary)}</p><div class="tech-list">${tech.map(t => `<span>${esc(t)}</span>`).join('')}</div><div class="project-links"><button type="button" data-project="${esc(project.id)}">Project details ↗</button>${live ? `<a href="${esc(live)}" target="_blank" rel="noopener noreferrer">Live project ↗</a>` : ''}${repo ? `<a href="${esc(repo)}" target="_blank" rel="noopener noreferrer">Source ↗</a>` : ''}</div></div></article>`;
    }).join('');

    $('#experience-list').innerHTML = (content.experience || []).map(item => `<article class="timeline-item reveal"><div class="timeline-date">${esc(item.period)}</div><div class="timeline-content"><h3>${esc(item.role)}</h3>${item.organization ? `<div class="timeline-org">${esc(item.organization)}${item.location ? ` · ${esc(item.location)}` : ''}</div>` : ''}<p>${esc(item.summary)}</p>${(item.points || []).length ? `<ul>${item.points.map(point => `<li>${esc(point)}</li>`).join('')}</ul>` : ''}</div></article>`).join('');
    $('#skill-grid').innerHTML = (content.skillGroups || []).map((group, i) => `<article class="skill-card reveal"><div class="skill-card-top"><h3>${esc(group.name)}</h3><span class="skill-index">0${i + 1}</span></div><div class="skill-chips">${(group.items || []).map(item => `<span>${esc(item)}</span>`).join('')}</div></article>`).join('');
    $('#education-list').innerHTML = (content.education || []).map(item => `<article class="education-card reveal"><div class="education-mark">${esc((item.qualification || 'ED').split(/\s+/).slice(0, 2).map(x => x[0]).join('').toUpperCase())}</div><div class="education-main"><h3>${esc(item.qualification)}</h3><p>${esc(item.institution)}${item.location ? ` · ${esc(item.location)}` : ''}</p>${item.result ? `<span class="education-result">${esc(item.result)}</span>` : ''}</div><div class="education-period">${esc(item.period)}</div></article>`).join('');

    $('#certificate-grid').innerHTML = (content.certifications || []).map(item => {
      const image = safeImage(item.image), link = safeLink(item.credentialUrl);
      const body = `<span class="certificate-icon">✳</span><h3>${esc(item.name)}</h3><p>${esc(item.issuer)}${item.date ? ` · ${esc(item.date)}` : ''}</p>`;
      return link ? `<a class="certificate-card reveal" href="${esc(link)}" target="_blank" rel="noopener noreferrer">${image ? `<img src="${esc(image)}" alt="" loading="lazy">` : ''}${body}</a>` : `<article class="certificate-card reveal">${image ? `<img src="${esc(image)}" alt="" loading="lazy">` : ''}${body}</article>`;
    }).join('');

    const achievements = content.achievements || [];
    $('#achievement-grid').innerHTML = achievements.length ? achievements.map(item => `<article class="achievement-card reveal">${safeImage(item.image) ? `<img src="${esc(safeImage(item.image))}" alt="${esc(item.title)}" loading="lazy">` : ''}<span class="achievement-date">${esc(item.date || 'MILESTONE')}</span><h3>${esc(item.title)}</h3><p>${esc(item.description)}</p></article>`).join('') : `<div class="empty-milestone reveal"><b>✳</b><span>More milestones are on the way. This section can be updated any time from the admin panel.</span></div>`;
    const sports = content.sports || [];
    $('#sport-grid').innerHTML = sports.length ? sports.map(item => `<article class="sport-card reveal">${safeImage(item.image) ? `<div class="sport-image"><img src="${esc(safeImage(item.image))}" alt="${esc(item.name || 'Sports activity')}" loading="lazy"></div>` : `<div class="sport-image sport-image-empty" aria-hidden="true"><span>✳</span></div>`}<div class="sport-copy"><div class="sport-meta"><span>${esc(item.category || 'SPORT & ACTIVITY')}</span>${item.period ? `<time>${esc(item.period)}</time>` : ''}</div><h3>${esc(item.name)}</h3>${item.level ? `<p class="sport-level">${esc(item.level)}</p>` : ''}${item.description ? `<p class="sport-description">${esc(item.description)}</p>` : ''}</div></article>`).join('') : `<div class="sport-empty reveal"><span>FIELD NOTES · 01</span><h3>Make room for the things that move you.</h3><p>Sports, teams and active pursuits you add in the admin studio will appear here.</p></div>`;
    $('#interest-list').innerHTML = (content.interests || []).map((item, i) => `<span>${i === 0 ? '♟ ' : i === 1 ? '⌁ ' : '✳ '}${esc(item)}</span>`).join('');

    const contact = [];
    if (p.email) contact.push(`<a href="mailto:${esc(p.email)}">${esc(p.email)} <span>↗</span></a>`);
    if (p.phone) contact.push(`<a href="tel:${esc(p.phone.replace(/[^+\d]/g, ''))}">${esc(p.phone)} <span>↗</span></a>`);
    for (const [label, url] of [['GitHub', p.github], ['LinkedIn', p.linkedin], ['Website', p.website]]) {
      const href = safeLink(url); if (href) contact.push(`<a href="${esc(href)}" target="_blank" rel="noopener noreferrer">${label} <span>↗</span></a>`);
    }
    $('#contact-links').innerHTML = contact.join('');
    if (p.email) $('#contact-email-button').href = `mailto:${encodeURIComponent(p.email)}`;

    const customContainer = $('#custom-sections');
    customContainer.innerHTML = (content.customSections || []).map((item, i) => `<section class="section-shell section-pad custom-section" data-section="${esc(slug(item.id || `custom-${i + 1}`))}"><div class="section-wrap"><div class="section-kicker"><span>${String(i + 12).padStart(2, '0')}</span><span>MORE ABOUT ME</span></div><div class="custom-content"><p class="eyebrow-light">${esc(item.kicker || 'A little more')}</p><h2>${esc(item.title)}</h2><p>${esc(item.body)}</p></div></div></section>`).join('');

    const accent = validColor(content.appearance?.accent) || '#c4f06b';
    document.documentElement.style.setProperty('--accent', accent);
    document.documentElement.style.setProperty('--lime', accent);
    document.documentElement.style.setProperty('--font', content.appearance?.font === 'Arial' ? 'Arial, system-ui, sans-serif' : 'Manrope, Inter, system-ui, sans-serif');
    for (const section of document.querySelectorAll('[data-section]')) {
      const key = section.dataset.section;
      const style = content.appearance?.sections?.[key] || {};
      if (validColor(style.color)) section.style.backgroundColor = style.color;
      if (validColor(style.text)) section.style.setProperty('--section-text', style.text);
      const image = safeImage(style.image);
      if (image && image.startsWith('https://') && !/[()"'\\]/.test(image)) section.style.backgroundImage = `linear-gradient(rgba(12,20,30,.76),rgba(12,20,30,.82)),url(${image})`;
    }
    setupInteractions();
  }

  function setupInteractions() {
    const nav = $('#site-nav'), toggle = $('#menu-toggle');
    toggle.addEventListener('click', () => { const open = nav.classList.toggle('open'); toggle.setAttribute('aria-expanded', String(open)); toggle.setAttribute('aria-label', open ? 'Close navigation' : 'Open navigation'); });
    nav.addEventListener('click', event => { if (event.target.closest('a')) { nav.classList.remove('open'); toggle.setAttribute('aria-expanded', 'false'); } });
    const observer = new IntersectionObserver(entries => entries.forEach(entry => { if (entry.isIntersecting) { entry.target.classList.add('visible'); observer.unobserve(entry.target); } }), { threshold: .12 });
    document.querySelectorAll('.reveal').forEach(el => observer.observe(el));
    const dialog = $('#project-dialog'), dialogBody = $('#dialog-content');
    $('#project-grid').addEventListener('click', event => {
      const button = event.target.closest('[data-project]'); if (!button) return;
      const content = window.portfolioContent;
      const item = content?.projects?.find(p => p.id === button.dataset.project); if (!item) return;
      const live = safeLink(item.liveUrl), repo = safeLink(item.repoUrl), image = safeImage(item.image);
      dialogBody.className = 'dialog-content';
      dialogBody.innerHTML = `<span class="dialog-category">${esc(item.category || 'Selected project')}</span><h2>${esc(item.name)}</h2>${image ? `<img src="${esc(image)}" alt="${esc(item.name)}">` : ''}<p>${esc(item.details || item.summary)}</p><div class="tech-list">${(item.technologies || []).map(t => `<span>${esc(t)}</span>`).join('')}</div><div class="dialog-actions">${live ? `<a href="${esc(live)}" target="_blank" rel="noopener noreferrer">Open live project ↗</a>` : ''}${repo ? `<a href="${esc(repo)}" target="_blank" rel="noopener noreferrer">View source ↗</a>` : ''}</div>`;
      dialog.showModal();
    });
    $('#dialog-close').addEventListener('click', () => dialog.close());
    dialog.addEventListener('click', event => { if (event.target === dialog) dialog.close(); });

    const galleryRoot = $('#gallery-player');
    if (galleryRoot.querySelector('[data-gallery-slide]')) {
      let current = 0, timer = 0;
      const slides = [...galleryRoot.querySelectorAll('[data-gallery-slide]')];
      const dots = [...galleryRoot.querySelectorAll('[data-gallery-dot]')];
      const play = galleryRoot.querySelector('[data-gallery-play]');
      const paint = index => {
        current = (index + slides.length) % slides.length;
        slides.forEach((slide,i) => { slide.hidden = i !== current; });
        dots.forEach((dot,i) => { dot.setAttribute('aria-current', String(i === current)); });
        galleryRoot.querySelector('[data-gallery-count]').textContent = `${String(current+1).padStart(2,'0')} / ${String(slides.length).padStart(2,'0')}`;
      };
      const stop = () => { clearInterval(timer); timer = 0; play.setAttribute('aria-pressed','false'); play.innerHTML = 'Play slideshow <span>▶</span>'; };
      galleryRoot.addEventListener('click', event => {
        if (event.target.closest('[data-gallery-prev]')) { stop(); paint(current - 1); }
        if (event.target.closest('[data-gallery-next]')) { stop(); paint(current + 1); }
        const dot = event.target.closest('[data-gallery-dot]'); if (dot) { stop(); paint(Number(dot.dataset.galleryDot)); }
        if (event.target.closest('[data-gallery-play]')) {
          if (timer) stop();
          else { play.setAttribute('aria-pressed','true'); play.innerHTML = 'Pause slideshow <span>Ⅱ</span>'; timer = setInterval(() => paint(current + 1), Math.min(15000, Math.max(2000, Number(window.portfolioContent?.gallerySettings?.interval) || 5000))); }
        }
      });
      galleryRoot.addEventListener('keydown', event => {
        if (event.key === 'ArrowLeft') { event.preventDefault(); stop(); paint(current - 1); }
        if (event.key === 'ArrowRight') { event.preventDefault(); stop(); paint(current + 1); }
      });
      let touchStart = null;
      galleryRoot.querySelector('[data-gallery-stage]').addEventListener('pointerdown', event => { touchStart = event.pointerType === 'touch' ? event.clientX : null; });
      galleryRoot.querySelector('[data-gallery-stage]').addEventListener('pointerup', event => {
        if (touchStart === null) return;
        const distance = event.clientX - touchStart; touchStart = null;
        if (Math.abs(distance) > 45) { stop(); paint(current + (distance < 0 ? 1 : -1)); }
      });
      galleryRoot.addEventListener('pointerenter', event => { if (timer && event.pointerType === 'mouse') { clearInterval(timer); timer = -1; } });
      galleryRoot.addEventListener('pointerleave', event => { if (timer === -1 && play.getAttribute('aria-pressed') === 'true') timer = setInterval(() => paint(current + 1), Math.min(15000, Math.max(2000, Number(window.portfolioContent?.gallerySettings?.interval) || 5000))); });
      galleryRoot.addEventListener('focusin', () => { if (timer > 0) { clearInterval(timer); timer = -1; } });
      galleryRoot.addEventListener('focusout', event => { if (timer === -1 && !galleryRoot.contains(event.relatedTarget) && play.getAttribute('aria-pressed') === 'true') timer = setInterval(() => paint(current + 1), Math.min(15000, Math.max(2000, Number(window.portfolioContent?.gallerySettings?.interval) || 5000))); });
    }
  }

  load();
})();
