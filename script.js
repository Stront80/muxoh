'use strict';
// Без JavaScript навигация остаётся видимой, а FAQ работает нативно через details.
document.documentElement.classList.add('js');
const menuButton = document.querySelector('.menu-toggle');
const navigation = document.querySelector('#navigation');
menuButton.hidden = false;
function closeMenu() {
  navigation.classList.remove('open');
  menuButton.setAttribute('aria-expanded', 'false');
}
menuButton.addEventListener('click', () => {
  const isOpen = navigation.classList.toggle('open');
  menuButton.setAttribute('aria-expanded', String(isOpen));
});
navigation.addEventListener('click', event => {
  if (event.target.closest('a')) closeMenu();
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && navigation.classList.contains('open')) {
    closeMenu();
    menuButton.focus();
  }
});

const registrationForm = document.querySelector('#seminar-registration');
const formspreeUrl = registrationForm.dataset.formspreeUrl;

if (/^https:\/\/formspree\.io\/f\/[a-zA-Z0-9]+$/.test(formspreeUrl)) {
  const submitButton = registrationForm.querySelector('button[type="submit"]');
  const status = registrationForm.querySelector('[role="status"]');

  submitButton.disabled = false;
  status.textContent = '';

  registrationForm.addEventListener('submit', async event => {
    event.preventDefault();
    if (submitButton.disabled) return;

    const fields = new FormData(registrationForm);
    for (const name of ['name', 'contact']) {
      const field = registrationForm.elements.namedItem(name);
      const value = field.value.trim();
      if (!value) {
        field.value = '';
        field.reportValidity();
        return;
      }
      fields.set(name, value);
    }

    submitButton.disabled = true;
    status.textContent = 'Отправляем заявку…';

    try {
      const response = await fetch(formspreeUrl, {
        method: 'POST',
        headers: { Accept: 'application/json' },
        body: fields,
      });
      if (!response.ok) throw new Error('Registration request failed');

      registrationForm.reset();
      status.textContent = 'Заявка получена. Мы свяжемся с вами для подтверждения записи.';
    } catch {
      status.textContent = 'Не удалось отправить заявку. Попробуйте ещё раз или напишите в Telegram.';
    } finally {
      submitButton.disabled = false;
    }
  });
}
