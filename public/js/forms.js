document.addEventListener('DOMContentLoaded', () => {
  document.querySelectorAll('[data-event-form]').forEach((form) => {
    const dateInputs = form.querySelectorAll('[data-event-local-time]');

    dateInputs.forEach((input) => {
      if (!input.value && input.dataset.utcValue) {
        const utcDate = new Date(input.dataset.utcValue);
        if (!Number.isNaN(utcDate.getTime())) {
          const localDate = new Date(utcDate.getTime() - utcDate.getTimezoneOffset() * 60000);
          input.value = localDate.toISOString().slice(0, 16);
        }
      }

      const updateTimezoneOffset = () => {
        const hiddenInput = form.querySelector(`[name="${input.name}TimezoneOffset"]`);
        if (input.value && hiddenInput) {
          hiddenInput.value = String(new Date(input.value).getTimezoneOffset());
        }
      };

      input.addEventListener('change', updateTimezoneOffset);
      updateTimezoneOffset();
    });

    form.addEventListener('submit', () => {
      dateInputs.forEach((input) => input.dispatchEvent(new Event('change')));
    });
  });

  document.querySelectorAll('form[data-confirm]').forEach((form) => {
    form.addEventListener('submit', (event) => {
      if (!window.confirm(form.dataset.confirm)) {
        event.preventDefault();
      }
    });
  });

  document.querySelectorAll('[data-password-toggle]').forEach((button) => {
    const input = document.getElementById(button.dataset.target);
    if (!input) {
      return;
    }

    button.addEventListener('click', () => {
      const showingPassword = input.type === 'password';
      input.type = showingPassword ? 'text' : 'password';
      button.textContent = showingPassword ? 'Hide' : 'Show';
      button.setAttribute('aria-pressed', String(showingPassword));
    });
  });

  document.querySelectorAll('form[data-submitting-label]').forEach((form) => {
    form.addEventListener('submit', () => {
      if (!form.checkValidity()) {
        return;
      }

      const button = form.querySelector('button[type="submit"]');
      if (button && !button.disabled) {
        button.disabled = true;
        button.textContent = form.dataset.submittingLabel;
      }
    });
  });
});
