const { createClient } = require('@supabase/supabase-js');

const json = (statusCode, payload) => ({
  statusCode,
  headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
  body: JSON.stringify(payload)
});

exports.handler = async (event) => {
  if (event.httpMethod !== 'POST') return json(405, { error: 'Method not allowed.' });

  try {
    const { username, password } = JSON.parse(event.body || '{}');
    const expectedUsername = process.env.ADMIN_USERNAME;
    const adminEmail = process.env.ADMIN_EMAIL;
    const initialPassword = process.env.ADMIN_INITIAL_PASSWORD;
    const url = process.env.SUPABASE_URL;
    const anonKey = process.env.SUPABASE_ANON_KEY;
    const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

    if (!expectedUsername || !adminEmail || !initialPassword || !url || !anonKey || !serviceKey) {
      return json(503, { error: 'Admin login is not configured. Check the private Netlify environment variables.' });
    }
    if (typeof username !== 'string' || typeof password !== 'string' || !username || !password) {
      return json(400, { error: 'Username and password are required.' });
    }
    if (username !== expectedUsername) return json(401, { error: 'Invalid username or password.' });

    const admin = createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });
    const auth = createClient(url, anonKey, { auth: { persistSession: false, autoRefreshToken: false } });

    // Provision the configured administrator only when the account does not yet exist.
    // Existing passwords are never reset here, so a password change remains effective.
    const { data: usersData, error: listError } = await admin.auth.admin.listUsers({ page: 1, perPage: 1000 });
    if (listError) throw listError;
    let user = usersData.users.find((item) => item.email?.toLowerCase() === adminEmail.toLowerCase());

    if (!user) {
      const { data, error } = await admin.auth.admin.createUser({
        email: adminEmail,
        password: initialPassword,
        email_confirm: true,
        app_metadata: { role: 'admin', portfolio_admin_initialized: true }
      });
      if (error) throw error;
      user = data.user;
    } else if (user.app_metadata?.role !== 'admin' || user.app_metadata?.portfolio_admin_initialized !== true) {
      const { data, error } = await admin.auth.admin.updateUserById(user.id, {
        ...(user.app_metadata?.portfolio_admin_initialized === true ? {} : { password: initialPassword }),
        app_metadata: { ...(user.app_metadata || {}), role: 'admin', portfolio_admin_initialized: true }
      });
      if (error) throw error;
      user = data.user;
    }

    const { data, error } = await auth.auth.signInWithPassword({ email: adminEmail, password });
    if (error || !data.session) return json(401, { error: 'Invalid username or password.' });
    return json(200, { session: data.session });
  } catch (error) {
    console.error('Admin login failed:', error.message);
    return json(500, { error: 'The login service encountered an error. Check the server configuration.' });
  }
};
