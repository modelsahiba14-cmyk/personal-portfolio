document.addEventListener('DOMContentLoaded', async () => {
  const client = sb();
  if (!client) { $('#config-warning')?.classList.remove('hidden'); return; }
  const { data: settingsData, error: settingsError } = await client.from('site_settings').select('key,value');
  if (settingsError) console.warn('Website settings could not load:', settingsError.message);
  const settings = Object.fromEntries((settingsData || []).map(item => [item.key, item.value]));
  $$('[data-setting]').forEach(element => {
    const value = settings[element.dataset.setting];
    if (value) element.textContent = value;
  });
  if (settings.site_name) document.title = document.title.replace('Personal Name', settings.site_name);
  if (settings.logo_text) $$('.initials').forEach(element => {
    element.innerHTML = `${esc(settings.logo_text.slice(0, -1))}<span>${esc(settings.logo_text.slice(-1))}</span>`;
  });
  const socialLinks = [['instagram_url', 'Instagram'], ['facebook_url', 'Facebook']]
    .filter(([key]) => settings[key])
    .map(([key, label]) => ({ label, url: safeHttpUrl(settings[key]) })).filter(item => item.url)
    .map(item => `<a class="link" href="${esc(item.url)}" target="_blank" rel="noopener noreferrer">${item.label} ↗</a>`).join('');
  $$('.footer').forEach(footer => {
    if (socialLinks && !footer.querySelector('.social-links')) {
      const group = document.createElement('span'); group.className = 'social-links'; group.innerHTML = socialLinks; footer.append(group);
    }
    if (settings.contact_email && !footer.querySelector('.email-link')) {
      const email = document.createElement('a'); email.className = 'link email-link';
      email.href = `mailto:${settings.contact_email}`; email.textContent = settings.contact_email; footer.append(email);
    }
    const whatsappDigits = String(settings.whatsapp_number || '').replace(/\D/g, '');
    if (whatsappDigits && !footer.querySelector('.whatsapp-link')) {
      const whatsapp = document.createElement('a'); whatsapp.className = 'link whatsapp-link';
      whatsapp.href = `https://wa.me/${whatsappDigits}`; whatsapp.target = '_blank';
      whatsapp.rel = 'noopener noreferrer'; whatsapp.textContent = 'WhatsApp ↗'; footer.append(whatsapp);
    }
  });

  const { data: services, error: serviceError } = await client.from('services')
    .select('*').eq('active', true).order('sort_order');
  if (serviceError) console.warn('Services could not load:', serviceError.message);
  if (services?.length) {
    const box = $('#services-list');
    if (box) box.innerHTML = services.map(service => `<a class="card" href="order.html?service=${encodeURIComponent(service.id)}">
      <div class="card-icon">${esc(service.icon || '✳')}</div><h3>${esc(service.title)}</h3>
      <p>${esc(service.description || '')}</p><p class="tag">${esc(service.price_pkr ?? 'Quote')} PKR · ${esc(service.price_usd ?? 'Quote')} USD</p></a>`).join('');
  }
  const { data: projects, error: projectError } = await client.from('projects')
    .select('*,project_images(*)').eq('published', true).order('created_at', { ascending: false });
  if (projectError) console.warn('Portfolio projects could not load:', projectError.message);
  if (projects?.length) {
    const box = $('#projects-list');
    if (box) box.innerHTML = projects.map(project => {
      const images = (project.project_images || []).map(item => `<img src="${esc(item.image_url)}" alt="${esc(project.title)}" loading="lazy">`).join('');
      return `<article class="card project"><div class="project-images">${images || '<div class="project-art"></div>'}</div>
        <div class="project-body"><span class="tag">${esc(project.category)}</span><h3>${esc(project.title)}</h3>
        <p class="muted">${esc(project.description || '')}</p>
        ${safeHttpUrl(project.project_url) ? `<a class="link" href="${esc(safeHttpUrl(project.project_url))}" target="_blank" rel="noopener noreferrer">View project ↗</a>` : ''}</div></article>`;
    }).join('');
  }
  const { data: reviews, error: reviewError } = await client.from('reviews')
    .select('*').eq('published', true).order('created_at', { ascending: false });
  if (reviewError) console.warn('Reviews could not load:', reviewError.message);
  if (reviews?.length) {
    const box = $('#reviews-list');
    if (box) box.innerHTML = reviews.map(review => `<article class="card review"><div class="stars">${'★'.repeat(Math.max(1, Math.min(5, review.rating || 5)))}</div>
      <p>“${esc(review.message)}”</p><strong>${esc(review.customer_name)}</strong></article>`).join('');
  }
  if ('IntersectionObserver' in window && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const targets = $$('.card, .panel, .section-head');
    targets.forEach(element => element.classList.add('scroll-reveal'));
    const observer = new IntersectionObserver(entries => entries.forEach(entry => {
      entry.target.classList.toggle('is-visible', entry.isIntersecting);
    }), { threshold: 0.12 });
    targets.forEach(element => observer.observe(element));
  }
});
