const WORKER_URL = 'https://finflow-paystack-billing.heinrichvandermerwe40.workers.dev';
const FIREBASE_WEB_API_KEY = 'AIzaSyAY1rA0IofLF1oK5pPmbqxVQoM80qmmfks';
const ALLOWED_DEV_EMAIL = 'heinrichvandermerwe40@gmail.com';
const SESSION_KEY = 'finflow_hq_session_v1';

const STAGES = ['Lead', 'Trial', 'Beta', 'Pro', 'Paused'];

const EMAIL_PRESETS = {
  day3_csv_nudge: {
    subject: 'Quick tip: upload your bank CSV instead of typing',
    headline: 'Skip typing your expenses one by one',
    body: [
      'Typing every Checkers slip and fuel stop gets old fast.',
      'Open your banking app, download last month as a CSV, and drop it into FinFlow under Spending. Local shops get sorted for you and duplicate rows are skipped.',
      'You never need to share a banking password or PIN.',
    ],
    cta: 'Upload a bank CSV',
  },
  payday_routine: {
    subject: 'Payday check-in: see what is left after debit orders',
    headline: 'Check your real balance before debit orders run',
    body: [
      'Salary lands, debit orders wait a few days, and your bank balance looks bigger than what you can actually spend.',
      'Open FinFlow for five minutes today to check your upcoming bills and see what is actually left until next payday.',
    ],
    cta: 'Open FinFlow',
  },
  sars_tfsa_reminder: {
    subject: 'Check your R 46,000 tax-free cap before 28 February',
    headline: 'Check your R 46,000 tax-free limit',
    body: [
      'South Africa’s 2026/27 annual tax-free savings limit is R 46,000 (with a R 500,000 lifetime cap). Going over triggers a 40% SARS penalty on the extra amount.',
      'Open Budgets & Goals in FinFlow to check how much room you have left before 28 February.',
    ],
    cta: 'Check my tax-free limit',
  },
  januworry_reset: {
    subject: 'A clean look at your money for January',
    headline: 'Get a clean look at January',
    body: [
      'December slips spread across two bank accounts and a credit card make January feel longer than it is.',
      'Drop your December CSV into FinFlow to spot quiet monthly subscriptions and see your combined balance in one place.',
    ],
    cta: 'Open my dashboard',
  },
  welcome: {
    subject: 'Welcome to FinFlow',
    headline: 'Thanks for signing up for FinFlow',
    body: [
      'Your FinFlow account is live and starts clean at R 0.00.',
      'Add your main bank account under My Banks or drop in a CSV statement from your banking app under Spending.',
    ],
    cta: 'Open FinFlow',
  },
};

const state = {
  session: null,
  status: null,
  contacts: [],
  automations: [],
  promotions: [],
  posts: [],
  activity: [],
  settings: {
    fromName: 'FinFlow Simple Money',
    fromEmail: 'Heinrichvandermerwe40@gmail.com',
    replyTo: 'Heinrichvandermerwe40@gmail.com',
  },
  stageFilter: 'All',
  autoFilter: 'all',
  activeTab: 'crm',
};

const $ = (id) => document.getElementById(id);

