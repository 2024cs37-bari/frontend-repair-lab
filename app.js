(() => {
  'use strict';
  const beforeSwitch = document.querySelector('#before-switch');
  const afterSwitch = document.querySelector('#after-switch');
  const afterMenu = document.querySelector('#after-menu');
  const beforeMenu = document.querySelector('#before-menu');
  const nav = document.querySelector('#product-nav');
  const form = document.querySelector('#contact-form');
  const name = document.querySelector('#name');
  const email = document.querySelector('#email');
  const result = document.querySelector('#form-result');
  let mode = 'after';

  function closeMenu({ restoreFocus = false } = {}) {
    nav.hidden = true;
    afterMenu.setAttribute('aria-expanded', 'false');
    if (restoreFocus && mode === 'after') afterMenu.focus();
  }

  function toggleMenu() {
    const willOpen = nav.hidden;
    nav.hidden = !willOpen;
    afterMenu.setAttribute('aria-expanded', String(willOpen));
  }

  function clearErrors() {
    for (const field of [name, email]) {
      field.removeAttribute('aria-invalid');
      const error = document.querySelector(`#${field.id}-error`);
      error.hidden = true;
      error.textContent = '';
    }
    result.textContent = '';
    result.classList.remove('is-error');
  }

  function setMode(nextMode) {
    mode = nextMode;
    document.body.className = `mode-${mode}`;
    beforeSwitch.setAttribute('aria-pressed', String(mode === 'before'));
    afterSwitch.setAttribute('aria-pressed', String(mode === 'after'));
    beforeMenu.hidden = mode !== 'before';
    afterMenu.hidden = mode !== 'after';
    closeMenu();
    clearErrors();
    form.reset();
    document.querySelector('#mode-note').textContent = mode === 'after'
      ? 'After: responsive layout, keyboard menu, and local form validation are enabled.'
      : 'Before: intentional defects. On a phone the page overflows; the menu requires a pointer; form values pass unchecked.';
  }

  beforeSwitch.addEventListener('click', () => setMode('before'));
  afterSwitch.addEventListener('click', () => setMode('after'));
  afterMenu.addEventListener('click', toggleMenu);
  // Deliberately pointer-only in the before state; this is the keyboard defect.
  beforeMenu.addEventListener('click', toggleMenu);
  document.addEventListener('keydown', (event) => {
    if (mode === 'after' && event.key === 'Escape' && !nav.hidden) {
      event.preventDefault();
      closeMenu({ restoreFocus: true });
    }
  });
  document.addEventListener('click', (event) => {
    if (mode === 'after' && !event.target.closest('.menu-wrap')) closeMenu();
  });
  nav.addEventListener('click', (event) => {
    if (event.target.closest('a')) closeMenu();
  });
  document.querySelector('.menu-wrap').addEventListener('focusout', (event) => {
    if (mode === 'after' && !event.currentTarget.contains(event.relatedTarget)) closeMenu();
  });

  function setError(field, message) {
    field.setAttribute('aria-invalid', 'true');
    const error = document.querySelector(`#${field.id}-error`);
    error.textContent = message;
    error.hidden = false;
  }

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    clearErrors();
    if (mode === 'before') {
      result.textContent = 'Values accepted without checking them — this is the defect. Demo only; nothing was sent or saved.';
      return;
    }
    const invalidFields = [];
    if (!name.value.trim()) {
      setError(name, 'Enter your name.');
      invalidFields.push(name);
    }
    if (!email.value.trim()) {
      setError(email, 'Enter your email address.');
      invalidFields.push(email);
    } else if (email.validity.typeMismatch) {
      setError(email, 'Enter an email address such as alex@example.com.');
      invalidFields.push(email);
    }
    if (invalidFields.length) {
      result.classList.add('is-error');
      result.textContent = `Please correct ${invalidFields.length === 1 ? 'the highlighted field' : 'the two highlighted fields'}. Nothing was sent.`;
      invalidFields[0].focus();
      return;
    }
    result.textContent = 'These details pass the local checks. Demo only — nothing was sent or saved.';
  });
})();
