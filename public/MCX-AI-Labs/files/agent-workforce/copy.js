for (const button of document.querySelectorAll('.wf-panel button')) {
  if (!navigator.clipboard) continue;
  button.hidden = false;
  button.setAttribute('aria-live', 'polite');
  button.onclick = async () => {
    const prompt = button.closest('article').querySelector('.wf-verbatim');
    try {
      await navigator.clipboard.writeText(prompt.textContent);
      button.textContent = 'Copied';
    } catch {
      window.getSelection().selectAllChildren(prompt);
      button.textContent = 'Selected · copy manually';
    }
    setTimeout(() => { button.textContent = 'Copy prompt'; }, 2500);
  };
}