function esc(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function showNotice(text, tone = 'info') {
  const el = $('global-notice');
  if (!text) {
    el.className = 'alert hidden';
    el.textContent = '';
    return;
  }
  el.className = `alert ${tone === 'ok' ? 'ok' : tone === 'err' ? 'err' : ''}`;
  el.textContent = text;
}

function apiHeaders() {
  const h = { 'Content-Type': 'application/json' };
  if (state.session?.idToken) h.Authorization = `Bearer ${state.session.idToken}`;
  return h;
}

function qs() {
  return `?senderEmail=${encodeURIComponent(state.session?.email || ALLOWED_DEV_EMAIL)}`;
}

async function apiJson(path, options = {}) {
  const res = await fetch(`${WORKER_URL}${path}`, {
    ...options,
    headers: { ...apiHeaders(), ...(options.headers || {}) },
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || `Request failed (${res.status})`);
  return data;
}

function buildEmailHtml(subject, headline, paragraphs, ctaLabel) {
  const bodyHtml = paragraphs
    .map((p) => `<p style="margin:0 0 13px 0;font-size:14.5px;line-height:1.6;color:#2D2822;">${esc(p)}</p>`)
    .join('');
  return `<!doctype html>
<html lang="en">
  <body style="margin:0;padding:24px 12px;background:#F6F1E5;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#2D2822;">
    <div style="max-width:540px;margin:0 auto;background:#FFFDF8;border:1.5px solid #DED4BE;border-radius:18px;overflow:hidden;">
      <div style="height:6px;background:linear-gradient(90deg,#1F513F 0%,#D89A32 33%,#3B6B7C 66%,#C86478 100%);"></div>
      <div style="padding:22px 26px;">
        <p style="margin:0 0 10px 0;font-size:15px;font-weight:800;color:#1F513F;">FinFlow Simple Money</p>
        <h1 style="margin:0 0 12px 0;font-size:20px;line-height:1.3;color:#1E1A16;">${esc(headline)}</h1>
        <p style="margin:0 0 12px 0;font-size:14.5px;font-weight:600;">Hi there,</p>
        ${bodyHtml}
        <a href="https://finflow-za.web.app/app" style="display:inline-block;margin-top:8px;padding:11px 22px;border-radius:999px;background:#1F513F;color:#FFFDF8;text-decoration:none;font-size:13.5px;font-weight:700;border:1.5px solid #C9AA72;">${esc(ctaLabel)} &rarr;</a>
        <p style="margin:20px 0 0 0;padding-top:14px;border-top:1px solid #EFE7D4;font-size:11.5px;color:#7A6F60;">
          FinFlow Simple Money · South Africa · WhatsApp support: 081 534 9663<br/>
          <a href="${WORKER_URL}/api/email/unsubscribe?email=preview" style="color:#1F513F;">Unsubscribe in one click</a>
        </p>
      </div>
    </div>
  </body>
</html>`;
}

function getCurrentEmailPayload() {
  const key = $('email-template').value;
  if (key === 'custom_broadcast') {
    const subject = $('email-custom-subject').value.trim() || 'Quick update from FinFlow';
    const headline = $('email-custom-headline').value.trim() || subject;
    const paragraphs = $('email-custom-body')
      .value.split(/\n{2,}/)
      .map((s) => s.trim())
      .filter(Boolean);
    const html = buildEmailHtml(subject, headline, paragraphs, 'Open FinFlow');
    const text = `${headline}\n\n${paragraphs.join('\n\n')}\n\nOpen FinFlow: https://finflow-za.web.app/app`;
    return { subject, html, text };
  }
  const p = EMAIL_PRESETS[key] || EMAIL_PRESETS.day3_csv_nudge;
  const html = buildEmailHtml(p.subject, p.headline, p.body, p.cta);
  const text = `${p.headline}\n\n${p.body.join('\n\n')}\n\n${p.cta}: https://finflow-za.web.app/app`;
  return { subject: p.subject, html, text };
}

function renderEmailPreview() {
  const isCustom = $('email-template').value === 'custom_broadcast';
  $('custom-email-fields').classList.toggle('hidden', !isCustom);
  const { subject, html } = getCurrentEmailPayload();
  $('email-subject-preview').textContent = subject;
  $('email-preview-frame').srcdoc = html;
}

function switchTab(tabName) {
  state.activeTab = tabName;
  document.querySelectorAll('.tab').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.tab === tabName);
  });
  document.querySelectorAll('.panel').forEach((panel) => {
    panel.classList.toggle('hidden', panel.id !== `panel-${tabName}`);
  });
  showNotice('');
}

function renderAll() {
  $('kpi-contacts').textContent = String(state.contacts.length);
  $('kpi-subscribed').textContent = String(state.contacts.filter((c) => c.subscribed).length);
  $('kpi-automations').textContent = String(state.automations.filter((a) => a.enabled).length);
  $('kpi-promos').textContent = String(state.promotions.filter((p) => p.active).length);

  renderCrm();
  renderAutomations();
  renderPromotions();
  renderSocials();
  renderSettingsAndActivity();
  renderEmailPreview();
}

