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
