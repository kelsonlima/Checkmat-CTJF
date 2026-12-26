/* ===== Só visual: botão de mostrar/ocultar a senha da tela inicial ===== */
(() => {
  const input = document.getElementById('authPass');
  const eye = document.createElement('button');
  eye.type = 'button';
  eye.className = 'eye';
  eye.setAttribute('aria-label', 'Mostrar senha');
  input.after(eye);
  eye.addEventListener('click', e => {
    e.preventDefault();
    const show = input.type === 'password';
    input.type = show ? 'text' : 'password';
    eye.classList.toggle('on', show);
    eye.setAttribute('aria-label', show ? 'Ocultar senha' : 'Mostrar senha');
  });
})();

(() => {
  const toggle = document.querySelector('#landing .menu-toggle');
  const nav = document.getElementById('landingNav');
  if (!toggle || !nav) return;

  const closeMenu = () => {
    nav.classList.remove('open');
    toggle.setAttribute('aria-expanded', 'false');
    toggle.setAttribute('aria-label', 'Abrir menu');
  };

  toggle.addEventListener('click', () => {
    const open = toggle.getAttribute('aria-expanded') !== 'true';
    nav.classList.toggle('open', open);
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Fechar menu' : 'Abrir menu');
  });

  nav.addEventListener('click', event => {
    if (event.target.closest('a')) closeMenu();
  });

  document.addEventListener('keydown', event => {
    if (event.key === 'Escape') closeMenu();
  });

  document.addEventListener('click', event => {
    if (!event.target.closest('#landing .topbar')) closeMenu();
  });

  addEventListener('resize', () => {
    if (innerWidth >= 1100) closeMenu();
  });
})();

// Se a fonte disponível for mais larga, o título encolhe para caber na coluna.
(() => {
  const title = document.querySelector('.hero-copy h1');
  const fit = () => {
    title.style.fontSize = '';
    if (title.clientWidth && title.scrollWidth > title.clientWidth) {
      title.style.fontSize = parseFloat(getComputedStyle(title).fontSize) * title.clientWidth / title.scrollWidth * 0.98 + 'px';
    }
  };
  addEventListener('resize', fit);
  addEventListener('load', fit);
  document.fonts?.ready.then(fit);
  fit();
})();