function renderCrm() {
  const filterBar = $('crm-stage-filters');
  filterBar.innerHTML = ['All', ...STAGES]
    .map(
      (st) =>
        `<button type="button" class="pill ${state.stageFilter === st ? 'active' : ''}" data-stage="${st}">${st}</button>`
    )
    .join('');
  filterBar.querySelectorAll('button').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.stageFilter = btn.dataset.stage;
      renderCrm();
    });
  });

  const q = $('crm-search').value.trim().toLowerCase();
  const filtered = state.contacts.filter((c) => {
    if (state.stageFilter !== 'All' && c.stage !== state.stageFilter) return false;
    if (!q) return true;
    return (
      c.email.toLowerCase().includes(q) ||
      (c.name || '').toLowerCase().includes(q) ||
      (c.notes || '').toLowerCase().includes(q)
    );
  });

  const list = $('crm-list');
  if (filtered.length === 0) {
    list.innerHTML = `<div class="list-row"><span class="muted">No contacts yet. Add your first lead above or wait for new FinFlow sign-ups.</span></div>`;
    return;
  }

  list.innerHTML = filtered
    .map(
      (c) => `
    <div class="list-row">
      <div>
        <strong>${esc(c.name || c.email)}</strong>
        <div class="muted small">${esc(c.email)}${c.notes ? ` · ${esc(c.notes)}` : ''} · ${c.subscribed ? 'Opted in' : 'Unsubscribed'}</div>
      </div>
      <div class="row wrap">
        <select class="crm-stage-sel" data-email="${esc(c.email)}" style="width:auto;padding:4px 10px;border-radius:999px;font-size:11.5px;font-weight:700;">
          ${STAGES.map((st) => `<option value="${st}" ${c.stage === st ? 'selected' : ''}>${st}</option>`).join('')}
        </select>
        ${
          c.whatsapp
            ? `<a href="https://wa.me/${esc(c.whatsapp.replace(/[^\d]/g, ''))}" target="_blank" rel="noreferrer" class="btn primary small">WhatsApp</a>`
            : ''
        }
        <button type="button" class="btn danger-ghost small crm-del-btn" data-id="${esc(c.id)}">Delete</button>
      </div>
    </div>`
    )
    .join('');

  list.querySelectorAll('.crm-stage-sel').forEach((sel) => {
    sel.addEventListener('change', async () => {
      try {
        await apiJson('/api/crm/contacts', {
          method: 'POST',
          body: JSON.stringify({
            senderEmail: state.session.email,
            email: sel.dataset.email,
            stage: sel.value,
          }),
        });
        await syncAll();
      } catch (err) {
        showNotice(err.message, 'err');
      }
    });
  });

  list.querySelectorAll('.crm-del-btn').forEach((btn) => {
    btn.addEventListener('click', async () => {
      try {
        await apiJson(`/api/crm/contacts/${encodeURIComponent(btn.dataset.id)}${qs()}`, {
          method: 'DELETE',
        });
        await syncAll();
      } catch (err) {
        showNotice(err.message, 'err');
      }
    });
  });
}

