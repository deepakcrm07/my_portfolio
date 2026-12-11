(() => {
  'use strict';
  const $ = (q, root = document) => root.querySelector(q);
  const esc = value => String(value ?? '').replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
  const id = () => globalThis.crypto?.randomUUID?.() || `item-${Date.now()}-${Math.random().toString(16).slice(2, 8)}`;
  function withDefaults(saved, defaults) {
    return {
      ...defaults, ...saved,
      profile: { ...defaults.profile, ...(saved.profile || {}) },
      gallery: Array.isArray(saved.gallery) ? saved.gallery : [],
      gallerySettings: { ...(defaults.gallerySettings || {}), ...(saved.gallerySettings || {}) },
      sports: Array.isArray(saved.sports) ? saved.sports : [],
      appearance: {
        ...defaults.appearance, ...(saved.appearance || {}),
        sections: { ...defaults.appearance?.sections, ...(saved.appearance?.sections || {}) }
      }
    };
  }
  const names = {
    overview: 'Dashboard', profile: 'Profile & bio', highlights: 'Stats & highlights', projects: 'Projects', experience: 'Experience',
    education: 'Education', skills: 'Skills', certifications: 'Courses & certificates', achievements: 'Achievements',
    gallery: 'Photo gallery', sports: 'Sports & activities', interests: 'Interests', design: 'Section design', customSections: 'Custom sections', settings: 'Site settings'
  };
  const nav = [
    ['overview', '⌂'], ['profile', '◉'], ['highlights', '✳'], ['projects', '▧'], ['experience', '⌁'],
    ['education', '▤'], ['skills', '⌘'], ['certifications', '◇'], ['achievements', '✦'], ['gallery', '▧'], ['sports', '⚽'], ['interests', '♡'],
    ['design', '◈'], ['customSections', '＋'], ['settings', '⚙']
  ];
  let content = null, active = 'overview', saving = false, storageMode = 'tidb';
  const loginScreen = $('#login-screen'), adminApp = $('#admin-app'), saveState = $('#save-state');

  async function request(url, options = {}) {
    const response = await fetch(url, { credentials: 'same-origin', ...options, headers: { ...(options.body ? { 'Content-Type': 'application/json' } : {}), ...(options.headers || {}) } });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.error || 'Something went wrong.');
    return data;
  }
  function showLogin() { adminApp.hidden = true; loginScreen.hidden = false; }
  async function enterStudio() {
    loginScreen.hidden = true; adminApp.hidden = false;
    try {
      const [result, defaults] = await Promise.all([
        request('/api/content'),
        fetch('content.json', { headers: { Accept: 'application/json' } }).then(response => response.ok ? response.json() : {}).catch(() => ({}))
      ]);
      content = withDefaults(result.content || {}, defaults);
      storageMode = result.storageMode || 'tidb';
    } catch (e) { showNotice(`Portfolio data could not load: ${e.message}`, 'error'); }
    buildNav(); renderTab(active);
    setState(storageMode === 'local' ? 'Saved on this computer · TiDB disconnected' : 'All changes saved', storageMode === 'local' ? 'local' : '');
  }
  function buildNav() {
    $('#admin-nav').innerHTML = nav.map(([key, icon]) => `<button type="button" class="admin-nav-link ${key === active ? 'active' : ''}" data-tab="${key}"><span class="nav-symbol">${icon}</span><span>${esc(names[key])}</span>${key === 'projects' ? `<i>${content.projects?.length || 0}</i>` : ''}</button>`).join('');
  }
  function setState(text, cls = '') { saveState.textContent = text; saveState.className = `save-state ${cls}`; }
  function showNotice(text, type = 'ok') {
    let node = $('#notice'); if (!node) { node = document.createElement('div'); node.id = 'notice'; node.className = 'notice'; document.body.appendChild(node); }
    node.className = `notice ${type}`; node.textContent = text; node.classList.add('visible');
    clearTimeout(showNotice.timer); showNotice.timer = setTimeout(() => node.classList.remove('visible'), 3500);
  }
  function get(path) { return path.split('.').reduce((value, part) => value?.[part], content); }
  function set(path, value) {
    const parts = path.split('.'); let node = content;
    for (const part of parts.slice(0, -1)) node = node[part];
    node[parts.at(-1)] = value; setState('Unsaved edits', 'dirty');
  }
  function input(label, value, path, type = 'text', placeholder = '') {
    return `<label class="editor-field"><span>${esc(label)}</span><input type="${type}" data-path="${esc(path)}" value="${esc(value)}" placeholder="${esc(placeholder)}"></label>`;
  }
  function area(label, value, path, placeholder = '', rows = 4) {
    return `<label class="editor-field"><span>${esc(label)}</span><textarea rows="${rows}" data-path="${esc(path)}" placeholder="${esc(placeholder)}">${esc(value)}</textarea></label>`;
  }
  function lineList(label, values, path, hint = 'Separate each item with a new line.') {
    return `<label class="editor-field"><span>${esc(label)}</span><textarea rows="4" data-lines="${esc(path)}">${esc((values || []).join('\n'))}</textarea><small>${esc(hint)}</small></label>`;
  }
  function chipList(label, values, path) {
    return `<label class="editor-field"><span>${esc(label)}</span><input data-list="${esc(path)}" value="${esc((values || []).join(', '))}" placeholder="Java, React, MySQL"><small>Separate items with commas.</small></label>`;
  }
  function imageField(label, value, path) {
    const has = value ? `<span class="image-ready">Image added</span>` : '<span class="image-empty">No image selected</span>';
    const preview = /^(https:\/\/|data:image\/(png|jpeg|webp|gif);base64,)/i.test(String(value || '')) ? `<img src="${esc(value)}" alt="${esc(label)} preview" loading="lazy">` : '';
    return `<div class="editor-field image-field"><span>${esc(label)}</span><div class="image-tools"><input type="url" data-path="${esc(path)}" value="${esc(value)}" placeholder="https://… or upload a file"><label class="upload-button">Upload image<input type="file" accept="image/*" data-upload="${esc(path)}"></label></div>${preview ? `<div class="admin-image-preview">${preview}</div>` : ''}<small>${has} · Uploads are resized before saving.</small></div>`;
  }
  function pdfField(label, value, path) {
    const has = value ? 'Custom PDF ready · Save changes to publish' : 'Using the included résumé PDF';
    return `<div class="editor-field image-field"><span>${esc(label)}</span><div class="image-tools"><input type="text" data-path="${esc(path)}" value="${esc(value)}" placeholder="Paste a PDF URL or upload"><label class="upload-button">Upload PDF<input type="file" accept="application/pdf,.pdf" data-pdf-upload="${esc(path)}"></label></div><small>${has}. PDF upload size limit: 1.8 MB after encoding.</small></div>`;
  }
  function card(title, hint, body, remove = '') {
    let actions = '';
    if (remove) {
      const parts = remove.split('.');
      const index = Number(parts.pop());
      const items = get(parts.join('.')) || [];
      actions = `<div class="card-actions"><button type="button" class="move-button" data-move="${esc(remove)}" data-direction="-1" aria-label="Move ${esc(title)} up" title="Move up" ${index <= 0 ? 'disabled' : ''}>↑</button><button type="button" class="move-button" data-move="${esc(remove)}" data-direction="1" aria-label="Move ${esc(title)} down" title="Move down" ${index >= items.length - 1 ? 'disabled' : ''}>↓</button><button type="button" class="remove-button" data-remove="${esc(remove)}">Delete</button></div>`;
    }
    return `<article class="editor-card"><div class="editor-card-heading"><div><h3>${esc(title)}</h3>${hint ? `<p>${esc(hint)}</p>` : ''}</div>${actions}</div>${body}</article>`;
  }
  function addButton(path, label, create) { return `<button type="button" class="add-button" data-add="${esc(path)}" data-create="${esc(JSON.stringify(create))}"><span>＋</span>${esc(label)}</button>`; }

  function renderTab(tab) {
    active = tab; buildNav(); $('#tab-title').textContent = names[tab];
    const root = $('#admin-content');
    if (!content) { root.innerHTML = '<div class="editor-card">Portfolio content is not available. Check the TiDB connection and reload.</div>'; return; }
    root.innerHTML = ({
      overview: dashboard, profile: profileEditor, highlights: highlightsEditor, projects: projectsEditor,
      experience: experienceEditor, education: educationEditor, skills: skillsEditor, certifications: certificatesEditor,
      achievements: achievementsEditor, gallery: galleryEditor, sports: sportsEditor, interests: interestsEditor, design: designEditor, customSections: customEditor,
      settings: settingsEditor
    })[tab]();
    $('#admin-sidebar').classList.remove('open');
  }

  function dashboard() {
    const p = content.profile || {};
    const cards = [
      ['Projects', content.projects?.length || 0, 'Portfolio pieces'], ['Gallery photos', content.gallery?.length || 0, 'Slideshow images'],
      ['Skills', (content.skillGroups || []).reduce((n, group) => n + (group.items?.length || 0), 0), 'Across your skill groups'],
      ['Stats & highlights', content.highlights?.length || 0, 'Shown in your profile story']
    ];
    return `${storageMode === 'local' ? '<div class="local-storage-banner"><b>Local admin mode</b><span>TiDB is currently unreachable. Your saved edits are stored in <code>data/local-content.json</code> on this computer and will sync to TiDB when it reconnects.</span></div>' : ''}<div class="welcome-panel"><div><span class="admin-kicker">YOUR PORTFOLIO, YOUR WAY</span><h2>Good morning, ${esc(p.name || 'Deepak')} <span>✳</span></h2><p>Keep your story current. Edit any section, add a new project or change the visual style from here.</p><a class="admin-primary" href="/" target="_blank" rel="noopener">Preview portfolio ↗</a></div><div class="welcome-art"><span>D.</span><i>01<br>CMS</i></div></div><div class="dashboard-stats">${cards.map(([title, value, note]) => `<div class="dashboard-stat"><span>${esc(title)}</span><strong>${esc(value)}</strong><small>${esc(note)}</small></div>`).join('')}</div><div class="admin-section-heading"><div><span class="admin-kicker">QUICK ACCESS</span><h2>Pick up where you left off</h2></div></div><div class="quick-grid">${[['projects','▧','Add a project','Showcase work and links'],['profile','◉','Update your bio','Keep your intro fresh'],['design','◈','Tune the design','Set each section’s colors'],['achievements','✦','Add a milestone','Share a new win']].map(([tab,icon,title,sub])=>`<button class="quick-card" data-goto="${tab}"><span>${icon}</span><strong>${title}</strong><small>${sub}</small><i>↗</i></button>`).join('')}</div><div class="admin-tip"><span>✳</span><p><b>Quick tip</b><br>Your edits become public only after you press <b>Save changes</b>.</p></div>`;
  }
  function profileEditor() {
    const p = content.profile;
    p.cardCopy ||= {};
    return `<div class="tab-intro"><span class="admin-kicker">YOUR FIRST IMPRESSION</span><h2>Profile & bio</h2><p>Set your name, role and the story people see first.</p></div><div class="editor-grid">${card('Profile basics','Shown in your intro, about section and contact card.',`${input('Display name',p.name,'profile.name')}${input('Professional title',p.role,'profile.role')}${input('Headline',p.headline,'profile.headline')}${area('Short introduction',p.bio,'profile.bio','A few sentences about what you build…',5)}${area('About me',p.about,'profile.about','Your story, interests and what motivates you…',6)}${input('Location (optional)',p.location,'profile.location','text','City, country')}${input('Profile status (optional)',p.status || '','profile.status','text','e.g. Open to opportunities')}<label class="toggle-field"><input type="checkbox" data-check="profile.statusVisible" ${p.statusVisible?'checked':''}><span>Show this status on the home page</span></label>`) }${card('Photo & contact','Add a profile portrait and ways to reach you.',`${imageField('Profile photo',p.avatar,'profile.avatar')}${input('Email',p.email,'profile.email','email')}${input('Phone',p.phone,'profile.phone','tel')}${input('LinkedIn URL',p.linkedin,'profile.linkedin','url','https://linkedin.com/in/…')}${input('GitHub URL',p.github,'profile.github','url','https://github.com/…')}${input('Personal website URL',p.website,'profile.website','url','https://…')}`)}${card('Profile card design','Customize every label and supporting line on the hero portrait card.',`${input('Top label',p.cardCopy.label || 'BUILDING WITH PURPOSE','profile.cardCopy.label')}${input('Portrait index label',p.cardCopy.index || 'DEV','profile.cardCopy.index')}${input('Card eyebrow',p.cardCopy.kicker || 'CURRENTLY EXPLORING','profile.cardCopy.kicker')}${input('Currently exploring',p.cardCopy.exploring || 'Web · Cloud · AI','profile.cardCopy.exploring')}${input('Stack chips',p.cardCopy.stack || 'React · Node · SQL','profile.cardCopy.stack')}${input('Floating note (use a new line for a break)',p.cardCopy.note || 'From concept\nto launch','profile.cardCopy.note')}${input('Bottom caption',p.cardCopy.caption || 'A LITTLE LOGIC. A LOT OF CURIOSITY.','profile.cardCopy.caption')}`)}</div>`;
  }
  function highlightsEditor() {
    return `<div class="tab-intro"><span class="admin-kicker">A SNAPSHOT OF THE JOURNEY</span><h2>Stats & highlights</h2><p>These stats appear below your about section. Use only figures that describe your real experience.</p></div><div class="collection-list">${(content.highlights || []).map((item,i)=>card(`Stat ${String(i+1).padStart(2,'0')}`,'Label, value and supporting note.',`${input('Label',item.label,`highlights.${i}.label`)}${input('Value',item.value,`highlights.${i}.value`)}${input('Note',item.note,`highlights.${i}.note`)}`,`highlights.${i}`)).join('')}</div>${addButton('highlights','Add a stat',{label:'New stat',value:'01',note:''})}`;
  }
  function projectsEditor() {
    return `<div class="tab-intro"><span class="admin-kicker">YOUR WORK, MADE VISIBLE</span><h2>Projects</h2><p>Add projects, stack details, screenshots and working links. Project links show on the public card only when you provide them.</p></div><div class="collection-list">${(content.projects || []).map((item,i)=>card(`Project ${String(i+1).padStart(2,'0')} · ${item.name || 'Untitled'}`,'Edit the project card and its detail view.',`${input('Project name',item.name,`projects.${i}.name`)}${input('Category / type',item.category,`projects.${i}.category`)}${input('Short card description',item.summary,`projects.${i}.summary`)}${area('Full project details',item.details,`projects.${i}.details`,'What problem did it solve? What did you build?',4)}${chipList('Technologies',item.technologies,`projects.${i}.technologies`)}<div class="two-fields">${input('Live project URL',item.liveUrl,`projects.${i}.liveUrl`,'url','https://…')}${input('GitHub / source URL',item.repoUrl,`projects.${i}.repoUrl`,'url','https://github.com/…')}</div>${imageField('Project image / screenshot',item.image,`projects.${i}.image`)}<label class="toggle-field"><input type="checkbox" data-check="projects.${i}.featured" ${item.featured?'checked':''}><span>Feature this project</span></label>`,`projects.${i}`)).join('')}</div>${addButton('projects','Add project',{id:id(),name:'',category:'Project',summary:'',details:'',technologies:[],liveUrl:'',repoUrl:'',image:'',featured:false})}`;
  }
  function experienceEditor() {
    return `<div class="tab-intro"><span class="admin-kicker">WHERE PRACTICE MEETS PROGRESS</span><h2>Experience</h2><p>Internships, jobs, freelance work or volunteering.</p></div><div class="collection-list">${(content.experience || []).map((item,i)=>card(`Role ${String(i+1).padStart(2,'0')} · ${item.role || 'Untitled'}`,'Your professional timeline.',`${input('Role / position',item.role,`experience.${i}.role`)}<div class="two-fields">${input('Organization (optional)',item.organization,`experience.${i}.organization`)}${input('Time period',item.period,`experience.${i}.period`)}</div>${input('Location (optional)',item.location,`experience.${i}.location`)}${area('Role summary',item.summary,`experience.${i}.summary`,'What did you work on?',4)}${lineList('Responsibilities / outcomes',item.points,`experience.${i}.points`)}`,`experience.${i}`)).join('')}</div>${addButton('experience','Add experience',{id:id(),role:'',organization:'',period:'',location:'',summary:'',points:[]})}`;
  }
  function educationEditor() {
    return `<div class="tab-intro"><span class="admin-kicker">FOUNDATIONS & FOCUS</span><h2>Education</h2><p>Keep your qualifications, institution details and results up to date.</p></div><div class="collection-list">${(content.education || []).map((item,i)=>card(`Education ${String(i+1).padStart(2,'0')} · ${item.qualification || 'Untitled'}`,'Newest or most relevant entries can be moved to the top.',`${input('Qualification',item.qualification,`education.${i}.qualification`)}${input('Institution',item.institution,`education.${i}.institution`)}<div class="two-fields">${input('Location',item.location,`education.${i}.location`)}${input('Period',item.period,`education.${i}.period`)}</div><div class="two-fields">${input('Result / grade',item.result,`education.${i}.result`)}${input('Additional detail',item.details,`education.${i}.details`)}</div>`,`education.${i}`)).join('')}</div>${addButton('education','Add education',{id:id(),qualification:'',institution:'',location:'',period:'',result:'',details:''})}`;
  }
  function skillsEditor() {
    return `<div class="tab-intro"><span class="admin-kicker">THE TOOLS IN YOUR KIT</span><h2>Skills</h2><p>Use groups to keep your technologies and foundations easy to scan.</p></div><div class="collection-list">${(content.skillGroups || []).map((item,i)=>card(`Skill group ${String(i+1).padStart(2,'0')} · ${item.name || 'Untitled'}`,'Group title and comma-separated skills.',`${input('Group name',item.name,`skillGroups.${i}.name`)}${chipList('Skills in this group',item.items,`skillGroups.${i}.items`)}`,`skillGroups.${i}`)).join('')}</div>${addButton('skillGroups','Add skill group',{id:id(),name:'New skill group',items:[]})}`;
  }
  function certificatesEditor() {
    return `<div class="tab-intro"><span class="admin-kicker">COURSES, CERTIFICATES & TRAINING</span><h2>Learning record</h2><p>Add a proof link or image whenever you have one available.</p></div><div class="collection-list">${(content.certifications || []).map((item,i)=>card(`Certificate ${String(i+1).padStart(2,'0')} · ${item.name || 'Untitled'}`,'Course or training record.',`${input('Course / certificate name',item.name,`certifications.${i}.name`)}<div class="two-fields">${input('Issuer / platform',item.issuer,`certifications.${i}.issuer`)}${input('Year / date (optional)',item.date,`certifications.${i}.date`)}</div>${input('Credential link (optional)',item.credentialUrl,`certifications.${i}.credentialUrl`,'url','https://…')}${imageField('Certificate image (optional)',item.image,`certifications.${i}.image`)}`,`certifications.${i}`)).join('')}</div>${addButton('certifications','Add course or certificate',{id:id(),name:'',issuer:'',date:'',image:'',credentialUrl:''})}`;
  }
  function achievementsEditor() {
    return `<div class="tab-intro"><span class="admin-kicker">MILESTONES WORTH SHARING</span><h2>Achievements</h2><p>The resume does not list separate awards, so this section starts empty. Add achievements when you are ready.</p></div><div class="collection-list">${(content.achievements || []).map((item,i)=>card(`Achievement ${String(i+1).padStart(2,'0')} · ${item.title || 'Untitled'}`,'Award, milestone or recognition.',`${input('Title',item.title,`achievements.${i}.title`)}<div class="two-fields">${input('Date / year',item.date,`achievements.${i}.date`)}${input('Issuer (optional)',item.issuer,`achievements.${i}.issuer`)}</div>${area('Description',item.description,`achievements.${i}.description`,'What did this achievement mean?',3)}${imageField('Photo / certificate image (optional)',item.image,`achievements.${i}.image`)}`,`achievements.${i}`)).join('')}</div>${addButton('achievements','Add achievement',{id:id(),title:'',date:'',issuer:'',description:'',image:''})}`;
  }
  function galleryEditor() {
    content.gallery ||= [];
    content.appearance ||= { sections: {} };
    content.appearance.sections ||= {};
    content.appearance.sections.gallery ||= { color: '#101a2b', text: '#f5f6ef', image: '' };
    const g = content.gallerySettings;
    return `<div class="tab-intro"><span class="admin-kicker">MOMENTS, PLACES & PEOPLE</span><h2>Photo gallery</h2><p>Add and reorder photos, then shape how the gallery appears on the portfolio.</p><p>Photos are resized before saving. Use the arrow controls on each photo to set the order.</p></div>${card('Gallery section','Visibility, headings and slideshow behavior.',`<label class="toggle-field"><input type="checkbox" data-check="gallerySettings.visible" ${g.visible !== false?'checked':''}><span>Show gallery section and navigation link</span></label>${input('Small section label',g.kicker || 'COLLECTED MOMENTS','gallerySettings.kicker')}${input('Eyebrow',g.eyebrow || 'A life in frames','gallerySettings.eyebrow')}${input('Heading (use a new line for a line break)',g.heading || 'Moments along\nthe way.','gallerySettings.heading')}${area('Supporting description',g.description || 'A personal gallery of projects, places and memories.','gallerySettings.description','Describe the photos you share…',3)}<label class="editor-field"><span>Slideshow interval</span><select data-path="gallerySettings.interval"><option value="3000" ${Number(g.interval)===3000?'selected':''}>3 seconds</option><option value="5000" ${!g.interval || Number(g.interval)===5000?'selected':''}>5 seconds</option><option value="8000" ${Number(g.interval)===8000?'selected':''}>8 seconds</option><option value="12000" ${Number(g.interval)===12000?'selected':''}>12 seconds</option></select></label>`)}<div class="collection-list">${content.gallery.map((item,i)=>card(`Photo ${String(i+1).padStart(2,'0')} · ${item.caption || 'Untitled photo'}`,'Gallery photo, accessible description and caption.',`${imageField('Gallery photo',item.image,`gallery.${i}.image`)}${input('Photo description for accessibility',item.alt || '',`gallery.${i}.alt`,'text','Describe who or what is shown')}${input('Caption (optional)',item.caption || '',`gallery.${i}.caption`,'text','A short title or moment')}`,`gallery.${i}`)).join('')}</div>${addButton('gallery','Add gallery photo',{id:id(),image:'',alt:'',caption:''})}`;
  }
  function sportsEditor() {
    content.sports ||= [];
    content.appearance ||= { sections: {} };
    content.appearance.sections ||= {};
    content.appearance.sections.sports ||= { color: '#f5f6f2', text: '#17212e', image: '' };
    return `<div class="tab-intro"><span class="admin-kicker">SPORT, TEAMS & ACTIVE LIFE</span><h2>Sports & activities</h2><p>Add only the activities you want to share. Each entry can include your role, level, story and a photo.</p></div><div class="collection-list">${content.sports.map((item,i)=>card(`Activity ${String(i+1).padStart(2,'0')} · ${item.name || 'Untitled'}`,'Sport, team, competition or fitness milestone.',`${input('Sport / activity',item.name,`sports.${i}.name`)}<div class="two-fields">${input('Role / category (optional)',item.category,`sports.${i}.category`)}${input('Level, team or event (optional)',item.level,`sports.${i}.level`)}</div>${input('Year / period (optional)',item.period,`sports.${i}.period`)}${area('Story or achievement',item.description,`sports.${i}.description`,'What did you take part in or accomplish?',4)}${imageField('Sports photo (optional)',item.image,`sports.${i}.image`)}`,`sports.${i}`)).join('')}</div>${addButton('sports','Add sport or activity',{id:id(),name:'',category:'',level:'',period:'',description:'',image:''})}`;
  }
  function interestsEditor() {
    return `<div class="tab-intro"><span class="admin-kicker">THE PERSON OFF SCREEN</span><h2>Interests</h2><p>List hobbies, sports or activities. Resume items are filled in; add sports or other interests here.</p></div>${card('Interests & hobbies','One item per line.',lineList('Your interests',content.interests,'interests','Each line becomes a public chip.'))}`;
  }
  function designEditor() {
    const sections = Object.entries(content.appearance.sections || {});
    return `<div class="tab-intro"><span class="admin-kicker">A LOOK THAT FEELS LIKE YOU</span><h2>Section design</h2><p>Every portfolio section has its own background and text colors. You can also add a background image URL.</p></div>${card('Accent color','Used for buttons, highlights and small details.',`<label class="color-row"><span>Portfolio accent</span><input type="color" data-path="appearance.accent" value="${esc(content.appearance.accent || '#c4f06b')}"><code>${esc(content.appearance.accent || '#c4f06b')}</code></label><label class="editor-field"><span>Portfolio font</span><select data-path="appearance.font"><option ${content.appearance.font==='Manrope'?'selected':''}>Manrope</option><option ${content.appearance.font==='Arial'?'selected':''}>Arial</option></select></label>`)}<div class="design-grid">${sections.map(([key,style])=>card(names[key] || key,`Background and text styling for ${key}.`, `<label class="color-row"><span>Background color</span><input type="color" data-path="appearance.sections.${key}.color" value="${esc(style.color || '#f5f6f2')}"><code>${esc(style.color || '#f5f6f2')}</code></label><label class="color-row"><span>Text color</span><input type="color" data-path="appearance.sections.${key}.text" value="${esc(style.text || (['hero','skills','contact'].includes(key)?'#f5f6ef':'#17212e'))}"><code>${esc(style.text || (['hero','skills','contact'].includes(key)?'#f5f6ef':'#17212e'))}</code></label>${input('Background image URL (optional)',style.image || '',`appearance.sections.${key}.image`,'url','https://…')}`)).join('')}</div>`;
  }
  function customEditor() {
    return `<div class="tab-intro"><span class="admin-kicker">MAKE THE PORTFOLIO YOURS</span><h2>Custom sections</h2><p>Create extra sections for sports, volunteering, publications, a personal story or anything you want to show.</p></div><div class="collection-list">${(content.customSections || []).map((item,i)=>card(`Custom section ${String(i+1).padStart(2,'0')} · ${item.title || 'Untitled'}`,'Add a title, short eyebrow and body text.',`${input('Section title',item.title,`customSections.${i}.title`)}${input('Small label',item.kicker,`customSections.${i}.kicker`)}${area('Section content',item.body,`customSections.${i}.body`,'Write a few clear paragraphs…',5)}`,`customSections.${i}`)).join('')}</div>${addButton('customSections','Add custom section',{id:id(),title:'New section',kicker:'A little more',body:''})}`;
  }
  function settingsEditor() {
    content.settings.resume ||= {};
    return `<div class="tab-intro"><span class="admin-kicker">FINISHING TOUCHES</span><h2>Site settings</h2><p>Control the browser title, résumé download and portfolio backups.</p></div>${card('Portfolio metadata','Used in the browser tab and page description.',`${input('Browser title',content.settings.siteTitle,'settings.siteTitle')}${input('Short tagline',content.settings.tagline,'settings.tagline')}`)}${card('Résumé download','Upload an updated PDF and choose how the download appears.',`<label class="toggle-field"><input type="checkbox" data-check="settings.showResume" ${content.settings.showResume?'checked':''}><span>Show “Download résumé” on the portfolio</span></label>${input('Button label',content.settings.resume.label || 'Download résumé','settings.resume.label')}${input('Download filename',content.settings.resume.filename || 'Deepak-Resume.pdf','settings.resume.filename')}${pdfField('Résumé PDF',content.settings.resume.file || '', 'settings.resume.file')}<p class="admin-footnote">The included PDF remains available when no replacement is uploaded.</p>`)}${card('Backup and restore','Download a copy before large edits, or restore a backup from this portfolio.',`<div class="backup-actions"><button type="button" class="admin-ghost" data-export>Download JSON backup</button><label class="upload-button">Import backup<input type="file" accept="application/json,.json" data-import></label></div><small>Import loads the backup as unsaved edits. Review it, then press Save changes.</small>`)}`;
  }

  document.addEventListener('input', event => {
    const target = event.target;
    if (target.dataset.path) set(target.dataset.path, target.type === 'number' || target.tagName === 'SELECT' ? Number(target.value) : target.value);
    else if (target.dataset.list) set(target.dataset.list, target.value.split(',').map(x => x.trim()).filter(Boolean));
    else if (target.dataset.lines) set(target.dataset.lines, target.value.split('\n').map(x => x.trim()).filter(Boolean));
    else return;
    if (target.type === 'color') target.nextElementSibling.textContent = target.value;
  });
  document.addEventListener('change', async event => {
    const target = event.target;
    if (target.dataset.check) set(target.dataset.check, target.checked);
    if (target.hasAttribute('data-import') && target.files?.[0]) {
      try {
        const imported = JSON.parse(await target.files[0].text());
        if (!imported?.profile || !Array.isArray(imported.projects) || !imported.appearance?.sections || !imported.settings) throw new Error('This file is not a valid portfolio backup.');
        if (window.confirm('Load this backup? It will replace the current editor content after you save.')) {
          content = imported;
          setState('Backup loaded · not saved yet', 'dirty');
          buildNav(); renderTab(active);
          showNotice('Backup loaded. Review it, then save to apply.');
        }
      } catch (error) { showNotice(error.message || 'Could not read this backup file.', 'error'); }
      target.value = '';
      return;
    }
    if (target.dataset.pdfUpload && target.files?.[0]) {
      const file = target.files[0];
      try {
        if (file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) throw new Error('Choose a PDF file.');
        if (file.size > 1_300_000) throw new Error('PDF must be smaller than 1.3 MB so it fits the portfolio storage limit.');
        const data = await new Promise((resolve, reject) => { const reader = new FileReader(); reader.onerror = () => reject(new Error('Could not read the PDF.')); reader.onload = () => resolve(reader.result); reader.readAsDataURL(file); });
        set(target.dataset.pdfUpload, data);
        set('settings.resume.filename', file.name);
        showNotice('Résumé PDF added. Save changes to publish it.');
        renderTab(active);
      } catch (error) { showNotice(error.message, 'error'); }
      target.value = '';
      return;
    }
    if (!target.dataset.upload || !target.files?.[0]) return;
    try {
      const file = target.files[0];
      if (!file.type.startsWith('image/')) throw new Error('Choose an image file.');
      if (file.size > 12 * 1024 * 1024) throw new Error('Image is too large. Choose a file under 12 MB.');
      const result = await compressImage(file);
      if (new Blob([result]).size > 600_000) throw new Error('Image is still too large after resizing. Choose a smaller image or paste a secure image URL.');
      set(target.dataset.upload, result); showNotice('Image added. Save changes to publish it.');
      const card = target.closest('.image-field'); const status = card?.querySelector('small'); if (status) status.textContent = 'Image added · Save to publish';
      if (card) { let preview = card.querySelector('.admin-image-preview'); if (!preview) { preview = document.createElement('div'); preview.className = 'admin-image-preview'; card.querySelector('.image-tools').after(preview); } preview.innerHTML = `<img src="${result}" alt="Uploaded image preview">`; }
    } catch (error) { showNotice(error.message, 'error'); }
    target.value = '';
  });
  function compressImage(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = () => reject(new Error('Could not read the image.'));
      reader.onload = () => {
        const image = new Image();
        image.onerror = () => reject(new Error('Image format could not be opened.'));
        image.onload = () => {
          const scale = Math.min(1, 900 / Math.max(image.width, image.height));
          const canvas = document.createElement('canvas'); canvas.width = Math.round(image.width * scale); canvas.height = Math.round(image.height * scale);
          canvas.getContext('2d').drawImage(image, 0, 0, canvas.width, canvas.height);
          resolve(canvas.toDataURL('image/jpeg', 0.66));
        };
        image.src = reader.result;
      };
      reader.readAsDataURL(file);
    });
  }

  document.addEventListener('click', event => {
    const tab = event.target.closest('[data-tab]'); if (tab) return renderTab(tab.dataset.tab);
    const goto = event.target.closest('[data-goto]'); if (goto) return renderTab(goto.dataset.goto);
    const exportButton = event.target.closest('[data-export]');
    if (exportButton && content) {
      const filename = String(content.profile?.name || 'portfolio').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'portfolio';
      const url = URL.createObjectURL(new Blob([JSON.stringify(content, null, 2)], { type: 'application/json' }));
      const link = document.createElement('a'); link.href = url; link.download = `${filename}-portfolio-backup-${new Date().toISOString().slice(0, 10)}.json`; link.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      showNotice('Portfolio backup downloaded.');
      return;
    }
    const add = event.target.closest('[data-add]');
    if (add) {
      const path = add.dataset.add, create = JSON.parse(add.dataset.create); const arr = get(path);
      if (Array.isArray(arr)) {
        arr.push(create);
        if (path === 'customSections') {
          content.appearance.sections ||= {};
          content.appearance.sections[create.id] = { color: '#f5f6f2', text: '#17212e', image: '' };
        }
        setState('Unsaved edits', 'dirty'); renderTab(active); window.scrollTo({ top: 0, behavior: 'smooth' });
      }
      return;
    }
    const move = event.target.closest('[data-move]');
    if (move) {
      const parts = move.dataset.move.split('.');
      const index = Number(parts.pop()), next = index + Number(move.dataset.direction);
      const items = get(parts.join('.'));
      if (Array.isArray(items) && Number.isInteger(index) && next >= 0 && next < items.length) {
        const [item] = items.splice(index, 1); items.splice(next, 0, item);
        setState('Order changed · not saved yet', 'dirty'); renderTab(active);
      }
      return;
    }
    const remove = event.target.closest('[data-remove]');
    if (remove) {
      if (!window.confirm('Delete this item? Save changes to apply the deletion.')) return;
      const parts = remove.dataset.remove.split('.'), index = Number(parts.pop()), arr = get(parts.join('.'));
      if (Array.isArray(arr) && Number.isInteger(index)) {
        const removed = arr[index];
        arr.splice(index, 1);
        if (parts[0] === 'customSections' && removed?.id) delete content.appearance.sections[removed.id];
        setState('Unsaved edits', 'dirty'); renderTab(active);
      }
    }
  });

  $('#admin-content').addEventListener('input', () => setState('Unsaved edits', 'dirty'));
  $('#save-button').addEventListener('click', async () => {
    if (saving || !content) return;
    saving = true; $('#save-button').disabled = true; $('#save-button').textContent = 'Saving…';
    try {
      const result = await request('/api/admin/content', { method: 'PUT', body: JSON.stringify({ content }) });
      storageMode = result.storageMode || storageMode;
      setState(storageMode === 'local' ? 'Saved on this computer' : 'Saved just now', storageMode === 'local' ? 'local' : '');
      showNotice(storageMode === 'local' ? 'Saved locally. Your edits will stay on this computer until TiDB reconnects.' : 'Your portfolio updates are live.');
    }
    catch (error) { setState('Could not save', 'error'); showNotice(error.message, 'error'); }
    finally { saving = false; $('#save-button').disabled = false; $('#save-button').innerHTML = 'Save changes <span>↗</span>'; }
  });
  $('#logout-button').addEventListener('click', async () => { try { await request('/api/admin/logout', { method: 'POST' }); } catch { } showLogin(); });
  $('#sidebar-toggle').addEventListener('click', () => $('#admin-sidebar').classList.toggle('open'));
  $('#login-form').addEventListener('submit', async event => {
    event.preventDefault(); const form = event.currentTarget, button = form.querySelector('button'), error = $('#login-error'); error.hidden = true; button.disabled = true; button.textContent = 'Signing in…';
    try { await request('/api/admin/login', { method: 'POST', body: JSON.stringify({ email: form.email.value, password: form.password.value }) }); form.reset(); await enterStudio(); }
    catch (e) { error.textContent = e.message; error.hidden = false; }
    finally { button.disabled = false; button.innerHTML = 'Open my portfolio studio <span>↗</span>'; }
  });
  window.addEventListener('beforeunload', event => { if (saveState.classList.contains('dirty')) { event.preventDefault(); event.returnValue = ''; } });
  request('/api/admin/session').then(enterStudio).catch(showLogin);
})();
