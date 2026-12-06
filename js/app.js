/* ==========================================================================
   THE BEAUTIFUL ACCIDENT — interaction layer
   No frameworks, no trackers, no autoplay. Everything degrades gracefully.
   ========================================================================== */

import { MEMORIES, ESSENTIAL, CATEGORIES } from './data.js';
import { startRouter } from './router.js';

const $ = (selector, scope = document) => scope.querySelector(selector);
const $$ = (selector, scope = document) => [...scope.querySelectorAll(selector)];
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const canHover = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

/* ------------------------------------------------------------------ helpers */
const formatTime = (seconds) => {
  if (!Number.isFinite(seconds) || seconds < 0) return '0:00';
  const total = Math.floor(seconds);
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`;
};

const categoryLabel = (id) => CATEGORIES.find((category) => category.id === id)?.label || 'The archive';
const categoryAm = (id) => CATEGORIES.find((category) => category.id === id)?.am || '';

/* ------------------------------------------------------ word-split titles */
/* Each word of a .split heading gets its own staggered entrance span. */
const splitWords = (element) => {
  let index = 0;
  const walk = (node) => {
    [...node.childNodes].forEach((child) => {
      if (child.nodeType === Node.TEXT_NODE) {
        const fragment = document.createDocumentFragment();
        child.textContent.split(/(\s+)/).forEach((piece) => {
          if (!piece) return;
          if (/^\s+$/.test(piece)) {
            fragment.appendChild(document.createTextNode(piece));
            return;
          }
          const word = document.createElement('span');
          word.className = 'w';
          word.style.setProperty('--i', String(index));
          word.textContent = piece;
          index += 1;
          fragment.appendChild(word);
        });
        node.replaceChild(fragment, child);
      } else if (child.nodeType === Node.ELEMENT_NODE && child.tagName !== 'BR') {
        walk(child);
      }
    });
  };
  walk(element);
};
$$('.split').forEach(splitWords);

/* ------------------------------------------------------------------- router */
startRouter();

/* ------------------------------------------------------------- mobile menu */
const menuToggle = $('#menuToggle');
const menuClose = $('#menuClose');
const mobileMenu = $('#mobileMenu');

const setMenu = (open) => {
  if (!mobileMenu || !menuToggle) return;
  mobileMenu.hidden = !open;
  menuToggle.setAttribute('aria-expanded', String(open));
  document.body.classList.toggle('menu-open', open);
  if (open) menuClose?.focus();
  else menuToggle.focus({ preventScroll: true });
};

menuToggle?.addEventListener('click', () => setMenu(mobileMenu.hidden));
menuClose?.addEventListener('click', () => setMenu(false));
$$('a', mobileMenu || document.createElement('div')).forEach((link) => {
  link.addEventListener('click', () => setMenu(false));
});
window.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && mobileMenu && !mobileMenu.hidden) setMenu(false);
});
window.addEventListener('resize', () => {
  if (window.innerWidth > 1080 && mobileMenu && !mobileMenu.hidden) setMenu(false);
}, { passive: true });

/* ---------------------------------------------------------- scroll progress */
const progressBar = $('#progressBar');
const topbar = $('#topbar');
let scrollQueued = false;

const updateScrollUI = () => {
  const total = document.documentElement.scrollHeight - window.innerHeight;
  const progress = total > 0 ? Math.min(1, Math.max(0, window.scrollY / total)) : 0;
  if (progressBar) progressBar.style.width = `${progress * 100}%`;
  if (topbar) topbar.classList.toggle('is-scrolled', window.scrollY > 30);
  document.body.classList.toggle('scrolled', window.scrollY > 30);
  window.archiveScene?.setProgress?.(progress);
  scrollQueued = false;
};

window.addEventListener('scroll', () => {
  if (!scrollQueued) {
    scrollQueued = true;
    window.requestAnimationFrame(updateScrollUI);
  }
}, { passive: true });
window.addEventListener('resize', updateScrollUI, { passive: true });
updateScrollUI();

/* --------------------------------------------------------------- reveals */
const revealElements = $$('.reveal');
if (reducedMotion || !('IntersectionObserver' in window)) {
  revealElements.forEach((element) => element.classList.add('visible'));
} else {
  const revealObserver = new IntersectionObserver((entries, observer) => {
    for (const entry of entries) {
      if (entry.isIntersecting) {
        entry.target.classList.add('visible');
        observer.unobserve(entry.target);
      }
    }
  }, { threshold: 0.1, rootMargin: '0px 0px -6% 0px' });
  revealElements.forEach((element) => revealObserver.observe(element));
}

/* ---------------------------------------------------------------- theme */
const themeToggle = $('#themeToggle');
const themeLabel = $('#themeLabel');
const themeMeta = document.querySelector('meta[name="theme-color"]');

const applyTheme = (theme) => {
  document.documentElement.setAttribute('data-theme', theme);
  if (themeLabel) themeLabel.textContent = theme.toUpperCase();
  themeToggle?.setAttribute('aria-label', `Switch to ${theme === 'midnight' ? 'ivory' : 'midnight'} theme`);
  if (themeMeta) themeMeta.setAttribute('content', theme === 'midnight' ? '#080e18' : '#f1eadf');
  try { localStorage.setItem('tba-theme', theme); } catch (e) { /* ignore */ }
};

applyTheme(document.documentElement.getAttribute('data-theme') || 'midnight');
themeToggle?.addEventListener('click', () => {
  const next = document.documentElement.getAttribute('data-theme') === 'ivory' ? 'midnight' : 'ivory';
  applyTheme(next);
});

/* ------------------------------------------------------------- lightbox */
const lightbox = $('#lightbox');
const lbImage = $('#lbImage');
const lbCount = $('#lbCount');
const lbCat = $('#lbCat');
const lbTitle = $('#lbTitle');
const lbAm = $('#lbAm');
const lbAlt = $('#lbAlt');
const lbPrev = $('#lbPrev');
const lbNext = $('#lbNext');
const lbClose = $('#lbClose');

let viewerList = MEMORIES;
let viewerIndex = 0;

const renderViewer = () => {
  const memory = viewerList[viewerIndex];
  if (!memory) return;
  lbImage.src = encodeURI(memory.file);
  lbImage.alt = memory.alt;
  lbCount.textContent = `${String(viewerIndex + 1).padStart(2, '0')} / ${String(viewerList.length).padStart(2, '0')}`;
  lbCat.textContent = `${categoryLabel(memory.cat).toUpperCase()} · ${categoryAm(memory.cat)}`;
  lbTitle.textContent = memory.en;
  lbAm.textContent = memory.am;
  lbAlt.textContent = memory.alt;
  lbImage.animate(
    reducedMotion ? [] : [{ opacity: 0, transform: 'scale(.992)' }, { opacity: 1, transform: 'none' }],
    { duration: 220, easing: 'ease-out' }
  );
};

const openViewer = (list, index) => {
  if (!lightbox || !list.length) return;
  viewerList = list;
  viewerIndex = Math.max(0, Math.min(index, list.length - 1));
  renderViewer();
  if (typeof lightbox.showModal === 'function') lightbox.showModal();
  else lightbox.setAttribute('open', '');
  document.body.classList.add('lightbox-open');
};

const closeViewer = () => {
  if (!lightbox) return;
  if (typeof lightbox.close === 'function') lightbox.close();
  else lightbox.removeAttribute('open');
  document.body.classList.remove('lightbox-open');
};

const stepViewer = (direction) => {
  if (!viewerList.length) return;
  viewerIndex = (viewerIndex + direction + viewerList.length) % viewerList.length;
  renderViewer();
};

lbPrev?.addEventListener('click', () => stepViewer(-1));
lbNext?.addEventListener('click', () => stepViewer(1));
lbClose?.addEventListener('click', closeViewer);
lightbox?.addEventListener('close', () => document.body.classList.remove('lightbox-open'));
lightbox?.addEventListener('click', (event) => {
  if (event.target === lightbox) closeViewer();
});
lightbox?.addEventListener('keydown', (event) => {
  if (event.key === 'ArrowLeft') { event.preventDefault(); stepViewer(-1); }
  if (event.key === 'ArrowRight') { event.preventDefault(); stepViewer(1); }
});

let touchStartX = 0;
lbImage?.addEventListener('touchstart', (event) => {
  touchStartX = event.changedTouches[0].clientX;
}, { passive: true });
lbImage?.addEventListener('touchend', (event) => {
  const delta = event.changedTouches[0].clientX - touchStartX;
  if (Math.abs(delta) > 55) stepViewer(delta < 0 ? 1 : -1);
}, { passive: true });

const attachViewerButtons = () => {
  $$('[data-file]').forEach((button) => {
    if (button.dataset.viewerBound === 'true') return;
    button.dataset.viewerBound = 'true';
    button.addEventListener('click', () => {
      const file = button.dataset.file;
      const index = MEMORIES.findIndex((memory) => memory.file === file);
      openViewer(MEMORIES, index >= 0 ? index : 0);
    });
  });
};
attachViewerButtons();

/* ------------------------------------------------------------- essential strip */
const strip = $('#essentialStrip');
if (strip) {
  ESSENTIAL.forEach((memory, index) => {
    const figure = document.createElement('figure');
    figure.className = 'film-card';

    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'film-open';
    button.setAttribute('aria-label', `Inspect highlight ${index + 1}: ${memory.en}`);

    const image = document.createElement('img');
    image.src = encodeURI(memory.file);
    image.alt = memory.alt;
    image.loading = 'lazy';
    image.decoding = 'async';

    const shade = document.createElement('span');
    shade.className = 'film-shade';

    const indexLabel = document.createElement('span');
    indexLabel.className = 'film-index';
    indexLabel.textContent = `FRAME / ${String(index + 1).padStart(2, '0')}`;

    const copy = document.createElement('span');
    copy.className = 'film-copy';
    const title = document.createElement('b');
    title.textContent = memory.en;
    const am = document.createElement('small');
    am.lang = 'am';
    am.textContent = memory.am;
    copy.append(title, am);
    button.append(image, shade, indexLabel, copy);
    button.addEventListener('click', () => {
      const memoryIndex = MEMORIES.findIndex((item) => item.file === memory.file);
      openViewer(MEMORIES, memoryIndex);
    });
    figure.append(button);
    strip.append(figure);
  });

  /* drag-to-scroll for pointer devices */
  if (canHover) {
    let dragging = false;
    let startX = 0;
    let startScroll = 0;
    strip.addEventListener('pointerdown', (event) => {
      dragging = true;
      startX = event.clientX;
      startScroll = strip.scrollLeft;
      strip.classList.add('is-dragging');
      strip.setPointerCapture?.(event.pointerId);
    });
    strip.addEventListener('pointermove', (event) => {
      if (!dragging) return;
      strip.scrollLeft = startScroll - (event.clientX - startX);
    });
    const endDrag = () => { dragging = false; strip.classList.remove('is-dragging'); };
    strip.addEventListener('pointerup', endDrag);
    strip.addEventListener('pointercancel', endDrag);
    strip.addEventListener('pointerleave', endDrag);
  }
}

/* ------------------------------------------------------------- archive wall */
const archiveGrid = $('#archiveGrid');
const filterChips = $('#filterChips');
const vaultStatus = $('#vaultStatus');

const tileNodes = [];
if (archiveGrid) {
  MEMORIES.forEach((memory, index) => {
    const tile = document.createElement('button');
    tile.type = 'button';
    tile.className = 'archive-tile';
    if (index % 7 === 3) tile.classList.add('tall');
    else if (index % 11 === 5) tile.classList.add('wide');
    tile.dataset.cat = memory.cat;
    tile.setAttribute('aria-label', `Inspect memory ${index + 1}: ${memory.en}`);

    const image = document.createElement('img');
    image.src = encodeURI(memory.file);
    image.alt = memory.alt;
    image.loading = 'lazy';
    image.decoding = 'async';

    const indexLabel = document.createElement('span');
    indexLabel.className = 'tile-index';
    indexLabel.textContent = String(index + 1).padStart(2, '0');

    const caption = document.createElement('span');
    caption.className = 'tile-caption';
    caption.textContent = memory.en;

    tile.append(image, indexLabel, caption);
    tile.addEventListener('click', () => {
      const visible = MEMORIES.filter((item) => {
        const node = tileNodes.find((entry) => entry.memory === item)?.node;
        return node && !node.classList.contains('is-hidden');
      });
      openViewer(visible, visible.indexOf(memory));
    });
    archiveGrid.append(tile);
    tileNodes.push({ memory, node: tile });
  });
}

if (filterChips) {
  const counts = {};
  MEMORIES.forEach((memory) => { counts[memory.cat] = (counts[memory.cat] || 0) + 1; });

  CATEGORIES.forEach((category) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'filter-chip';
    button.dataset.filter = category.id;
    button.setAttribute('aria-pressed', String(category.id === 'all'));
    button.innerHTML = `${category.label.toUpperCase()} <span>${counts[category.id] || 0}</span>`;
    button.addEventListener('click', () => {
      $$('.filter-chip', filterChips).forEach((chip) => {
        chip.setAttribute('aria-pressed', String(chip === button));
      });
      let visibleCount = 0;
      tileNodes.forEach(({ memory, node }) => {
        const show = category.id === 'all' || memory.cat === category.id;
        node.classList.toggle('is-hidden', !show);
        if (show) visibleCount += 1;
      });
      if (vaultStatus) {
        vaultStatus.textContent = category.id === 'all'
          ? `SHOWING ALL ${MEMORIES.length} FRAMES`
          : `SHOWING ${visibleCount} FRAMES · ${category.label.toUpperCase()} · ${category.am}`;
      }
    });
    filterChips.append(button);
  });

  if (vaultStatus) vaultStatus.textContent = `SHOWING ALL ${MEMORIES.length} FRAMES`;
}

attachViewerButtons();

/* ---------------------------------------------------------------- voice note */
const audio = $('#voiceAudio');
const voicePlay = $('#voicePlay');
const voiceSeek = $('#voiceSeek');
const voiceCurrent = $('#voiceCurrent');
const voiceDuration = $('#voiceDuration');
const audioState = $('#audioState');
const waveBars = $('#waveBars');
const waveBarsInline = $('#waveBarsInline');

const barCount = 46;
const idleHeights = (index) => 5 + Math.abs(Math.sin(index * 0.72)) * 23;
const allBars = [];

const buildBars = (container) => {
  if (!container) return [];
  const bars = [];
  for (let index = 0; index < barCount; index += 1) {
    const bar = document.createElement('i');
    bar.style.height = `${idleHeights(index)}px`;
    container.append(bar);
    bars.push(bar);
  }
  return bars;
};
allBars.push(...buildBars(waveBars), ...buildBars(waveBarsInline));

let audioContext;
let analyser;
let audioSource;
let audioFrame;
let frequencyData;

const resetBars = () => {
  allBars.forEach((bar, index) => {
    bar.style.height = `${idleHeights(index)}px`;
    bar.style.opacity = '.55';
  });
};

const setAudioState = (text) => {
  if (audioState) audioState.textContent = text;
};

const updateAudioUI = () => {
  if (!audio) return;
  const duration = Number.isFinite(audio.duration) ? audio.duration : 0;
  if (voiceDuration) voiceDuration.textContent = duration ? formatTime(duration) : '--:--';
  if (voiceCurrent) voiceCurrent.textContent = formatTime(audio.currentTime);
  if (voiceSeek) {
    const percent = duration ? (audio.currentTime / duration) * 100 : 0;
    voiceSeek.value = String(percent);
    voiceSeek.style.setProperty('--seek', `${percent}%`);
  }
};

const stopWaveAnimation = () => {
  cancelAnimationFrame(audioFrame);
  audioFrame = 0;
  resetBars();
  window.archiveScene?.setAudioLevel?.(0);
};

const animateWave = () => {
  if (!analyser || !frequencyData || !audio || audio.paused) return;
  analyser.getByteFrequencyData(frequencyData);
  let sum = 0;
  for (let index = 0; index < frequencyData.length; index += 1) sum += frequencyData[index];
  const mean = sum / (frequencyData.length * 255);
  allBars.forEach((bar, index) => {
    const sample = frequencyData[index % frequencyData.length] / 255;
    bar.style.height = `${5 + sample * 40}px`;
    bar.style.opacity = `${0.35 + sample * 0.65}`;
  });
  window.archiveScene?.setAudioLevel?.(mean);
  audioFrame = requestAnimationFrame(animateWave);
};

const prepareAudioGraph = async () => {
  if (!audio) return;
  try {
    if (!audioContext) {
      audioContext = new (window.AudioContext || window.webkitAudioContext)();
      analyser = audioContext.createAnalyser();
      analyser.fftSize = 256;
      analyser.smoothingTimeConstant = 0.76;
      audioSource = audioContext.createMediaElementSource(audio);
      audioSource.connect(analyser);
      analyser.connect(audioContext.destination);
      frequencyData = new Uint8Array(analyser.frequencyBinCount);
    }
    if (audioContext.state === 'suspended') await audioContext.resume();
  } catch (error) {
    console.warn('Web Audio analysis unavailable; original playback continues.', error);
  }
};

voicePlay?.addEventListener('click', async () => {
  if (!audio) return;
  try {
    if (audio.paused) {
      await prepareAudioGraph();
      await audio.play();
    } else {
      audio.pause();
    }
  } catch (error) {
    console.warn('Audio playback could not start.', error);
    setAudioState('TAP PLAY AGAIN TO START');
  }
});

audio?.addEventListener('loadedmetadata', () => {
  updateAudioUI();
  setAudioState(`ORIGINAL RECORDING READY · ${formatTime(audio.duration)}`);
});
audio?.addEventListener('timeupdate', updateAudioUI);
audio?.addEventListener('play', async () => {
  voicePlay?.classList.add('is-playing');
  voicePlay?.setAttribute('aria-label', 'Pause the original Amharic voice note');
  setAudioState('PLAYING · THE ORIGINAL RECORDING');
  await prepareAudioGraph();
  cancelAnimationFrame(audioFrame);
  animateWave();
});
audio?.addEventListener('pause', () => {
  voicePlay?.classList.remove('is-playing');
  voicePlay?.setAttribute('aria-label', 'Play the original Amharic voice note');
  setAudioState('PAUSED · MEMORY PRESERVED');
  stopWaveAnimation();
});
audio?.addEventListener('ended', () => {
  voicePlay?.classList.remove('is-playing');
  voicePlay?.setAttribute('aria-label', 'Play the original Amharic voice note');
  setAudioState('RECORDING COMPLETE · KEPT IN THE ARCHIVE');
  stopWaveAnimation();
});
voiceSeek?.addEventListener('input', () => {
  if (!audio || !Number.isFinite(audio.duration) || !audio.duration) return;
  audio.currentTime = (Number(voiceSeek.value) / 100) * audio.duration;
  updateAudioUI();
});
resetBars();

/* ---------------------------------------------------------------- videos */
const videos = $$('video');
videos.forEach((video) => {
  video.addEventListener('play', () => {
    videos.forEach((other) => {
      if (other !== video && !other.paused) other.pause();
    });
    if (audio && !audio.paused) audio.pause();
  });
});

/* ---------------------------------------------------------------- hands */
const handsImage = $('#handsImage');
const handsToggle = $('#handsToggle');
handsToggle?.addEventListener('click', () => {
  if (!handsImage) return;
  const nowColor = handsImage.classList.toggle('is-color');
  handsToggle.setAttribute('aria-pressed', String(nowColor));
  handsToggle.textContent = nowColor ? 'VIEW ARCHIVAL TONE' : 'VIEW ORIGINAL COLOUR';
});

/* ------------------------------------------------------------- disciplines */
const blueprintSection = $('#view-disciplines');
const traceButton = $('#traceFoundation');
traceButton?.addEventListener('click', () => {
  const tracing = blueprintSection?.classList.toggle('is-tracing');
  traceButton.setAttribute('aria-pressed', String(Boolean(tracing)));
  traceButton.textContent = tracing ? 'LOAD PATH TRACED ✓' : 'TRACE THE LOAD PATH';
  window.archiveScene?.pulse?.(tracing ? 1 : 0);
});

if (canHover && !reducedMotion) {
  $$('[data-tilt]').forEach((card) => {
    card.addEventListener('pointermove', (event) => {
      if (window.innerWidth < 900) return;
      const rect = card.getBoundingClientRect();
      const x = (event.clientX - rect.left) / rect.width - 0.5;
      const y = (event.clientY - rect.top) / rect.height - 0.5;
      card.style.transform = `rotateX(${(-y * 5).toFixed(2)}deg) rotateY(${(x * 6).toFixed(2)}deg) translateY(-2px)`;
    });
    card.addEventListener('pointerleave', () => { card.style.transform = ''; });
  });
}

/* ------------------------------------------------------------- postscript */
const sealButton = $('#sealButton');
const postscript = $('#postscript');
sealButton?.addEventListener('click', () => {
  if (!postscript) return;
  const open = postscript.hidden;
  postscript.hidden = !open;
  sealButton.setAttribute('aria-expanded', String(open));
  const small = $('small', sealButton);
  if (small) small.textContent = open ? 'P.S. — CLOSE THE POSTSCRIPT' : 'P.S. — OPEN THE POSTSCRIPT';
});

/* ------------------------------------------------------------ cursor glow */
const cursorGlow = $('#cursorGlow');
if (cursorGlow && canHover && !reducedMotion) {
  let glowX = window.innerWidth / 2;
  let glowY = window.innerHeight / 2;
  let currentX = glowX;
  let currentY = glowY;
  window.addEventListener('pointermove', (event) => {
    document.body.classList.add('has-pointer');
    glowX = event.clientX;
    glowY = event.clientY;
  }, { passive: true });
  const moveGlow = () => {
    currentX += (glowX - currentX) * 0.12;
    currentY += (glowY - currentY) * 0.12;
    cursorGlow.style.left = `${currentX}px`;
    cursorGlow.style.top = `${currentY}px`;
    requestAnimationFrame(moveGlow);
  };
  moveGlow();
}

/* ------------------------------------------------------------ 3D fallback */
const fallbackNote = $('#fallback-note');
const fallbackTimer = window.setTimeout(() => {
  if (!window.archiveScene) {
    document.body.classList.add('no-webgl');
    if (fallbackNote) fallbackNote.hidden = false;
  }
}, 4200);
window.addEventListener('beforeunload', () => window.clearTimeout(fallbackTimer));

/* ------------------------------------------- tiny hidden detail (footer seal) */
let sealTaps = 0;
const footerSeal = $('#footerSeal');
footerSeal?.addEventListener('click', () => {
  sealTaps += 1;
  if (sealTaps === 3 && postscript) {
    postscript.hidden = false;
    sealButton?.setAttribute('aria-expanded', 'true');
    window.location.hash = '#/letter';
    sealTaps = 0;
  }
});