function renderAutomations() {
  const bar = $('auto-category-filters');
  const cats = [
    ['all', `All (${state.automations.length})`],
    ['onboarding', 'Onboarding'],
    ['retention', 'Monthly Habits'],
    ['promotions', 'Seasonal Promos'],
  ];
  bar.innerHTML = cats
    .map(
      ([id, label]) =>
        `<button type="button" class="pill ${state.autoFilter === id ? 'active' : ''}" data-cat="${id}">${label}</button>`
    )
    .join('');
  bar.querySelectorAll('button').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.autoFilter = btn.dataset.cat;
      renderAutomations();
    });
  });

  const grid = $('automations-grid');
  const items = state.automations.filter(
    (a) => state.autoFilter === 'all' || a.category === state.autoFilter
  );
  grid.innerHTML = items
    .map(
      (a) => `
    <div class="item-card">
      <div class="stack" style="gap:6px;">
        <div class="toolbar">
          <h4>${esc(a.title)}</h4>
          <button type="button" class="pill ${a.enabled ? 'ok' : ''} auto-toggle" data-id="${esc(a.id)}" data-enabled="${a.enabled}">
            ${a.enabled ? 'Active · 24/7' : 'Paused'}
          </button>
        </div>
        <div class="small" style="color:var(--green);font-weight:700;">${esc(a.schedule)} · Sent ${a.runCount}x</div>
        <p>${esc(a.description)}</p>
      </div>
      <div class="toolbar">
        <span class="muted small">${esc(a.category)}</span>
        <button type="button" class="btn ghost small auto-test" data-id="${esc(a.id)}">Send Test</button>
      </div>
    </div>`
    )
    .join('');

  grid.querySelectorAll('.auto-toggle').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const next = btn.dataset.enabled !== 'true';
      try {
        await apiJson('/api/crm/automations', {
          method: 'POST',
          body: JSON.stringify({ senderEmail: state.session.email, id: btn.dataset.id, enabled: next }),
        });
        showNotice(`Automation updated (${next ? 'Active 24/7' : 'Paused'}).`, 'ok');
        await syncAll();
      } catch (err) {
        showNotice(err.message, 'err');
      }
    });
  });

  grid.querySelectorAll('.auto-test').forEach((btn) => {
    btn.addEventListener('click', async () => {
      try {
        const res = await apiJson('/api/crm/automations/run', {
          method: 'POST',
          body: JSON.stringify({
            senderEmail: state.session.email,
            id: btn.dataset.id,
            testEmail: state.session.email,
          }),
        });
        showNotice(res.message || 'Test sent.', res.mode === 'setup_required' ? 'info' : 'ok');
        await syncAll();
      } catch (err) {
        showNotice(err.message, 'err');
      }
    });
  });
}

function renderPromotions() {
  const grid = $('promotions-grid');
  grid.innerHTML = state.promotions
    .map(
      (p) => `
    <div class="item-card">
      <div class="stack" style="gap:6px;">
        <div class="toolbar">
          <span class="pill gold">${esc(p.code)}</span>
          <div class="row">
            <button type="button" class="pill ${p.active ? 'ok' : ''} promo-toggle" data-id="${esc(p.id)}" data-active="${p.active}">
              ${p.active ? 'Active' : 'Paused'}
            </button>
            <button type="button" class="btn danger-ghost small promo-del" data-id="${esc(p.id)}">Delete</button>
          </div>
        </div>
        <h4>${esc(p.title)}</h4>
        <p>${esc(p.offerSummary)}</p>
        <span class="muted small">Valid: ${esc(p.validUntil)}</span>
      </div>
      <div class="row wrap">
        <button type="button" class="btn primary small promo-email" data-id="${esc(p.id)}">Email Promo</button>
        <button type="button" class="btn ghost small promo-social" data-id="${esc(p.id)}">Share to Socials</button>
      </div>
    </div>`
    )
    .join('');

  grid.querySelectorAll('.promo-toggle').forEach((btn) => {
    btn.addEventListener('click', async () => {
      await apiJson('/api/crm/promotions', {
        method: 'POST',
        body: JSON.stringify({
          senderEmail: state.session.email,
          id: btn.dataset.id,
          active: btn.dataset.active !== 'true',
        }),
      });
      await syncAll();
    });
  });

  grid.querySelectorAll('.promo-del').forEach((btn) => {
    btn.addEventListener('click', async () => {
      await apiJson(`/api/crm/promotions/${encodeURIComponent(btn.dataset.id)}${qs()}`, {
        method: 'DELETE',
      });
      await syncAll();
    });
  });

  grid.querySelectorAll('.promo-email').forEach((btn) => {
    btn.addEventListener('click', () => {
      const p = state.promotions.find((x) => x.id === btn.dataset.id);
      if (!p) return;
      $('email-template').value = 'custom_broadcast';
      $('email-custom-subject').value = `${p.title} (${p.code})`;
      $('email-custom-headline').value = p.title;
      $('email-custom-body').value = `${p.offerSummary}\n\nOffer code: ${p.code} (Valid: ${p.validUntil}). Open FinFlow to get started.`;
      switchTab('emails');
      renderEmailPreview();
    });
  });

  grid.querySelectorAll('.promo-social').forEach((btn) => {
    btn.addEventListener('click', () => {
      const p = state.promotions.find((x) => x.id === btn.dataset.id);
      if (!p) return;
      $('social-caption').value = `${p.title}: ${p.offerSummary} Use code ${p.code} at https://finflow-za.web.app`;
      updateSocialLinks();
      switchTab('socials');
    });
  });
}

