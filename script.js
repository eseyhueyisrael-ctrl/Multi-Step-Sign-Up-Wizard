/* script.js — updated: portfolio removed, real-photo background (fixed),
   full country list kept, center form. */

(function () {
  const STATE_KEY = 'sea_signup_state_v1';
  const STEP_KEY  = 'sea_signup_step_v1';

  const steps = Array.from(document.querySelectorAll('.step'));
  const indicators = [document.getElementById('ind-1'), document.getElementById('ind-2'), document.getElementById('ind-3')];
  const curLabel = document.getElementById('cur-step-label');

  let currentStep = Number(localStorage.getItem(STEP_KEY) || 1);

  const inputs = {
    email: document.getElementById('email'),
    password: document.getElementById('password'),
    confirm: document.getElementById('confirm'),
    fullname: document.getElementById('fullname'),
    country: document.getElementById('country'),
    phone: document.getElementById('phone')
  };

  const errors = {
    email: document.getElementById('email-error'),
    pw: document.getElementById('pw-error'),
    confirm: document.getElementById('confirm-error'),
    fullname: document.getElementById('fullname-error'),
    phone: document.getElementById('phone-error')
  };

  const pwBar = document.getElementById('pw-bar');
  const pwMsg = document.getElementById('pw-msg');
  const backBtn = document.getElementById('backBtn');
  const nextBtn = document.getElementById('nextBtn');
  const resetBtn = document.getElementById('resetBtn');
  const exportBtn = document.getElementById('exportBtn');

  // load saved state
  (function loadSaved() {
    const saved = JSON.parse(localStorage.getItem(STATE_KEY) || '{}');
    Object.keys(inputs).forEach(k => { if (saved[k]) inputs[k].value = saved[k]; });
  })();

  function saveState() {
    const obj = {};
    Object.keys(inputs).forEach(k => obj[k] = inputs[k].value);
    localStorage.setItem(STATE_KEY, JSON.stringify(obj));
  }

  function clearState() {
    localStorage.removeItem(STATE_KEY);
    localStorage.removeItem(STEP_KEY);
  }

  function isValidEmail(v) { return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v); }
  function pwStrength(pw) {
    let score = 0;
    if (pw.length >= 8) score++;
    if (/[a-z]/.test(pw) && /[A-Z]/.test(pw)) score++;
    if (/[0-9]/.test(pw)) score++;
    if (/[^A-Za-z0-9]/.test(pw)) score++;
    if (score <= 1) return 'weak';
    if (score === 2) return 'medium';
    return 'strong';
  }
  function normalizePhone(v) { return v.replace(/[^0-9]/g, ''); }
  function validPhone(v) { const n = normalizePhone(v); return n.length >= 7 && n.length <= 15; }

  function updatePasswordUI() {
    const val = inputs.password.value;
    const s = pwStrength(val);
    let pct = s === 'weak' ? 18 : s === 'medium' ? 60 : 100;
    pwBar.style.width = pct + '%';
    pwMsg.textContent = val ? `Strength: ${s}` : '';
    errors.pw.textContent = '';
  }

  function validateStep(step) {
    Object.values(errors).forEach(e => e.textContent = '');
    let ok = true;
    if (step === 1) {
      if (!isValidEmail(inputs.email.value.trim())) { errors.email.textContent = 'Please enter a valid email.'; ok = false; }
      const s = pwStrength(inputs.password.value || '');
      if (s === 'weak') { errors.pw.textContent = 'Password too weak — use 8+ chars, mix upper/lower, numbers, symbols.'; ok = false; }
      if (inputs.password.value !== inputs.confirm.value) { errors.confirm.textContent = 'Passwords do not match.'; ok = false; }
    }
    if (step === 2) {
      if (!inputs.fullname.value.trim()) { errors.fullname.textContent = 'Please enter your full name.'; ok = false; }
      if (!validPhone(inputs.phone.value)) { errors.phone.textContent = 'Please enter a valid phone number.'; ok = false; }
    }
    if (step === 3) {
      if (['medium', 'strong'].indexOf(pwStrength(inputs.password.value)) === -1) { alert('Password strength must be at least medium before finishing.'); ok = false; }
    }
    return ok;
  }

  function render() {
    steps.forEach(s => {
      const show = Number(s.dataset.step) === currentStep;
      s.style.display = show ? 'block' : 'none';
      s.setAttribute('aria-hidden', !show);
    });

    indicators.forEach((ind, i) => ind.classList.toggle('active', i + 1 === currentStep));
    curLabel.textContent = currentStep;
    localStorage.setItem(STEP_KEY, String(currentStep));

    // populate review
    document.getElementById('rev-email').textContent = inputs.email.value || '—';
    document.getElementById('rev-name').textContent = inputs.fullname.value || '—';
    document.getElementById('rev-phone').textContent = (inputs.country.value ? inputs.country.value + ' — ' : '') + (inputs.phone.value || '—');

    nextBtn.disabled = !validateStep(currentStep);
    updatePasswordUI();
    saveState();
  }

  // phone mask
  inputs.phone.addEventListener('input', (e) => {
    const raw = normalizePhone(e.target.value);
    let out = raw;
    if (raw.length > 3 && raw.length <= 6) out = raw.slice(0, 3) + '-' + raw.slice(3);
    else if (raw.length > 6) out = raw.slice(0, 3) + '-' + raw.slice(3, 6) + '-' + raw.slice(6, 10);
    e.target.value = out;
    saveState();
    render();
  });

  Object.values(inputs).forEach(inp => {
    inp.addEventListener('input', () => {
      saveState();
      window.clearTimeout(window.__render_timer);
      window.__render_timer = window.setTimeout(render, 80);
    });
    inp.addEventListener('keydown', (ev) => {
      if (ev.key === 'Enter') {
        ev.preventDefault();
        if (!nextBtn.disabled) nextBtn.click();
      }
    });
  });

  backBtn.addEventListener('click', () => {
    if (currentStep > 1) {
      currentStep--;
      render();
      focusFirst(currentStep);
    }
  });

  nextBtn.addEventListener('click', () => {
    if (!validateStep(currentStep)) { render(); return; }
    if (currentStep < 3) {
      currentStep++;
      render();
      focusFirst(currentStep);
      return;
    }
    if (['medium', 'strong'].indexOf(pwStrength(inputs.password.value)) === -1) {
      alert('Password strength must be at least medium to finish.');
      return;
    }
    nextBtn.disabled = true;
    nextBtn.textContent = 'Finishing…';
    setTimeout(() => {
      alert('All checks passed — demo complete. (No real submit). Data remains saved in localStorage until Reset.');
      nextBtn.textContent = 'Next';
      nextBtn.disabled = false;
    }, 700);
  });

  resetBtn.addEventListener('click', () => {
    if (!confirm('Clear saved state and reset the form?')) return;
    // small visual ripple center
    createRipple(window.innerWidth / 2, window.innerHeight / 2, 1200);
    clearState();
    Object.keys(inputs).forEach(k => inputs[k].value = '');
    currentStep = 1;
    render();
  });

  exportBtn.addEventListener('click', () => {
    const data = JSON.parse(localStorage.getItem(STATE_KEY) || '{}');
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a'); a.href = url; a.download = 'signup-data.json'; a.click();
    URL.revokeObjectURL(url);
  });

  document.querySelectorAll('.edit-btn').forEach(b => {
    b.addEventListener('click', (e) => {
      const s = Number(e.currentTarget.dataset.editStep);
      if (s) { currentStep = s; render(); focusFirst(s); }
    });
  });

  function focusFirst(step) {
    const s = steps.find(x => Number(x.dataset.step) === step);
    if (!s) return;
    const first = s.querySelector('input,select,textarea,button');
    if (first) first.focus({ preventScroll: true });
  }

  // ripple
  function createRipple(x, y, size = 200) {
    const r = document.createElement('div');
    r.className = 'ripple';
    r.style.left = x + 'px';
    r.style.top = y + 'px';
    r.style.width = r.style.height = size + 'px';
    r.style.opacity = '0.9';
    document.body.appendChild(r);
    r.animate([
      { transform: 'translate(-50%,-50%) scale(0.1)', opacity: 0.9 },
      { transform: 'translate(-50%,-50%) scale(1.6)', opacity: 0.02 }
    ], { duration: 900, easing: 'ease-out' });
    setTimeout(() => r.remove(), 920);
  }

  document.addEventListener('click', (e) => createRipple(e.clientX, e.clientY, 160) );

  // particles (subtle mist)
  (function setupParticles() {
    const canvas = document.getElementById('particles');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    let w = canvas.width = window.innerWidth;
    let h = canvas.height = window.innerHeight;
    const particles = [];
    const count = Math.round((w * h) / 90000);

    function Particle() {
      this.x = Math.random() * w;
      this.y = Math.random() * h;
      this.r = Math.random() * 2 + 0.6;
      this.vx = (Math.random() - 0.5) * 0.3;
      this.vy = -0.02 - Math.random() * 0.12;
      this.alpha = Math.random() * 0.6 + 0.05;
    }

    for (let i = 0; i < count; i++) particles.push(new Particle());

    function resize() { w = canvas.width = window.innerWidth; h = canvas.height = window.innerHeight; }

    function draw() {
      ctx.clearRect(0, 0, w, h);
      for (let p of particles) {
        p.x += p.vx; p.y += p.vy;
        if (p.y < -10) { p.x = Math.random() * w; p.y = h + 10; p.vx = (Math.random() - 0.5) * 0.3; p.vy = -0.02 - Math.random() * 0.12; }
        ctx.beginPath();
        ctx.fillStyle = `rgba(255,255,255,${p.alpha * 0.12})`;
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
      }
      requestAnimationFrame(draw);
    }

    window.addEventListener('resize', resize);
    resize();
    draw();
  })();

  // basic keyboard nav
  document.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft') backBtn.click();
    if (e.key === 'ArrowRight') if (!nextBtn.disabled) nextBtn.click();
  });

  render();
})();
