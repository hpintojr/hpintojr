const reader = document.querySelector('.reader');
const toolbar = reader.querySelector('.toolbar');
let size = 22;
function resize(delta) {
  size = Math.min(46, Math.max(16, size + delta));
  reader.style.setProperty('--read-size', size + 'px');
  toolbar.querySelector('#size').textContent = size + ' px';
  toolbar.querySelector('#smaller').disabled = size === 16;
  toolbar.querySelector('#larger').disabled = size === 46;
}
toolbar.querySelector('#smaller').onclick = () => resize(-2);
toolbar.querySelector('#larger').onclick = () => resize(2);
function toggle(button, className, initial, active) {
  toolbar.querySelector(button).onclick = event => {
    const on = document.body.classList.toggle(className);
    event.currentTarget.setAttribute('aria-pressed', String(on));
    event.currentTarget.textContent = on ? active : initial;
  };
}
toggle('#theme', 'light-reader', 'Light mode', 'Dark mode');
toggle('#cues', 'hide-cues', 'Hide cues', 'Show cues');
toolbar.hidden = false;
