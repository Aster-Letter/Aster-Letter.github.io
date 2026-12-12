(() => {
  const slides = [...document.querySelectorAll('.slide')];
  const params = new URLSearchParams(location.search);
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const previewMode = params.get('mode') === 'preview';
  const recordingMode = params.get('record') === '1' || window.__recording;
  const autoAdvance = previewMode || params.get('autoplay') === '1';
  let index = Math.max(0, Math.min(slides.length - 1, (parseInt(params.get('slide'), 10) || 1) - 1));
  let time = 0;
  let playing = !reducedMotion && (recordingMode || autoAdvance);
  let userPaused = false;
  let resumeAfterVisibility = false;
  let lastTick = null;

  document.body.classList.toggle('preview-mode', previewMode);
  if (recordingMode) document.body.classList.add('recording');

  const clamp = (value, min = 0, max = 1) => Math.max(min, Math.min(max, value));
  const expoOut = progress => progress >= 1 ? 1 : 1 - Math.pow(2, -10 * progress);
  const current = () => slides[index];
  const rawDuration = () => Number(current().dataset.duration || 10);
  const duration = () => previewMode ? clamp(rawDuration() * .23, 5, 7) : rawDuration();
  const cueScale = () => {
    if (previewMode) return (duration() / rawDuration()) * .84;
    return Number(params.get('cueScale') || .76);
  };
  const cue = seconds => seconds * cueScale();
  const revealProgress = (value, at, span = .45) => {
    // A paused manual slide should be readable before the first Play.
    if (reducedMotion || (!playing && !previewMode && time === 0 && !recordingMode)) return 1;
    const adjustedSpan = previewMode ? span * .55 : span;
    return expoOut(clamp((value - at) / adjustedSpan));
  };

  function fit() {
    const scale = Math.min(innerWidth / 1920, innerHeight / 1080);
    const stage = document.getElementById('stage');
    stage.style.transform = `translate(-50%, -50%) scale(${scale})`;
  }

  function setReveal(element, progress) {
    const direction = element.dataset.dir || 'up';
    const dx = direction === 'left' ? 32 * (1 - progress) : direction === 'right' ? -32 * (1 - progress) : 0;
    const dy = direction === 'up' ? 26 * (1 - progress) : 0;
    element.style.opacity = progress.toFixed(4);
    element.style.transform = `translate(${dx}px, ${dy}px)`;
  }

  function ensureSlideMedia(slideIndex) {
    slides[slideIndex]?.querySelectorAll('video[data-src]').forEach((video) => {
      video.src = video.dataset.src || '';
      video.removeAttribute('data-src');
      video.load();
    });
  }

  function syncVideoPlayback() {
    slides.forEach((slide, slideIndex) => {
      slide.querySelectorAll('video').forEach((video) => {
        if (slideIndex === index && playing && !reducedMotion) {
          video.play().catch(() => {});
        } else {
          video.pause();
        }
      });
    });
  }

  function render(value) {
    const slide = current();
    slides.forEach((item, slideIndex) => item.classList.toggle('active', slideIndex === index));
    slide.querySelectorAll('.reveal').forEach(element => {
      setReveal(element, revealProgress(value, cue(Number(element.dataset.at || 0)), Number(element.dataset.span || .45)));
    });

    const ribbon = slide.querySelector('.rgba-ribbon');
    if (ribbon) ribbon.style.transform = `scaleX(${reducedMotion ? 1 : clamp(value / (previewMode ? .65 : 2)).toFixed(4)})`;

    if (index === 0) {
      slide.querySelectorAll('.source-channels span').forEach((element, itemIndex) => {
        const progress = revealProgress(value, cue(2.2 + itemIndex * .36), .38);
        element.style.opacity = progress;
        element.style.transform = `translateX(${45 * (1 - progress)}px)`;
      });
      setReveal(slide.querySelector('.funnel'), revealProgress(value, cue(5), .45));
      setReveal(slide.querySelector('.rgba-blocks'), revealProgress(value, cue(6), .45));
    }

    if (index === 2) {
      const gradient = slide.querySelector('.gradient-return');
      if (gradient) gradient.style.background = `linear-gradient(90deg, rgba(211,93,63,${.10 + .16 * Math.sin(value * 2) ** 2}), transparent)`;
    }

    if (index === 5) {
      const direct = slide.querySelector('.lantern-direct');
      if (direct) direct.style.opacity = revealProgress(value, cue(16), 1);
    }

    if (index === 7) {
      const tour = slide.querySelector('#ue-tour');
      const mainVideo = slide.querySelector('#ue-main');
      const detailVideo = slide.querySelector('#ue-detail');
      const wipe = slide.querySelector('.wipe-line');
      const label = slide.querySelector('.ue-label');
      const fixedStart = cue(15);
      const fixedMix = revealProgress(value, fixedStart, .55);
      const wipeStart = cue(20);
      const wipeSpan = previewMode ? .75 : 2.8;
      const progress = clamp((value - wipeStart) / wipeSpan);
      if (tour) tour.style.opacity = 1 - fixedMix;
      if (mainVideo) mainVideo.style.opacity = fixedMix;
      if (detailVideo) detailVideo.style.opacity = fixedMix * progress;
      if (label) label.textContent = value < fixedStart ? '四端点移动镜头' : 'RGBA8 / BC7 固定画面';
      if (wipe) {
        wipe.style.opacity = fixedMix > .95 && value >= wipeStart - .3 && value <= wipeStart + wipeSpan + .6 ? 1 : 0;
        wipe.style.left = `${18 + 64 * (0.5 - 0.5 * Math.cos(Math.PI * progress))}%`;
      }

      if (tour?.readyState > 0 && Math.abs(tour.currentTime - (value % 8.2)) > .6) tour.currentTime = value % 8.2;
      const fixedTime = Math.max(0, value - fixedStart) % 10;
      if (mainVideo?.readyState > 0 && Math.abs(mainVideo.currentTime - fixedTime) > .6) mainVideo.currentTime = fixedTime;
      if (detailVideo?.readyState > 0 && Math.abs(detailVideo.currentTime - fixedTime) > .6) detailVideo.currentTime = fixedTime;
    }

    document.getElementById('counter').textContent = `${index + 1} / ${slides.length}`;
    document.getElementById('play').textContent = playing ? '暂停' : '播放';
  }

  function updateLocation() {
    const nextParams = new URLSearchParams(location.search);
    nextParams.set('slide', String(index + 1));
    history.replaceState(null, '', `${location.pathname}?${nextParams.toString()}`);
  }

  function go(next) {
    index = (next + slides.length) % slides.length;
    time = 0;
    lastTick = null;
    ensureSlideMedia(index);
    updateLocation();
    syncVideoPlayback();
    render(0);
  }

  function togglePlayback() {
    playing = !playing;
    userPaused = !playing;
    resumeAfterVisibility = false;
    syncVideoPlayback();
    render(time);
  }

  function suspendForVisibility() {
    if (!playing) return;
    resumeAfterVisibility = true;
    playing = false;
    syncVideoPlayback();
    render(time);
  }

  function resumeFromVisibility() {
    if (!resumeAfterVisibility || userPaused || reducedMotion) return;
    resumeAfterVisibility = false;
    playing = true;
    lastTick = performance.now();
    syncVideoPlayback();
    render(time);
  }

  function tick(now) {
    if (lastTick === null) {
      lastTick = now;
      render(0);
      window.__ready = true;
      requestAnimationFrame(tick);
      return;
    }

    const delta = (now - lastTick) / 1000;
    lastTick = now;
    if (playing) {
      time += delta;
      if (time >= duration()) {
        time = recordingMode ? duration() - .001 : 0;
        if (!recordingMode && autoAdvance) go(index + 1);
      }
      render(time);
    }
    requestAnimationFrame(tick);
  }

  window.__seek = value => {
    time = clamp(Number(value) || 0, 0, duration() - .001);
    lastTick = performance.now();
    render(time);
  };
  window.__deck = { go, duration, rawDuration, current: () => index + 1, mode: () => previewMode ? 'preview' : 'manual' };

  document.getElementById('prev').addEventListener('click', () => go(index - 1));
  document.getElementById('next').addEventListener('click', () => go(index + 1));
  document.getElementById('play').addEventListener('click', togglePlayback);
  addEventListener('keydown', event => {
    if (event.key === 'ArrowRight') go(index + 1);
    if (event.key === 'ArrowLeft') go(index - 1);
    if (event.key === 'Home') go(0);
    if (event.key === 'End') go(slides.length - 1);
    if (event.key === ' ' && !(event.target instanceof HTMLButtonElement)) {
      event.preventDefault();
      togglePlayback();
    }
  });
  addEventListener('message', event => {
    if (event.origin !== location.origin || event.data?.type !== 'aster-deck-visibility') return;
    if (event.data.visible) resumeFromVisibility();
    else suspendForVisibility();
  });
  addEventListener('resize', fit);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) suspendForVisibility();
    else resumeFromVisibility();
  });

  ensureSlideMedia(index);
  if (reducedMotion) slides.forEach(slide => slide.querySelectorAll('video').forEach(video => video.pause()));
  document.getElementById('projection').media = 'all';
  document.getElementById('reading').disabled = true;
  fit();
  render(0);
  syncVideoPlayback();
  document.fonts.ready.then(() => requestAnimationFrame(tick));
})();
