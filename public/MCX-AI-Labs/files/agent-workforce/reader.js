(() => {
  const controls = document.querySelector('.wf-controls');
  const scenes = [...document.querySelectorAll('.wf-scene')];
  const select = controls.querySelector('select');
  const speed = controls.querySelector('input');
  const play = controls.querySelector('[data-play]');
  const back = controls.querySelector('[data-prev]');
  const next = controls.querySelector('[data-next]');
  let index, reader, frame, last, position;
  function pause() {
    cancelAnimationFrame(frame);
    frame = null;
    play.textContent = 'Start scrolling';
  }
  function show(i) {
    pause();
    index = Math.max(0, Math.min(i, scenes.length - 1));
    scenes.forEach((scene, n) => { scene.hidden = n !== index; });
    select.selectedIndex = index;
    back.disabled = index === 0;
    next.disabled = index === scenes.length - 1;
    reader = scenes[index].querySelector('.wf-reader');
    reader.scrollTop = 0;
  }
  function advance(time) {
    position += Math.min(100, time - last) * speed.value / 140;
    reader.scrollTop = position;
    last = time;
    if (reader.scrollTop + reader.clientHeight >= reader.scrollHeight - 1) pause();
    else frame = requestAnimationFrame(advance);
  }
  play.onclick = () => {
    if (frame) return pause();
    if (reader.scrollTop + reader.clientHeight >= reader.scrollHeight - 1) reader.scrollTop = 0;
    position = reader.scrollTop;
    last = performance.now();
    play.textContent = 'Pause';
    reader.focus({preventScroll:true});
    reader.scrollIntoView({block:'nearest'});
    frame = requestAnimationFrame(advance);
  };
  back.onclick = () => show(index - 1);
  next.onclick = () => show(index + 1);
  select.onchange = () => show(select.selectedIndex);
  controls.querySelector('[data-reset]').onclick = () => show(0);
  document.addEventListener('keydown', event => {
    if (event.altKey || event.ctrlKey || event.metaKey || event.target.matches('select,input')) return;
    if (event.key === 'ArrowRight') show(index + 1);
    if (event.key === 'ArrowLeft') show(index - 1);
  });
  for (const event of ['wheel','touchstart']) document.addEventListener(event, pause);
  document.addEventListener('visibilitychange', pause);
  controls.hidden = false;
  show(0);
})();
