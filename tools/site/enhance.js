// Every page and destination is already present without JavaScript.
function enhance() {
  for (const filters of document.querySelectorAll('.filters')) {
    const choices = filters.querySelectorAll('button');
    const rows = filters.nextElementSibling.querySelectorAll('li');
    for (const choice of choices)
      choice.addEventListener('click', () => {
        for (const b of choices) b.setAttribute('aria-pressed', String(choice === b));
        for (const row of rows)
          row.hidden = !!choice.dataset.value && choice.dataset.value !== row.dataset.category;
      });
    filters.hidden = false;
  }
  const copy = document.querySelector('button.copy');
  if (copy && navigator.clipboard?.writeText) {
    copy.hidden = false;
    copy.addEventListener('click', async () => {
      const message = copy.parentElement.nextElementSibling;
      try {
        await navigator.clipboard.writeText(copy.previousElementSibling.textContent);
        message.textContent = copy.dataset.done;
      } catch {
        message.textContent = copy.dataset.error;
      }
    });
  }
}
enhance();
document.addEventListener('folio:content', enhance);