function updateSocialLinks() {
  const cap = $('social-caption').value;
  $('social-wa-link').href = `https://wa.me/?text=${encodeURIComponent(cap)}`;
  $('social-x-link').href = `https://x.com/intent/tweet?text=${encodeURIComponent(cap.slice(0, 275))}`;
}

function renderSocials() {
  updateSocialLinks();
  const list = $('social-list');
  if (state.posts.length === 0) {
    list.innerHTML = `<div class="list-row"><span class="muted">No drafted or scheduled posts yet.</span></div>`;
    return;
  }
  list.innerHTML = state.posts
    .map(
      (p) => `
    <div class="list-row">
      <div style="flex:1;min-width:200px;">
        <span class="pill ${p.status === 'published' ? 'ok' : ''}">${esc(p.status.toUpperCase())}</span>
        ${p.scheduledFor ? `<span class="muted small"> · ${new Date(p.scheduledFor).toLocaleString()}</span>` : ''}
        <div style="margin-top:4px;">${esc(p.caption)}</div>
      </div>
      <button type="button" class="btn danger-ghost small social-del" data-id="${esc(p.id)}">Delete</button>
    </div>`
    )
    .join('');

  list.querySelectorAll('.social-del').forEach((btn) => {
    btn.addEventListener('click', async () => {
      await apiJson(`/api/social/posts/${encodeURIComponent(btn.dataset.id)}${qs()}`, {
        method: 'DELETE',
      });
      await syncAll();
    });
  });
}

function renderSettingsAndActivity() {
  $('brand-from-name').value = state.settings.fromName || '';
  $('brand-from-email').value = state.settings.fromEmail || '';
  $('brand-reply-to').value = state.settings.replyTo || '';

  const badges = $('channel-badges');
  if (state.status) {
    const list = [
      ['24/7 CRM DB', state.status.kvReady],
      ['Email Relay', state.status.emailReady],
      ['Facebook', state.status.channels?.facebook],
      ['Instagram', state.status.channels?.instagram],
      ['WhatsApp API', state.status.channels?.whatsapp],
    ];
    badges.innerHTML = list
      .map(([name, ok]) => `<span class="pill ${ok ? 'ok' : ''}">${name}: ${ok ? 'Connected' : 'Not linked'}</span>`)
      .join('');
  }

  const act = $('activity-list');
  if (state.activity.length === 0) {
    act.innerHTML = `<div class="list-row"><span class="muted">No activity recorded yet.</span></div>`;
  } else {
    act.innerHTML = state.activity
      .slice(0, 25)
      .map(
        (a) => `
      <div class="list-row">
        <div>
          <div>${esc(a.summary)}</div>
          <div class="muted small">${new Date(a.timestamp).toLocaleString()}</div>
        </div>
      </div>`
      )
      .join('');
  }
}

async function syncAll() {
  try {
    const [status, crm, autos, promos, posts, settings, activity] = await Promise.all([
      apiJson('/api/growth/status'),
      apiJson(`/api/crm/contacts${qs()}`),
      apiJson(`/api/crm/automations${qs()}`),
      apiJson(`/api/crm/promotions${qs()}`),
      apiJson(`/api/social/posts${qs()}`),
      apiJson(`/api/crm/settings${qs()}`),
      apiJson(`/api/crm/activity${qs()}`),
    ]);
    state.status = status;
    state.contacts = crm.contacts || [];
    state.automations = autos.automations || [];
    state.promotions = promos.promotions || [];
    state.posts = posts.posts || [];
    state.settings = settings.settings || state.settings;
    state.activity = activity.activity || [];
    renderAll();
  } catch (err) {
    showNotice(err.message, 'err');
  }
}

