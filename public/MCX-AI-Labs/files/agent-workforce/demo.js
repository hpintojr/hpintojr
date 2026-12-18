const links = [...document.querySelectorAll('.demo-steps a')];
const frames = [...document.querySelectorAll('.demo-frame')];
function displayStep() {
  const current = links.find(link => link.hash === location.hash) || links[0];
  for (const link of links) {
    if (link === current) link.setAttribute('aria-current', 'step');
    else link.removeAttribute('aria-current');
  }
  for (const frame of frames) frame.hidden = '#' + frame.id !== current.hash;
}
function changeStep() {
  displayStep();
  const top = document.querySelector('.demo-steps').getBoundingClientRect().top;
  if (top < 0 || innerWidth < 760) document.querySelector('.demo-steps').scrollIntoView({block:'start'});
}
window.addEventListener('hashchange', changeStep);
displayStep();
