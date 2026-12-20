/* ============================================================================
 * Authentication: sign up, sign in, sign out, password reset, sessions.
 * Supabase keeps the session in the browser and refreshes it automatically.
 * ========================================================================== */
const Auth = (() => {
  const cfg = window.STOCKEASE_CONFIG || {};
  const $ = s => document.querySelector(s);
  let user = null;
  let view = 'signin';
  let note = '';

  const configured = () =>
    !!cfg.SUPABASE_URL && !/YOUR-PROJECT/i.test(cfg.SUPABASE_URL) &&
    !!cfg.SUPABASE_PUBLISHABLE_KEY && !/YOUR-/i.test(cfg.SUPABASE_PUBLISHABLE_KEY);

  const redirectUrl = () => location.origin + location.pathname;
  const client = () => {
    if (!LiveRepo.client) throw new Error('Accounts are not set up yet. Add your Supabase details to js/config.js.');
    return LiveRepo.client;
  };

  function friendly(err) {
    const m = (err && err.message) || '';
    if (/Invalid login credentials/i.test(m)) return 'Email or password is incorrect.';
    if (/Email not confirmed/i.test(m)) return 'Confirm your email first. Check your inbox for the link.';
    if (/already registered|already been registered/i.test(m)) return 'An account with this email already exists. Try signing in.';
    if (/rate limit|too many/i.test(m)) return 'Too many attempts. Wait a minute and try again.';
    if (/at least/i.test(m)) return m;
    return friendlyError(err);
  }

  function say(msg, isErr) {
    const p = $('#gate-msg');
    if (p) { p.textContent = msg; p.classList.toggle('err', !!isErr); }
  }

  const HANDLERS = {
    async signin(v) {
      const { data, error } = await client().auth.signInWithPassword({ email: v.email.trim(), password: v.password });
      if (error) throw error;
      user = data.user; startLive();
    },
    async signup(v) {
      if (v.password.length < 8) throw new Error('Use at least 8 characters for your password.');
      const { data, error } = await client().auth.signUp({
        email: v.email.trim(), password: v.password,
        options: { data: { full_name: v.name.trim() }, emailRedirectTo: redirectUrl() },
      });
      if (error) throw error;
      if (data.session) { user = data.user; startLive(); }
      else say('Account created. Check your email for a confirmation link, then sign in.');
    },
    async reset(v) {
      const { error } = await client().auth.resetPasswordForEmail(v.email.trim(), { redirectTo: redirectUrl() });
      if (error) throw error;
      say('If an account exists for that email, a reset link is on its way.');
    },
    async update(v) {
      if (v.password.length < 8) throw new Error('Use at least 8 characters for your password.');
      const { data, error } = await client().auth.updateUser({ password: v.password });
      if (error) throw error;
      view = 'signin'; user = data.user; startLive();
    },
  };

  function formFor(v) {
    const field = (label, name, type, auto) =>
      `<label>${label}<input name="${name}" type="${type}" autocomplete="${auto}" required></label>`;
    const link = (target, text) => `<button type="button" class="linkish" data-auth="${target}">${text}</button>`;
    const forms = {
      signin: `<form data-auth-form="signin" novalidate>${field('Email', 'email', 'email', 'email')}${field('Password', 'password', 'password', 'current-password')}<button class="btn" type="submit">Sign in</button></form>
        <div class="gate-links">${link('reset', 'Forgot password?')}${link('signup', 'Create an account')}</div>`,
      signup: `<form data-auth-form="signup" novalidate>${field('Full name', 'name', 'text', 'name')}${field('Email', 'email', 'email', 'email')}${field('Password (8+ characters)', 'password', 'password', 'new-password')}<button class="btn" type="submit">Create account</button></form>
        <div class="gate-links">${link('signin', 'Back to sign in')}</div>`,
      reset: `<form data-auth-form="reset" novalidate>${field('Email', 'email', 'email', 'email')}<button class="btn" type="submit">Send reset link</button></form>
        <div class="gate-links">${link('signin', 'Back to sign in')}</div>`,
      update: `<form data-auth-form="update" novalidate>${field('New password (8+ characters)', 'password', 'password', 'new-password')}<button class="btn" type="submit">Save new password</button></form>`,
    };
    const titles = { signin: 'Sign in', signup: 'Create your account', reset: 'Reset your password', update: 'Choose a new password' };
    return { title: titles[v], html: forms[v] };
  }

  function showGate(msg) {
    if (msg !== undefined) note = msg;
    const g = $('#gate');
    const f = formFor(view);
    g.hidden = false;
    g.innerHTML = `<div class="gate-card" role="dialog" aria-labelledby="gate-title">
      <div class="brand-lg"><svg width="28" height="28" viewBox="0 0 32 32" aria-hidden="true"><rect width="32" height="32" rx="9" fill="#163D2E"/><path d="M9 11.5 16 8l7 3.5v9L16 24l-7-3.5z" fill="none" stroke="#7FC8A6" stroke-width="2" stroke-linejoin="round"/></svg>StockEase</div>
      <h2 id="gate-title">${f.title}</h2>
      ${f.html}
      <p id="gate-msg" class="gate-msg" role="status">${esc(note)}</p>
      ${view === 'signin' || view === 'signup' || view === 'reset' ? `<div class="gate-or">or</div>
      <button type="button" class="btn ghost" data-act="start-demo" style="width:100%;justify-content:center">Explore the demo (no account)</button>` : ''}
    </div>`;
    const first = g.querySelector('input');
    if (first) first.focus();
  }

  function hideGate() { $('#gate').hidden = true; }

  async function init() {
    if (!configured() || !window.supabase) return null;
    const c = LiveRepo.connect();
    c.auth.onAuthStateChange((event, session) => {
      if (event === 'PASSWORD_RECOVERY') { view = 'update'; showGate(''); return; }
      if (event === 'SIGNED_IN' && session) { user = session.user; startLive(); }
    });
    const { data, error } = await c.auth.getSession();
    if (error) throw error;
    user = data.session ? data.session.user : null;
    return data.session;
  }

  async function signOut() {
    try { if (LiveRepo.client) await LiveRepo.client.auth.signOut(); } catch (e) { /* reload anyway */ }
    location.reload();
  }

  function footerHtml() {
    if (typeof db === 'undefined' || !db) return '';
    if (db.demo) return `<button class="nv" data-act="exit-demo" title="Leave the demo">${ic('x')}<span class="lbl">Exit demo</span></button>`;
    return `<div class="acct" title="${esc(user ? user.email : '')}">${esc(user ? user.email : 'Signed in')}</div>
      <button class="nv" data-act="sign-out">${ic('x')}<span class="lbl">Sign out</span></button>`;
  }

  // Form submissions on the sign-in screen.
  document.addEventListener('submit', async e => {
    const f = e.target.closest && e.target.closest('form[data-auth-form]');
    if (!f) return;
    e.preventDefault();
    const v = Object.fromEntries(new FormData(f));
    const btn = f.querySelector('button[type=submit]'), label = btn.textContent;
    btn.disabled = true; btn.textContent = 'Please wait…';
    try { await HANDLERS[f.dataset.authForm](v); }
    catch (err) { say(friendly(err), true); }
    finally { btn.disabled = false; btn.textContent = label; }
  });

  // Buttons on the sign-in screen and the sidebar.
  document.addEventListener('click', e => {
    const el = e.target.closest('[data-act],[data-auth]');
    if (!el) return;
    if (el.dataset.auth) { view = el.dataset.auth; showGate(''); return; }
    if (el.dataset.act === 'start-demo') return startDemo();
    if (el.dataset.act === 'exit-demo') return location.reload();
    if (el.dataset.act === 'sign-out') return signOut();
  });

  return {
    init, showGate, hideGate, configured, footerHtml, signOut,
    inRecovery: () => view === 'update',
  };
})();
