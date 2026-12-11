document.addEventListener('DOMContentLoaded', async () => {
  const client = sb();
  const form = $('#order-form');
  const serviceSelect = $('#service-select');
  const packageSelect = $('#package-select');
  const status = $('#order-status');
  if (!client) {
    status.classList.remove('hidden');
    status.textContent = 'Database setup is required before orders can be submitted.';
    return;
  }
  const { data: services, error } = await client.from('services')
    .select('id,title,price_pkr,price_usd,packages').eq('active', true).order('sort_order');
  const { data: setting } = await client.from('site_settings').select('value')
    .eq('key', 'whatsapp_number').maybeSingle();
  if (setting?.value) cfg.WHATSAPP_NUMBER = setting.value;
  if (error) {
    serviceSelect.innerHTML = '<option value="">Could not load services</option>';
    status.classList.remove('hidden'); status.textContent = error.message; return;
  }
  serviceSelect.innerHTML = '<option value="">Select a service</option>' + (services || []).map(service =>
    `<option value="${esc(service.id)}">${esc(service.title)} — PKR ${esc(service.price_pkr ?? 'Quote')} / USD ${esc(service.price_usd ?? 'Quote')}</option>`
  ).join('');
  const updatePackages = () => {
    const service = (services || []).find(item => item.id === serviceSelect.value);
    const packages = Array.isArray(service?.packages) ? service.packages : [];
    packageSelect.innerHTML = '<option value="">' + (packages.length ? 'Select a package' : 'No fixed package — discuss requirements') + '</option>' +
      packages.map(item => `<option value="${esc(item.name || '')}">${esc(item.name || 'Package')} — PKR ${esc(item.price_pkr ?? 'Quote')} / USD ${esc(item.price_usd ?? 'Quote')}</option>`).join('');
  };
  serviceSelect.addEventListener('change', updatePackages);
  const requested = new URLSearchParams(location.search).get('service');
  if (requested) { serviceSelect.value = requested; updatePackages(); }

  form.addEventListener('submit', async event => {
    event.preventDefault();
    const values = new FormData(form);
    const files = $('#attachments').files;
    const serviceId = values.get('service_id');
    if (!serviceId) { status.classList.remove('hidden'); status.textContent = 'Please choose a service.'; return; }
    const payload = {
      customer_name: values.get('customer_name').trim(),
      customer_phone: values.get('customer_phone').trim(),
      customer_email: values.get('customer_email') || null,
      service_id: serviceId,
      package_name: values.get('package_name') || null,
      currency: values.get('currency'),
      budget: values.get('budget') || null,
      details: values.get('details').trim(), status: 'New'
    };
    const button = form.querySelector('button[type="submit"]');
    button.disabled = true; button.textContent = 'Submitting…';
    try {
      const orderId = crypto.randomUUID();
      const { error: orderError } = await client.from('orders').insert({ id: orderId, ...payload });
      if (orderError) throw orderError;
      const order = { id: orderId };
      const uploaded = [];
      for (const file of files) {
        if (file.size > 10 * 1024 * 1024) continue;
        const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
        const path = `${order.id}/${crypto.randomUUID()}-${safeName}`;
        const { error: uploadError } = await client.storage.from('order-attachments').upload(path, file);
        if (!uploadError) uploaded.push(path);
      }
      if (uploaded.length) {
        const { error: attachmentError } = await client.from('order_attachments').insert(uploaded.map(path => ({ order_id: order.id, storage_path: path })));
        if (attachmentError) console.error('Attachment metadata could not be saved:', attachmentError.message);
      }
      const service = services.find(item => item.id === serviceId)?.title || 'Service';
      const message = `New website order\nOrder: ${order.id}\nName: ${payload.customer_name}\nPhone: ${payload.customer_phone}\nService: ${service}\nPackage: ${payload.package_name || 'Not selected'}\nCurrency: ${payload.currency}\nBudget: ${payload.budget || 'Not specified'}\nDetails: ${payload.details}\nAttachments uploaded: ${uploaded.length}`;
      status.classList.remove('hidden');
      status.textContent = 'Order saved successfully. WhatsApp will open so you can send the request.';
      const target = waUrl(message);
      const opened = window.open(target, '_blank', 'noopener');
      if (!opened) location.href = target;
      form.reset(); updatePackages();
    } catch (submitError) {
      status.classList.remove('hidden'); status.textContent = 'Order could not be completed: ' + submitError.message;
    } finally {
      button.disabled = false; button.textContent = 'Submit Order & Continue to WhatsApp ↗';
    }
  });
});
