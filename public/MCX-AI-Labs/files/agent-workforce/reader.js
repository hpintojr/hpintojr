(() => {
  const controls = document.querySelector('.wf-controls');
  const reader = document.querySelector('.wf-reader');
  const [toggle, reset] = controls.querySelectorAll('button');
  const speed = controls.querySelector('input');
  let frame, previous, position;
  controls.hidden = false;
  function pause() {
    cancelAnimationFrame(frame);
    frame = null;
    toggle.textContent = 'Start scrolling';
  }
  function advance(time) {
    position += Math.min(time - previous, 100) * (reader.scrollHeight - reader.clientHeight) * speed.value / 720000;
    previous = time;
    reader.scrollTop = position;
    if (reader.scrollTop + reader.clientHeight >= reader.scrollHeight - 1) pause();
    else frame = requestAnimationFrame(advance);
  }
  toggle.onclick = () => {
    if (frame) return pause();
    position = reader.scrollTop;
    previous = performance.now();
    toggle.textContent = 'Pause';
    frame = requestAnimationFrame(advance);
  };
  reset.onclick = () => { pause(); reader.scrollTop = 0; };
  for (const event of ['wheel', 'touchstart', 'keydown']) reader.addEventListener(event, pause);
  document.addEventListener('visibilitychange', pause);
})();