function enterHq(session) {
  state.session = session;
  localStorage.setItem(SESSION_KEY, JSON.stringify(session));
  $('auth-gate').classList.add('hidden');
  $('hq-shell').classList.remove('hidden');
  if (!$('email-recipients').value.trim()) {
    $('email-recipients').value = session.email;
  }
  void syncAll();
}

// Event Listeners
$('login-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const errEl = $('login-error');
  errEl.classList.add('hidden');
  const email = $('login-email').value.trim().toLowerCase();
  const password = $('login-password').value;

  if (email !== ALLOWED_DEV_EMAIL) {
    errEl.textContent = 'Only the FinFlow developer account can sign in to FinFlow HQ.';
    errEl.classList.remove('hidden');
    return;
  }

  $('login-btn').disabled = true;
  try {
    const res = await fetch(
      `https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=${FIREBASE_WEB_API_KEY}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password, returnSecureToken: true }),
      }
    );
    const data = await res.json();
    if (!res.ok || !data.idToken) {
      throw new Error('Invalid email or password.');
    }
    enterHq({
      email: data.email,
      idToken: data.idToken,
      expiresAt: Date.now() + Number(data.expiresIn || 3600) * 1000,
    });
  } catch (err) {
    errEl.textContent = err.message || 'Sign in failed.';
    errEl.classList.remove('hidden');
  } finally {
    $('login-btn').disabled = false;
  }
});

$('logout-btn').addEventListener('click', () => {
  localStorage.removeItem(SESSION_KEY);
  state.session = null;
  $('hq-shell').classList.add('hidden');
  $('auth-gate').classList.remove('hidden');
  $('login-password').value = '';
});

$('sync-btn').addEventListener('click', () => void syncAll());

document.querySelectorAll('.tab').forEach((btn) => {
  btn.addEventListener('click', () => switchTab(btn.dataset.tab));
});

$('crm-search').addEventListener('input', () => renderCrm());

$('crm-email-opted-btn').addEventListener('click', () => {
  const opted = state.contacts.filter((c) => c.subscribed).map((c) => c.email);
  if (opted.length === 0) {
    showNotice('No opted-in contacts yet.', 'info');
    return;
  }
  $('email-recipients').value = opted.join(', ');
  switchTab('emails');
});

$('crm-add-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  try {
    await apiJson('/api/crm/contacts', {
      method: 'POST',
      body: JSON.stringify({
        senderEmail: state.session.email,
        name: $('crm-name').value.trim(),
        email: $('crm-email').value.trim(),
        whatsapp: $('crm-whatsapp').value.trim(),
        stage: $('crm-stage').value,
        notes: $('crm-notes').value.trim(),
        subscribed: true,
      }),
    });
    $('crm-name').value = '';
    $('crm-email').value = '';
    $('crm-whatsapp').value = '';
    $('crm-notes').value = '';
    showNotice('Contact saved to 24/7 CRM.', 'ok');
    await syncAll();
  } catch (err) {
    showNotice(err.message, 'err');
  }
});

['email-template', 'email-custom-subject', 'email-custom-headline', 'email-custom-body'].forEach((id) => {
  $(id).addEventListener('input', renderEmailPreview);
  $(id).addEventListener('change', renderEmailPreview);
});

$('email-copy-btn').addEventListener('click', async () => {
  const { html } = getCurrentEmailPayload();
  await navigator.clipboard.writeText(html).catch(() => {});
  showNotice('Email HTML copied to clipboard.', 'ok');
});

$('email-send-btn').addEventListener('click', async () => {
  const recipients = $('email-recipients')
    .value.split(/[\s,;]+/)
    .map((s) => s.trim().toLowerCase())
    .filter((s) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s));
  if (recipients.length === 0) {
    showNotice('Enter at least one valid email address.', 'err');
    return;
  }
  const { subject, html, text } = getCurrentEmailPayload();
  try {
    const res = await apiJson('/api/email/marketing', {
      method: 'POST',
      body: JSON.stringify({
        senderEmail: state.session.email,
        recipients,
        subject,
        html,
        text,
      }),
    });
    showNotice(res.message || 'Email sent.', res.mode === 'setup_required' ? 'info' : 'ok');
    await syncAll();
  } catch (err) {
    showNotice(err.message, 'err');
  }
});

$('promo-add-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  try {
    await apiJson('/api/crm/promotions', {
      method: 'POST',
      body: JSON.stringify({
        senderEmail: state.session.email,
        code: $('promo-code').value.trim().toUpperCase(),
        title: $('promo-title').value.trim(),
        offerSummary: $('promo-summary').value.trim(),
        validUntil: $('promo-valid').value.trim() || 'Limited time',
        active: true,
      }),
    });
    $('promo-code').value = '';
    $('promo-title').value = '';
    $('promo-summary').value = '';
    $('promo-valid').value = '';
    showNotice('Promotion saved.', 'ok');
    await syncAll();
  } catch (err) {
    showNotice(err.message, 'err');
  }
});

$('social-caption').addEventListener('input', updateSocialLinks);

$('social-save-btn').addEventListener('click', async () => {
  try {
    const sched = $('social-schedule').value;
    await apiJson('/api/social/posts', {
      method: 'POST',
      body: JSON.stringify({
        senderEmail: state.session.email,
        platforms: ['facebook', 'instagram', 'whatsapp', 'x'],
        caption: $('social-caption').value.trim(),
        imageUrl: $('social-image').value.trim(),
        scheduledFor: sched ? new Date(sched).toISOString() : null,
      }),
    });
    $('social-schedule').value = '';
    showNotice(sched ? 'Post scheduled in 24/7 queue.' : 'Post saved as draft.', 'ok');
    await syncAll();
  } catch (err) {
    showNotice(err.message, 'err');
  }
});

$('social-fb-btn').addEventListener('click', async () => {
  try {
    const res = await apiJson('/api/social/publish', {
      method: 'POST',
      body: JSON.stringify({
        senderEmail: state.session.email,
        platform: 'facebook',
        caption: $('social-caption').value.trim(),
      }),
    });
    showNotice(res.message || `Published to Facebook (${res.postId}).`, res.mode === 'setup_required' ? 'info' : 'ok');
  } catch (err) {
    showNotice(err.message, 'err');
  }
});

$('social-ig-btn').addEventListener('click', async () => {
  try {
    const res = await apiJson('/api/social/publish', {
      method: 'POST',
      body: JSON.stringify({
        senderEmail: state.session.email,
        platform: 'instagram',
        caption: $('social-caption').value.trim(),
        imageUrl: $('social-image').value.trim(),
      }),
    });
    showNotice(res.message || `Published to Instagram (${res.postId}).`, res.mode === 'setup_required' ? 'info' : 'ok');
  } catch (err) {
    showNotice(err.message, 'err');
  }
});

$('social-copy-btn').addEventListener('click', async () => {
  await navigator.clipboard.writeText($('social-caption').value).catch(() => {});
  showNotice('Post text copied.', 'ok');
});

$('brand-settings-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  try {
    await apiJson('/api/crm/settings', {
      method: 'POST',
      body: JSON.stringify({
        senderEmail: state.session.email,
        fromName: $('brand-from-name').value.trim(),
        fromEmail: $('brand-from-email').value.trim(),
        replyTo: $('brand-reply-to').value.trim(),
      }),
    });
    showNotice('Brand sender saved.', 'ok');
    await syncAll();
  } catch (err) {
    showNotice(err.message, 'err');
  }
});

// Auto-restore valid session
try {
  const saved = JSON.parse(localStorage.getItem(SESSION_KEY) || 'null');
  if (saved && saved.email === ALLOWED_DEV_EMAIL && saved.expiresAt > Date.now() + 60_000) {
    enterHq(saved);
  }
} catch {
  // ignore
}
