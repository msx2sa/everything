// Keep the credit outside the document, canvas and exported files.
window.addEventListener('keydown', event => {
  if (!event.altKey || !event.shiftKey || event.code !== 'KeyL' || event.repeat ||
      event.ctrlKey || event.metaKey || event.defaultPrevented) return;
  event.preventDefault();
  if (document.querySelector('dialog[open]')) return;
  const dialog = document.createElement('dialog');
  dialog.dir = 'rtl';
  dialog.lang = 'ar';
  dialog.setAttribute('aria-labelledby', 'arabic-localization-title');
  dialog.style.cssText = 'margin:auto;padding:2rem;border:0;border-radius:14px;box-shadow:0 8px 48px #0004;text-align:center;font:16px/1.8 system-ui';
  const heading = document.createElement('h2');
  heading.id = 'arabic-localization-title';
  heading.textContent = 'تعريب واجهة المستخدم';
  const author = document.createElement('p');
  author.textContent = 'م. موفق كردي';
  const link = document.createElement('a');
  link.href = 'https://mikurdi.com/';
  link.textContent = 'mikurdi.com';
  link.target = '_blank';
  link.rel = 'noopener noreferrer';
  const close = document.createElement('button');
  close.type = 'button';
  close.textContent = 'إغلاق';
  close.style.cssText = 'display:block;margin:1rem auto 0;padding:.35rem 1.5rem;cursor:pointer';
  close.onclick = () => dialog.close();
  dialog.append(heading, author, link, close);
  dialog.addEventListener('close', () => dialog.remove(), { once: true });
  document.body.append(dialog);
  dialog.showModal();
});
