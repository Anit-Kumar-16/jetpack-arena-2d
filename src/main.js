import './style.css';
import { MidnightAudioEngine } from './audio.js';
import { TunnelSceneController } from './scene/tunnelScene.js';

const GREETINGS = {
  funny:
    'It is not just the start of a new year, Legends—it is also the boss level. Wishing you a strong CGPA, good health, dreams that actually ship, and enough energy to survive Semester 2 pain as DSA walks into the chat.',
  heartfelt:
    'Here is to another year of shared chaos, late-night laughter, and quiet resilience, Legends. Wishing each of you a strong CGPA, steady good health, bold dreams that take shape, and calm strength for everything Semester 2 and DSA bring next.',
  whatsapp:
    '2026 & Sem 1 survived. 2027 & DSA loading... Happy New Year, Legends!',
};

function getScrollProgress() {
  const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
  return Math.max(0, Math.min(1, window.scrollY / maxScroll));
}

async function copyTextSafe(text) {
  if (navigator.clipboard && window.isSecureContext) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fallback below
    }
  }
  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}

function init() {
  const canvas = document.getElementById('scene-canvas');
  const progressFill = document.getElementById('progress-fill');
  const chapterReadout = document.getElementById('chapter-readout');
  const scrollCue = document.getElementById('scroll-cue');

  const soundToggle = document.getElementById('sound-toggle');
  const soundLabel = document.getElementById('sound-label');

  const bands = Array.from(document.querySelectorAll('.scroll-band'));
  const railDots = Array.from(document.querySelectorAll('.rail-dot'));

  const stylePills = Array.from(document.querySelectorAll('.style-pill'));
  const finaleMessage = document.getElementById('finale-message');
  const copyGreetingBtn = document.getElementById('copy-greeting-btn');
  const backToTopBtn = document.getElementById('back-to-top-btn');
  const copyFeedback = document.getElementById('copy-feedback');

  const audio = new MidnightAudioEngine();
  const tunnel = new TunnelSceneController(canvas);

  let activeStyle = 'funny';
  let feedbackTimer = null;

  function renderGreetingStyle(styleKey) {
    if (!GREETINGS[styleKey]) return;
    activeStyle = styleKey;
    finaleMessage.textContent = GREETINGS[styleKey];
    stylePills.forEach((pill) => {
      const selected = pill.dataset.style === styleKey;
      pill.classList.toggle('is-selected', selected);
      pill.setAttribute('aria-pressed', selected ? 'true' : 'false');
    });
  }

  renderGreetingStyle(activeStyle);

  stylePills.forEach((pill) => {
    pill.addEventListener('click', () => {
      renderGreetingStyle(pill.dataset.style);
    });
  });

  copyGreetingBtn.addEventListener('click', async () => {
    const payload = `${GREETINGS[activeStyle]}\n\n${window.location.href}`;
    const ok = await copyTextSafe(payload);
    copyFeedback.textContent = ok ? 'Copied greeting + link!' : 'Copy unavailable in this browser';
    if (feedbackTimer) window.clearTimeout(feedbackTimer);
    feedbackTimer = window.setTimeout(() => {
      copyFeedback.textContent = '';
    }, 2600);
  });

  backToTopBtn.addEventListener('click', () => {
    window.scrollTo({ top: 0, behavior: tunnel.reducedMotion ? 'auto' : 'smooth' });
  });

  railDots.forEach((dot) => {
    dot.addEventListener('click', () => {
      const idx = Number(dot.dataset.band || 0);
      const targetY = idx * window.innerHeight;
      window.scrollTo({ top: targetY, behavior: tunnel.reducedMotion ? 'auto' : 'smooth' });
    });
  });

  function updateSoundUI(enabled) {
    soundToggle.setAttribute('aria-pressed', enabled ? 'true' : 'false');
    soundLabel.textContent = enabled ? 'Sound On' : 'Sound Off';
  }

  audio.onStateChange = updateSoundUI;

  let currentBand = 0;

  soundToggle.addEventListener('click', async () => {
    const enabled = await audio.toggle();
    updateSoundUI(enabled);
    if (enabled) {
      audio.triggerBand(currentBand);
    }
  });

  document.addEventListener('visibilitychange', () => {
    audio.handleVisibilityChange();
  });

  window.addEventListener(
    'pointermove',
    (e) => {
      const nx = (e.clientX / Math.max(1, window.innerWidth)) * 2 - 1;
      const ny = -((e.clientY / Math.max(1, window.innerHeight)) * 2 - 1);
      tunnel.setPointerNormalized(nx, ny);
    },
    { passive: true }
  );

  window.addEventListener('blur', () => {
    tunnel.setPointerNormalized(0, 0);
  });

  const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  motionQuery.addEventListener('change', (e) => {
    tunnel.setReducedMotion(e.matches);
  });

  window.addEventListener('resize', () => {
    tunnel.resize(window.innerWidth, window.innerHeight);
  });

  function applyBandState(bandIdx) {
    bands.forEach((el, idx) => {
      el.classList.toggle('is-active', idx === bandIdx);
    });
    railDots.forEach((dot, idx) => {
      dot.classList.toggle('is-active', idx === bandIdx);
    });
    chapterReadout.textContent = `0${bandIdx + 1} / 09`;
  }

  applyBandState(0);

  let rawProgress = getScrollProgress();
  let smoothProgress = rawProgress;

  window.addEventListener(
    'scroll',
    () => {
      rawProgress = getScrollProgress();
    },
    { passive: true }
  );

  let lastTime = performance.now();
  let elapsed = 0;

  function animate(now) {
    window.requestAnimationFrame(animate);
    if (document.hidden) {
      lastTime = now;
      return;
    }

    const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
    lastTime = now;
    elapsed += dt;

    rawProgress = getScrollProgress();
    const lerpRate = tunnel.reducedMotion ? 0.35 : 0.1;
    const frameLerp = 1 - Math.pow(1 - lerpRate, dt * 60);
    smoothProgress += (rawProgress - smoothProgress) * frameLerp;

    if (Math.abs(rawProgress - smoothProgress) < 0.0002) {
      smoothProgress = rawProgress;
    }

    progressFill.style.transform = `scaleX(${smoothProgress.toFixed(4)})`;
    if (scrollCue) {
      scrollCue.classList.toggle('is-hidden', smoothProgress > 0.03);
    }

    const nextBand = Math.min(8, Math.max(0, Math.floor(smoothProgress * 9)));
    if (nextBand !== currentBand) {
      currentBand = nextBand;
      applyBandState(currentBand);
      audio.triggerBand(currentBand);
    }

    tunnel.render(smoothProgress, elapsed);
  }

  window.requestAnimationFrame(animate);
}

init();
