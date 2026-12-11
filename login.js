document.querySelector('#login').addEventListener('submit', async (event) => {
  event.preventDefault();
  const form = event.currentTarget;
  const values = new FormData(form);
  const status = document.querySelector('#login-status');
  const button = form.querySelector('button');
  button.disabled = true;
  status.classList.remove('hidden');
  status.textContent = 'Signing in…';
  try {
    const response = await fetch('/.netlify/functions/admin-login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: values.get('username'), password: values.get('password') })
    });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || 'Login failed.');
    const client = sb();
    if (!client) throw new Error('Supabase browser configuration is missing.');
    const { error: sessionError } = await client.auth.setSession({ access_token: result.session.access_token, refresh_token: result.session.refresh_token });
    if (sessionError) throw sessionError;
    location.replace('dashboard.html');
  } catch (error) {
    status.textContent = error.message || 'Unable to sign in.';
    button.disabled = false;
  }
});
