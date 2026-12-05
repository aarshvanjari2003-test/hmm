(() => {
  const scenes = [...document.querySelectorAll('.scene')];
  const progress = document.querySelector('#progress');
  const pageCount = document.querySelector('#page-count');
  const back = document.querySelector('#back');
  const next = document.querySelector('#next');
  const pauseButton = document.querySelector('#pause');
  const replay = document.querySelector('#replay');
  const envelope = document.querySelector('#envelope');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let current = 0, timers = [], typeTimer = 0, autoTimer = 0, busy = false, paused = false;
  const wait = ms => new Promise(resolve => setTimeout(resolve, reducedMotion ? 1 : ms));
  function later(fn, ms) { const id = setTimeout(fn, reducedMotion ? 1 : ms); timers.push(id); return id; }
  function clearTimeline() { timers.forEach(clearTimeout); timers = []; clearInterval(typeTimer); clearTimeout(autoTimer); }
  function setCopy(scene) {
    const target = scene.querySelector('.type'); if (!target) return;
    const text = target.dataset.text || ''; target.textContent = '';
    let i = 0;
    const type = () => {
      if (!scene.classList.contains('active')) return;
      target.textContent += text[i++];
      if (i < text.length) typeTimer = setTimeout(type, reducedMotion ? 0 : 27);
    };
    later(type, scene.dataset.scene === '8' ? 1100 : 450);
  }
  function resetScene(scene) {
    scene.querySelectorAll('.chat,.reply,.confession-lines p').forEach(el => el.classList.remove('shown'));
    scene.classList.remove('laughing');
    scene.querySelectorAll('.type').forEach(el => { el.textContent = ''; });
  }
  function animateScene(scene) {
    scene.querySelectorAll('.chat,.reply').forEach(el => later(() => {
      el.classList.add('shown');
      if (scene.dataset.scene === '3') scene.querySelector('.thought-pose')?.classList.add('reacting');
    }, Number(el.dataset.delay || 700)));
    if (scene.dataset.scene === '4') later(() => scene.classList.add('laughing'), 3500);
    if (scene.dataset.scene === '8') scene.querySelectorAll('.confession-lines p').forEach((el, i) => later(() => el.classList.add('shown'), 1600 + i * 2600));
    setCopy(scene);
  }
  function updateUI() {
    pageCount.textContent = `${String(current + 1).padStart(2, '0')} / ${scenes.length}`;
    progress.style.width = `${((current + 1) / scenes.length) * 100}%`;
    back.disabled = current === 0 || busy;
    next.disabled = busy;
    next.innerHTML = current === scenes.length - 1 ? 'The beginning <span>↻</span>' : 'Next <span>→</span>';
    next.setAttribute('aria-label', current === scenes.length - 1 ? 'Return to beginning' : 'Next scene');
  }
  function scheduleAuto(scene) {
    if (paused || current === scenes.length - 1 || scene.dataset.scene === '0') return;
    clearTimeout(autoTimer); autoTimer = setTimeout(() => transition(current + 1, true), reducedMotion ? 1 : Number(scene.dataset.duration || 7000));
  }
  async function transition(index, automatic = false) {
    if (busy) return;
    clearTimeline();
    const target = Math.max(0, Math.min(scenes.length - 1, index));
    if (target === current) return;
    busy = true; updateUI();
    const old = scenes[current];
    old.classList.add('leaving');
    await wait(360);
    old.classList.remove('active', 'leaving');
    current = target;
    const nextScene = scenes[current]; resetScene(nextScene);
    nextScene.classList.add('active');
    scenes.forEach((scene, i) => scene.setAttribute('aria-hidden', String(i !== current)));
    updateUI();
    await wait(500);
    busy = false; updateUI();
    animateScene(nextScene); scheduleAuto(nextScene);
  }
  function start() { const scene = scenes[current]; animateScene(scene); scheduleAuto(scene); }
  next.addEventListener('click', () => transition(current === scenes.length - 1 ? 0 : current + 1));
  back.addEventListener('click', () => transition(current - 1));
  pauseButton.addEventListener('click', () => {
    paused = !paused;
    pauseButton.setAttribute('aria-pressed', String(paused));
    pauseButton.innerHTML = paused ? '▶ <span>Play</span>' : 'Ⅱ <span>Pause</span>'
    if (paused) clearTimeout(autoTimer);
    else scheduleAuto(scenes[current]);
  });
  replay.addEventListener('click', async () => {
    if (busy) return;
    clearTimeline(); paused = false;
    pauseButton.setAttribute('aria-pressed', 'false'); pauseButton.innerHTML = 'Ⅱ <span>Pause</span>';
    envelope.classList.remove('open');
    const openButton = document.querySelector('#open-letter'); openButton.disabled = false; openButton.innerHTML = 'Open when ready <span>↗</span>';
    document.querySelector('#reaction').textContent = '';
    document.querySelectorAll('.review-buttons button').forEach(button => button.classList.remove('selected'));
    await transition(0);
    start();
  });
  document.querySelector('#open-letter').addEventListener('click', async event => {
    if (busy) return;
    clearTimeline(); event.currentTarget.disabled = true; event.currentTarget.textContent = 'Well, here we go…'; envelope.classList.add('open');
    busy = true; updateUI(); await wait(850); busy = false; await transition(1); start();
  });
  const reactions = {
    Hmm: 'The detective opens a fresh notebook. Case reopened.',
    Ohh: 'He nods like this was the shocking plot twist.',
    Ok: 'He stamps the report: “approval-ish.”',
    Bs: 'He faints dramatically. The presentation was too powerful.'
  };
  document.querySelectorAll('.review-buttons button').forEach(button => button.addEventListener('click', () => {
    document.querySelectorAll('.review-buttons button').forEach(item => item.classList.toggle('selected', item === button));
    document.querySelector('#reaction').textContent = reactions[button.dataset.reply];
    paused = true; clearTimeout(autoTimer); pauseButton.setAttribute('aria-pressed', 'true'); pauseButton.innerHTML = '▶ <span>Play</span>';
  }));
  document.querySelector('#sound-toggle').addEventListener('click', event => {
    const button = event.currentTarget, on = button.getAttribute('aria-pressed') !== 'true';
    button.setAttribute('aria-pressed', String(on)); button.title = on ? 'Sound is on' : 'Sound is off'; button.querySelector('span').textContent = on ? 'sound on' : 'sound off';
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'ArrowRight' && !busy && current < scenes.length - 1) transition(current + 1);
    if (event.key === 'ArrowLeft' && !busy && current > 0) transition(current - 1);
  });
  scenes.forEach((scene, index) => scene.setAttribute('aria-hidden', String(index !== 0)));
  updateUI(); start();
})();




