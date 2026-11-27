'use strict';

/**
 * Wedding Design 01 — Cinematic Floral Luxury
 * Driven completely by wedding-data.json
 */
(() => {
  const DATA_PATH = 'wedding-data.json';

  const FALLBACK_PHOTO =
    'data:image/svg+xml;utf8,' +
    encodeURIComponent(
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 1000">
        <rect width="800" height="1000" fill="#F8F3EA"/>
        <rect x="44" y="44" width="712" height="912" rx="356" fill="none" stroke="#C9A66B" stroke-width="2"/>
        <text x="400" y="500" text-anchor="middle" font-family="Georgia,serif" font-size="28" fill="#49372C">Photograph Coming Soon</text>
      </svg>`
    );

  const app = {
    data: null,
    hasStartedOpening: false,
    hasFinishedOpening: false,
    musicPlaying: false,
    countdownId: null,
    fadeIntervalId: null,
  };

  /* --------------------------------------------------------------------------
     Helpers
     -------------------------------------------------------------------------- */

  const $ = (id) => document.getElementById(id);

  function setText(id, val) {
    const el = $(id);
    if (!el) return;
    el.textContent = val != null ? String(val) : '';
  }

  function setOptionalText(id, val) {
    const el = $(id);
    if (!el) return;
    if (val && String(val).trim()) {
      el.textContent = String(val).trim();
      el.hidden = false;
    } else {
      el.textContent = '';
      el.hidden = true;
    }
  }

  function parseLocalDate(dateISO, time24 = '00:00') {
    if (!dateISO || typeof dateISO !== 'string') return null;
    const m = dateISO.trim().match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (!m) return null;
    const year = Number(m[1]);
    const month = Number(m[2]);
    const day = Number(m[3]);
    const [hh, mm] = String(time24 || '00:00')
      .split(':')
      .map((x) => parseInt(x, 10) || 0);
    const dt = new Date(year, month - 1, day, hh, mm, 0, 0);
    if (dt.getFullYear() !== year || dt.getMonth() !== month - 1 || dt.getDate() !== day) {
      return null;
    }
    return dt;
  }

  function formatDateDetails(dateISO, locale = 'en-IN') {
    const dt = parseLocalDate(dateISO);
    if (!dt) {
      return {
        weekday: '',
        formatted: dateISO || 'Date To Be Announced',
        withDay: dateISO || 'Date To Be Announced',
      };
    }
    const weekday = new Intl.DateTimeFormat(locale, { weekday: 'long' }).format(dt);
    const dayNum = new Intl.DateTimeFormat(locale, { day: 'numeric' }).format(dt);
    const monthYear = new Intl.DateTimeFormat(locale, {
      month: 'long',
      year: 'numeric',
    }).format(dt);
    const formatted = new Intl.DateTimeFormat(locale, {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    }).format(dt);
    return {
      weekday,
      dayNum,
      monthYear,
      formatted,
      withDay: `${weekday}, ${formatted}`,
    };
  }

  function showToast(msg) {
    const el = $('toastMessage');
    if (!el || !msg) return;
    el.textContent = msg;
    el.hidden = false;
    clearTimeout(el._timer);
    el._timer = setTimeout(() => {
      el.hidden = true;
    }, 2800);
  }

  /* --------------------------------------------------------------------------
     Theme & Meta Hydration
     -------------------------------------------------------------------------- */

  function applyThemeAndAssets(data) {
    const root = document.documentElement;
    const theme = data.theme || {};
    const assets = data.assets || {};
    const meta = data.meta || {};

    if (meta.pageTitle) document.title = meta.pageTitle;
    const desc = document.querySelector('meta[name="description"]');
    if (desc && meta.description) desc.setAttribute('content', meta.description);

    const vars = {
      '--color-ivory': theme.ivory,
      '--color-gold': theme.champagneGold,
      '--color-beige': theme.warmBeige,
      '--color-brown': theme.deepBrown,
      '--color-white': theme.white,
      '--color-veil': theme.softIvoryVeil,
    };
    Object.entries(vars).forEach(([key, val]) => {
      if (val) root.style.setProperty(key, val);
    });

    if (assets.backgroundImage) {
      const absBg = new URL(assets.backgroundImage, document.baseURI).href;
      root.style.setProperty('--bg-image-url', `url("${absBg.replace(/"/g, '\\"')}")`);
    }
    if (assets.openingPoster) {
      const absPoster = new URL(assets.openingPoster, document.baseURI).href;
      root.style.setProperty('--opening-poster-url', `url("${absPoster.replace(/"/g, '\\"')}")`);
    }
  }

  /* --------------------------------------------------------------------------
     Background Music (Starts after guest tap, smooth fade-in, loop)
     -------------------------------------------------------------------------- */

  function setupMusic(data) {
    const audio = $('bgAudio');
    const btn = $('musicToggleBtn');
    const label = $('musicLabel');
    const musicCfg = data.music || {};
    const src = data.assets?.music;

    if (!audio || !btn) return;

    if (src) audio.src = src;
    audio.loop = musicCfg.loop !== false;
    if (musicCfg.title) btn.title = musicCfg.title;

    const updateUI = (isPlaying) => {
      app.musicPlaying = isPlaying;
      btn.classList.toggle('is-playing', isPlaying);
      btn.setAttribute('aria-pressed', String(isPlaying));
      if (label) label.textContent = isPlaying ? 'Playing' : 'Music';
    };

    const fadeInVolume = (targetVol = 0.65, durationMs = 2200) => {
      clearInterval(app.fadeIntervalId);
      try {
        audio.volume = 0.02;
      } catch (_) {
        return; // iOS Safari keeps volume read-only
      }
      const steps = 22;
      const stepTime = Math.max(40, Math.floor(durationMs / steps));
      let currentStep = 0;
      app.fadeIntervalId = setInterval(() => {
        currentStep += 1;
        const nextVol = Math.min(targetVol, (targetVol * currentStep) / steps);
        try {
          audio.volume = nextVol;
        } catch (_) {
          clearInterval(app.fadeIntervalId);
        }
        if (currentStep >= steps) {
          clearInterval(app.fadeIntervalId);
        }
      }, stepTime);
    };

    const startOnFirstTap = () => {
      if (!src) return;
      $('musicControl')?.classList.add('is-visible');
      $('musicControl')?.setAttribute('aria-hidden', 'false');

      try {
        audio.volume = 0.02;
      } catch (_) {}

      const p = audio.play();
      if (p && typeof p.then === 'function') {
        p.then(() => {
          updateUI(true);
          fadeInVolume(musicCfg.targetVolume ?? 0.65, musicCfg.fadeInDurationMs ?? 2200);
        }).catch(() => {
          updateUI(false);
        });
      }
    };

    btn.addEventListener('click', () => {
      if (!src) return;
      if (app.musicPlaying) {
        clearInterval(app.fadeIntervalId);
        audio.pause();
        updateUI(false);
      } else {
        const p = audio.play();
        if (p && typeof p.then === 'function') {
          p.then(() => {
            updateUI(true);
            fadeInVolume(musicCfg.targetVolume ?? 0.65, 900);
          }).catch(() => updateUI(false));
        }
      }
    });

    app.startMusicOnInteraction = startOnFirstTap;
  }

  /* --------------------------------------------------------------------------
     SECTION 1: Video Opening -> Pause Final Frame -> Reveal Wedding Details
     -------------------------------------------------------------------------- */

  function setupOpeningVideoHero(data) {
    const video = $('openingVideo');
    const tapOverlay = $('tapToOpenOverlay');
    const revealOverlay = $('heroRevealOverlay');
    const bodyEl = document.body;
    const invitationBody = $('invitationBody');
    const assets = data.assets || {};
    const opening = data.opening || {};
    const couple = data.couple || {};
    const inv = data.invitation || {};
    const wedding = data.wedding || {};
    const locale = data.meta?.locale || 'en-IN';

    // Populate initial tap instruction
    setText('tapInstructionText', opening.tapInstruction || 'TAP TO OPEN');
    setText('tapSubtext', opening.tapSubtext || '');

    // Populate Section 1 wedding details (hidden until video finishes)
    const ornament = $('islamicOrnament');
    if (ornament) ornament.hidden = inv.showIslamicOrnament === false;
    setOptionalText('bismillahText', inv.bismillahText);
    setText('heroTogetherLine', inv.togetherLine || 'Together With Their Families');

    setText('heroGroomName', couple.groom?.fullName || 'Groom Name');
    setOptionalText('heroGroomParents', couple.groom?.parents);
    setText('heroAmpersand', couple.ampersand || '&');
    setText('heroBrideName', couple.bride?.fullName || 'Bride Name');
    setOptionalText('heroBrideParents', couple.bride?.parents);

    setOptionalText('heroMessage', inv.message);
    const dateInfo = formatDateDetails(wedding.dateISO, locale);
    setText('heroWeddingDate', dateInfo.withDay);
    setText('heroScrollPrompt', inv.scrollPrompt || 'Scroll to Continue');

    // Configure actual HTML video element with exact first-frame poster
    if (assets.openingPoster) {
      video.poster = assets.openingPoster;
    }
    video.loop = false;
    video.controls = false;
    video.playsInline = true;
    video.muted = opening.muteVideo !== false;
    video.setAttribute('playsinline', '');
    if (assets.openingVideo) {
      video.src = assets.openingVideo;
    }

    // Reveal wedding details over frozen final frame
    const finishVideoAndReveal = () => {
      if (app.hasFinishedOpening) return;
      app.hasFinishedOpening = true;

      // Pause and retain exact final frame (do NOT reset currentTime or swap image)
      try {
        video.pause();
      } catch (_) {}

      if (revealOverlay) {
        revealOverlay.setAttribute('aria-hidden', 'false');
        revealOverlay.classList.add('is-revealed');
      }

      // Unlock scrolling and expose Sections 2–7 seamlessly below Section 1
      if (invitationBody) invitationBody.hidden = false;
      bodyEl.classList.remove('is-locked');
      observeSections();
    };

    video.addEventListener('ended', finishVideoAndReveal, { once: true });

    // Prevent unexpected restarts if anything seeks or reloads after completion
    video.addEventListener('play', () => {
      if (app.hasFinishedOpening) {
        video.pause();
      }
    });

    const handleFirstTap = () => {
      if (app.hasStartedOpening) return;
      app.hasStartedOpening = true;

      tapOverlay?.classList.add('is-hidden');

      // Start background music cleanly inside the user's tap gesture
      if (typeof app.startMusicOnInteraction === 'function') {
        app.startMusicOnInteraction();
      }

      if (!assets.openingVideo) {
        finishVideoAndReveal();
        return;
      }

      try {
        video.currentTime = 0;
      } catch (_) {}

      const playPromise = video.play();
      if (playPromise && typeof playPromise.catch === 'function') {
        playPromise.catch(() => {
          // Graceful fallback if video fails to play on restricted device
          finishVideoAndReveal();
        });
      }
    };

    video.addEventListener('error', () => {
      if (app.hasStartedOpening) {
        finishVideoAndReveal();
      }
    });

    tapOverlay?.addEventListener('click', handleFirstTap);
  }

  /* --------------------------------------------------------------------------
     SECTION 2: Save the Date — Pull-to-Reveal Tassel, Countdown & Calendar
     -------------------------------------------------------------------------- */

  function toICSUtc(dateObj) {
    const pad = (n) => String(n).padStart(2, '0');
    return (
      dateObj.getUTCFullYear() +
      pad(dateObj.getUTCMonth() + 1) +
      pad(dateObj.getUTCDate()) +
      'T' +
      pad(dateObj.getUTCHours()) +
      pad(dateObj.getUTCMinutes()) +
      pad(dateObj.getUTCSeconds()) +
      'Z'
    );
  }

  function spawnRevealPetals() {
    const container = $('revealPetals');
    if (!container) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    container.innerHTML = '';
    const colors = ['#C9A66B', '#E8D3A2', '#FFFFFF', '#E9DDCA'];
    const count = 12;

    for (let i = 0; i < count; i += 1) {
      const petal = document.createElement('span');
      petal.className = 'reveal-petal';
      const angle = (Math.PI * 2 * i) / count + (Math.random() * 0.4 - 0.2);
      const dist = 55 + Math.random() * 70;
      const tx = Math.cos(angle) * dist;
      const ty = Math.sin(angle) * dist + 28;
      petal.style.setProperty('--tx', `${tx.toFixed(1)}px`);
      petal.style.setProperty('--ty', `${ty.toFixed(1)}px`);
      petal.style.setProperty('--rot', `${Math.round(140 + Math.random() * 240)}deg`);
      petal.style.setProperty('--petal-dur', `${(1.35 + Math.random() * 0.7).toFixed(2)}s`);
      petal.style.setProperty('--petal-color', colors[i % colors.length]);
      container.appendChild(petal);
    }

    setTimeout(() => {
      container.innerHTML = '';
    }, 2300);
  }

  function setupPullToRevealSaveDate() {
    const stage = $('pullRevealStage');
    const assembly = $('tasselAssembly');
    const handle = $('tasselHandle');
    const revealedBox = $('saveDateRevealed');
    if (!stage || !assembly || !handle || !revealedBox) return;

    let isRevealed = false;
    let isDragging = false;
    let handledByPointer = false;
    let activePointerId = null;
    let startX = 0;
    let startY = 0;
    let startTime = 0;
    let currentPull = 0;
    const PULL_THRESHOLD = 52;
    const MAX_PULL = 110;

    const revealContent = () => {
      if (isRevealed) return;
      isRevealed = true;
      isDragging = false;
      assembly.classList.remove('is-dragging');
      assembly.style.setProperty('--pull-y', '78px');
      assembly.style.setProperty('--pull-tilt', '0deg');
      handle.setAttribute('aria-expanded', 'true');

      stage.classList.add('is-opening');
      spawnRevealPetals();

      const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      const delay = reduceMotion ? 0 : 380;

      setTimeout(() => {
        stage.hidden = true;
        revealedBox.hidden = false;
        requestAnimationFrame(() => {
          revealedBox.classList.add('is-revealed');
        });
      }, delay);
    };

    const resetSpring = () => {
      assembly.classList.remove('is-dragging');
      assembly.style.setProperty('--pull-y', '0px');
      assembly.style.setProperty('--pull-tilt', '0deg');
      currentPull = 0;
    };

    handle.addEventListener('pointerdown', (e) => {
      if (isRevealed) return;
      if (e.button !== undefined && e.button !== 0 && e.pointerType === 'mouse') return;
      e.preventDefault();
      isDragging = true;
      activePointerId = e.pointerId;
      startX = e.clientX;
      startY = e.clientY;
      startTime = performance.now();
      currentPull = 0;
      assembly.classList.add('is-dragging');
      try {
        handle.setPointerCapture(e.pointerId);
      } catch (_) {}
    });

    handle.addEventListener('pointermove', (e) => {
      if (!isDragging || e.pointerId !== activePointerId || isRevealed) return;
      e.preventDefault();
      const rawDy = e.clientY - startY;
      const rawDx = e.clientX - startX;
      // Elastic resistance curve when pulling downward
      currentPull =
        rawDy > 0
          ? MAX_PULL * (1 - Math.exp(-rawDy / 115))
          : Math.max(-8, rawDy * 0.25);
      const tilt = Math.max(-8, Math.min(8, rawDx * 0.08));
      assembly.style.setProperty('--pull-y', `${currentPull.toFixed(1)}px`);
      assembly.style.setProperty('--pull-tilt', `${tilt.toFixed(1)}deg`);
    });

    const finishDrag = (e) => {
      if (!isDragging || e.pointerId !== activePointerId) return;
      isDragging = false;
      try {
        handle.releasePointerCapture(e.pointerId);
      } catch (_) {}

      const elapsed = performance.now() - startTime;
      const distY = Math.abs(e.clientY - startY);
      const distX = Math.abs(e.clientX - startX);
      const isTap = distY < 10 && distX < 10 && elapsed < 350;

      if (currentPull >= PULL_THRESHOLD || isTap) {
        handledByPointer = true;
        setTimeout(() => {
          handledByPointer = false;
        }, 150);
        revealContent();
      } else {
        resetSpring();
      }
    };

    handle.addEventListener('pointerup', finishDrag);
    handle.addEventListener('pointercancel', finishDrag);

    // Fallback for assistive tech / programmatic click
    handle.addEventListener('click', () => {
      if (isRevealed || handledByPointer) return;
      revealContent();
    });

    // Accessible keyboard activation (Enter, Space, ArrowDown)
    handle.addEventListener('keydown', (e) => {
      if (isRevealed) return;
      if (e.key === 'Enter' || e.key === ' ' || e.key === 'ArrowDown') {
        e.preventDefault();
        revealContent();
      }
    });
  }

  function setupSaveTheDate(data) {
    const wedding = data.wedding || {};
    const locale = data.meta?.locale || 'en-IN';
    const dateInfo = formatDateDetails(wedding.dateISO, locale);

    // Populate Initial Pull Prompt State
    setText('saveDatePromptEyebrow', wedding.eyebrow || 'Save the Date');
    setText('saveDatePromptTitle', wedding.title || 'The Wedding Celebration');
    setText('pullPromptText', wedding.pullPrompt || 'PULL TO REVEAL');
    setOptionalText('pullHintSub', wedding.pullHint);

    // Populate Hidden Revealed Content from JSON
    const ornamentEl = $('saveDateIslamicOrnament');
    if (ornamentEl) ornamentEl.hidden = wedding.showIslamicOrnament === false;
    setText('saveDateEyebrow', wedding.eyebrow || 'Save the Date');
    setText('saveDateRevealedHeading', wedding.revealedHeading || 'THE WEDDING DAY');
    setText('saveDateWeekday', dateInfo.weekday);
    setText('saveDateDayNum', dateInfo.dayNum || dateInfo.formatted);
    setText('saveDateMonthYear', dateInfo.monthYear || '');
    setText('saveDateTime', wedding.displayTime || wedding.time24 || '');

    setupPullToRevealSaveDate();

    const target = parseLocalDate(wedding.dateISO, wedding.time24 || '19:00');
    const cdRow = $('countdownRow');
    const cdDone = $('countdownFinished');
    const pad2 = (n) => String(Math.max(0, Math.floor(n))).padStart(2, '0');

    const tick = () => {
      if (!target) {
        if (cdRow) cdRow.hidden = true;
        return;
      }
      const diff = target.getTime() - Date.now();
      if (diff <= 0) {
        if (cdRow) cdRow.hidden = true;
        if (cdDone) {
          cdDone.textContent = wedding.completedText || 'Celebrating Together Forever';
          cdDone.hidden = false;
        }
        clearInterval(app.countdownId);
        return;
      }
      const totalSec = Math.floor(diff / 1000);
      setText('cdDays', pad2(totalSec / 86400));
      setText('cdHours', pad2((totalSec % 86400) / 3600));
      setText('cdMinutes', pad2((totalSec % 3600) / 60));
      setText('cdSeconds', pad2(totalSec % 60));
    };

    tick();
    clearInterval(app.countdownId);
    app.countdownId = setInterval(tick, 1000);

    // Working Add to Calendar (.ICS download + fallback Google Calendar opener)
    const calBtn = $('addToCalendarBtn');
    if (calBtn) {
      calBtn.addEventListener('click', () => {
        const start = target || new Date();
        const end =
          parseLocalDate(wedding.dateISO, wedding.endTime24 || '23:30') ||
          new Date(start.getTime() + 4 * 3600000);
        if (end <= start) end.setTime(start.getTime() + 4 * 3600000);

        const title =
          wedding.calendarTitle ||
          `${data.couple?.groom?.fullName || 'Groom'} & ${data.couple?.bride?.fullName || 'Bride'} Wedding`;
        const details = wedding.calendarDetails || '';
        const location = [data.location?.venueName, data.location?.address].filter(Boolean).join(', ');

        const ics = [
          'BEGIN:VCALENDAR',
          'VERSION:2.0',
          'PRODID:-//Floral Luxury Wedding//EN',
          'BEGIN:VEVENT',
          `UID:floral-wedding-${Date.now()}@invitation`,
          `DTSTAMP:${toICSUtc(new Date())}`,
          `DTSTART:${toICSUtc(start)}`,
          `DTEND:${toICSUtc(end)}`,
          `SUMMARY:${title.replace(/\n/g, ' ')}`,
          `DESCRIPTION:${details.replace(/\n/g, ' ')}`,
          `LOCATION:${location.replace(/\n/g, ' ')}`,
          'END:VEVENT',
          'END:VCALENDAR',
        ].join('\r\n');

        const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'wedding-save-the-date.ics';
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
        showToast('Calendar event (.ics) downloaded!');
      });
    }
  }

  /* --------------------------------------------------------------------------
     Shared Swipeable Carousel Builder
     -------------------------------------------------------------------------- */

  function initCarousel({ track, viewport, prevBtn, nextBtn, dotsEl, navEl, count }) {
    let index = 0;
    if (navEl) navEl.hidden = count <= 1;
    if (count <= 0 || !track) return;

    const dots = [];
    if (dotsEl) {
      dotsEl.innerHTML = '';
      for (let i = 0; i < count; i += 1) {
        const dot = document.createElement('button');
        dot.type = 'button';
        dot.className = 'nav-dot';
        dot.setAttribute('role', 'tab');
        dot.setAttribute('aria-label', `Item ${i + 1} of ${count}`);
        dot.addEventListener('click', () => goTo(i));
        dotsEl.appendChild(dot);
        dots.push(dot);
      }
    }

    function goTo(nextIndex) {
      index = (nextIndex + count) % count;
      track.style.transform = `translateX(-${index * 100}%)`;
      dots.forEach((d, i) => {
        const active = i === index;
        d.classList.toggle('is-active', active);
        d.setAttribute('aria-selected', String(active));
      });
    }

    prevBtn?.addEventListener('click', () => goTo(index - 1));
    nextBtn?.addEventListener('click', () => goTo(index + 1));

    let startX = 0;
    let deltaX = 0;
    let activeTouch = false;

    viewport?.addEventListener(
      'touchstart',
      (e) => {
        if (e.touches.length !== 1) return;
        startX = e.touches[0].clientX;
        deltaX = 0;
        activeTouch = true;
      },
      { passive: true }
    );

    viewport?.addEventListener(
      'touchmove',
      (e) => {
        if (!activeTouch || e.touches.length !== 1) return;
        deltaX = e.touches[0].clientX - startX;
      },
      { passive: true }
    );

    viewport?.addEventListener('touchend', () => {
      if (!activeTouch) return;
      activeTouch = false;
      if (Math.abs(deltaX) > 40) {
        goTo(deltaX < 0 ? index + 1 : index - 1);
      }
    });

    goTo(0);
  }

  /* --------------------------------------------------------------------------
     SECTION 3: Dynamic Wedding Functions Carousel
     -------------------------------------------------------------------------- */

  function setupFunctions(data) {
    const list = Array.isArray(data.functions) ? data.functions : [];
    const section = $('section-functions');
    const track = $('functionsTrack');
    const locale = data.meta?.locale || 'en-IN';

    if (!track) return;
    track.innerHTML = '';

    if (list.length === 0) {
      if (section) section.hidden = true;
      return;
    }

    list.forEach((fn) => {
      const slide = document.createElement('article');
      slide.className = 'function-slide';

      const title = document.createElement('h3');
      title.className = 'fn-name';
      title.textContent = fn.name || 'Wedding Function';
      slide.appendChild(title);

      const details = document.createElement('div');
      details.className = 'fn-details';
      const dateInfo = formatDateDetails(fn.dateISO, locale);

      const entries = [
        { label: 'Date', value: dateInfo.withDay },
        { label: 'Time', value: fn.time },
        { label: 'Venue', value: fn.venue },
        { label: 'Dress Code', value: fn.dressCode },
        { label: 'Theme Colour', value: fn.themeColour, swatch: fn.themeSwatch },
      ];

      entries.forEach((item) => {
        if (!item.value) return;
        const row = document.createElement('div');
        row.className = 'fn-row';

        const lbl = document.createElement('span');
        lbl.className = 'fn-label';
        lbl.textContent = item.label;

        const val = document.createElement('span');
        val.className = 'fn-val';

        if (item.swatch) {
          const dot = document.createElement('span');
          dot.className = 'theme-swatch';
          dot.style.backgroundColor = item.swatch;
          val.appendChild(dot);
        }

        const txt = document.createElement('span');
        txt.textContent = item.value;
        val.appendChild(txt);

        row.append(lbl, val);
        details.appendChild(row);
      });

      slide.appendChild(details);
      track.appendChild(slide);
    });

    initCarousel({
      track,
      viewport: $('functionsViewport'),
      prevBtn: $('functionsPrev'),
      nextBtn: $('functionsNext'),
      dotsEl: $('functionsDots'),
      navEl: $('functionsNav'),
      count: list.length,
    });
  }

  /* --------------------------------------------------------------------------
     SECTION 4: Our Story Gallery
     -------------------------------------------------------------------------- */

  function setupStoryGallery(data) {
    const story = data.story || {};
    const items = Array.isArray(story.gallery) ? story.gallery : [];
    const track = $('galleryTrack');

    setText('storyEyebrow', story.eyebrow || 'Our Story');
    setText('storyTitle', story.title || 'Moments Together');
    setOptionalText('storySubtitle', story.subtitle);

    if (!track) return;
    track.innerHTML = '';

    if (items.length === 0) {
      $('galleryCarousel').hidden = true;
      return;
    }

    items.forEach((item, i) => {
      const fig = document.createElement('figure');
      fig.className = 'gallery-slide';

      const wrap = document.createElement('div');
      wrap.className = 'gallery-image-wrap';

      const img = document.createElement('img');
      img.className = 'gallery-image';
      img.src = item.image || FALLBACK_PHOTO;
      img.alt = item.alt || item.caption || `Wedding gallery photograph ${i + 1}`;
      img.loading = 'lazy';
      img.addEventListener('error', () => {
        img.src = FALLBACK_PHOTO;
      });

      wrap.appendChild(img);
      fig.appendChild(wrap);

      if (item.caption) {
        const cap = document.createElement('figcaption');
        cap.className = 'gallery-caption';
        cap.textContent = item.caption;
        fig.appendChild(cap);
      }

      track.appendChild(fig);
    });

    initCarousel({
      track,
      viewport: $('galleryViewport'),
      prevBtn: $('galleryPrev'),
      nextBtn: $('galleryNext'),
      dotsEl: $('galleryDots'),
      navEl: $('galleryNav'),
      count: items.length,
    });
  }

  /* --------------------------------------------------------------------------
     SECTION 5: Grand Reception
     -------------------------------------------------------------------------- */

  function setupReception(data) {
    const rec = data.reception || {};
    const section = $('section-reception');
    const locale = data.meta?.locale || 'en-IN';

    if (rec.enabled === false) {
      if (section) section.hidden = true;
      return;
    }

    const dateInfo = formatDateDetails(rec.dateISO, locale);
    setText('receptionEyebrow', rec.eyebrow || 'Reception');
    setText('receptionTitle', rec.title || 'Grand Reception');
    setText('receptionDate', dateInfo.withDay);
    setText('receptionTime', rec.time || '');
    setText('receptionVenue', rec.venue || '');
    setOptionalText('receptionAddress', rec.address);
    setOptionalText('receptionNote', rec.note);
  }

  /* --------------------------------------------------------------------------
     SECTION 6: Wedding Location, Google Maps Link & Copy Address
     -------------------------------------------------------------------------- */

  function setupLocation(data) {
    const loc = data.location || {};
    setText('locationEyebrow', loc.eyebrow || 'Location');
    setText('locationTitle', loc.title || 'Wedding Location');
    setText('locationVenueName', loc.venueName || '');
    setText('locationAddress', loc.address || '');

    const fallbackUrl = loc.address
      ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(loc.address)}`
      : '#';
    const mapHref = loc.mapUrl || fallbackUrl;

    const mapLink = $('locationMapLink');
    const dirBtn = $('getDirectionsBtn');
    if (mapLink) mapLink.href = mapHref;
    if (dirBtn) dirBtn.href = mapHref;

    setText('directionsLabel', loc.directionsLabel || 'Get Directions');
    setText('copyLabel', loc.copyLabel || 'Copy Address');

    $('copyAddressBtn')?.addEventListener('click', async () => {
      const fullAddress = [loc.venueName, loc.address].filter(Boolean).join(', ');
      if (!fullAddress) return;
      try {
        if (navigator.clipboard && window.isSecureContext) {
          await navigator.clipboard.writeText(fullAddress);
        } else {
          const ta = document.createElement('textarea');
          ta.value = fullAddress;
          ta.style.position = 'fixed';
          ta.style.opacity = '0';
          document.body.appendChild(ta);
          ta.select();
          document.execCommand('copy');
          ta.remove();
        }
        showToast(loc.copiedMessage || 'Address copied to clipboard!');
      } catch (_) {
        showToast('Please copy the address manually.');
      }
    });
  }

  /* --------------------------------------------------------------------------
     SECTION 7: Closing Page
     -------------------------------------------------------------------------- */

  function setupClosing(data) {
    const closing = data.closing || {};
    const couple = data.couple || {};

    setText('closingHeadline', closing.headline || "WE CAN'T WAIT TO CELEBRATE WITH YOU!");
    setOptionalText('closingSubtitle', closing.subtitle);

    const famBox = $('closingFamilies');
    if (famBox) {
      famBox.innerHTML = '';
      const families = [couple.groom?.familyName, couple.bride?.familyName].filter(Boolean);
      families.forEach((fam) => {
        const span = document.createElement('span');
        span.textContent = fam;
        famBox.appendChild(span);
      });
    }

    setText(
      'closingMonogram',
      `${couple.groom?.fullName || 'Groom'} ${couple.ampersand || '&'} ${couple.bride?.fullName || 'Bride'}`
    );

    const waBtn = $('whatsappRsvpBtn');
    const waCfg = closing.whatsapp || {};
    const cleanPhone = String(waCfg.number || '').replace(/[^\d]/g, '');
    if (waBtn && cleanPhone) {
      const msg = encodeURIComponent(waCfg.message || 'Hello! Confirming our RSVP.');
      waBtn.href = `https://wa.me/${cleanPhone}?text=${msg}`;
      setText('whatsappLabel', waCfg.label || 'RSVP via WhatsApp');
      waBtn.hidden = false;
    }

    const creator = closing.creator || {};
    setOptionalText('creatorCredit', creator.credit || closing.footerNote);
    setOptionalText('creatorInquiry', creator.inquiryText);

    const creatorWa = $('creatorWhatsappLink');
    const creatorDigits = String(creator.whatsappNumber || '').replace(/[^\d]/g, '');
    if (creatorWa && creatorDigits) {
      const cMsg = encodeURIComponent(
        creator.whatsappMessage || 'Hello Stova Media! I would like to connect regarding a wedding invitation.'
      );
      creatorWa.href = `https://wa.me/${creatorDigits}?text=${cMsg}`;
      const waSpan = $('creatorWhatsappText');
      if (waSpan) {
        waSpan.textContent = 'Connect on WhatsApp: ';
        const phoneSpan = document.createElement('span');
        phoneSpan.className = 'creator-wa-phone';
        phoneSpan.textContent = creator.whatsappDisplay || `+${creatorDigits}`;
        waSpan.appendChild(phoneSpan);
      }
      creatorWa.hidden = false;
    }
  }

  /* --------------------------------------------------------------------------
     Scroll Reveal Observer
     -------------------------------------------------------------------------- */

  function observeSections() {
    const sections = document.querySelectorAll('.anim-section');
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduceMotion || !('IntersectionObserver' in window)) {
      sections.forEach((s) => s.classList.add('is-visible'));
      return;
    }

    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            io.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.04 }
    );
    sections.forEach((s) => io.observe(s));
  }

  /* --------------------------------------------------------------------------
     Independent Falling Flower Petals Layer
     -------------------------------------------------------------------------- */

  function setupFallingPetals() {
    const layer = $('fallingPetalsLayer');
    if (!layer) return;

    const reduceMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (reduceMotionQuery.matches) {
      layer.innerHTML = '';
      return;
    }

    const palette = [
      ['#FCF7F0', '#F4D5D9'], // Soft Blush Pink
      ['#FFFDF9', '#F0DFC8'], // Cream Ivory
      ['#F8EFE0', '#E4C796'], // Champagne Gold
      ['#E2E6D3', '#7A855C'], // Botanical Olive Green (matches floral leaves)
      ['#FDF3F4', '#EBC4CA'], // Dusty Rose Whisper
      ['#EAEDE0', '#949E76'], // Soft Sage Olive
    ];

    const isMobile = window.innerWidth < 768;
    const count = isMobile ? 16 : 24;
    const frag = document.createDocumentFragment();

    for (let i = 0; i < count; i += 1) {
      const petal = document.createElement('div');
      petal.className = 'falling-petal';

      const shape = document.createElement('span');
      shape.className = 'falling-petal-shape';

      const width = 9 + Math.random() * 8; // 9px - 17px
      const height = width * (1.15 + Math.random() * 0.35);
      const left = 2 + Math.random() * 96;
      const fallDur = 10 + Math.random() * 8; // 10s - 18s
      const fallDelay = -(Math.random() * fallDur); // Distributed across screen immediately
      const swayDur = 3.2 + Math.random() * 3.2;
      const swayDelay = -(Math.random() * swayDur);
      const swayX = (22 + Math.random() * 44) * (Math.random() < 0.5 ? -1 : 1);
      const rotA = Math.round(-45 + Math.random() * 50);
      const rotB = rotA + Math.round(60 + Math.random() * 70);
      const rotC = rotB + Math.round(60 + Math.random() * 90);
      const opacity = (0.42 + Math.random() * 0.42).toFixed(2);
      const [c1, c2] = palette[i % palette.length];

      petal.style.setProperty('--petal-left', `${left.toFixed(2)}%`);
      petal.style.setProperty('--fall-dur', `${fallDur.toFixed(2)}s`);
      petal.style.setProperty('--fall-delay', `${fallDelay.toFixed(2)}s`);

      shape.style.setProperty('--petal-w', `${width.toFixed(1)}px`);
      shape.style.setProperty('--petal-h', `${height.toFixed(1)}px`);
      shape.style.setProperty('--sway-dur', `${swayDur.toFixed(2)}s`);
      shape.style.setProperty('--sway-delay', `${swayDelay.toFixed(2)}s`);
      shape.style.setProperty('--sway-x', `${swayX.toFixed(1)}px`);
      shape.style.setProperty('--rot-a', `${rotA}deg`);
      shape.style.setProperty('--rot-b', `${rotB}deg`);
      shape.style.setProperty('--rot-c', `${rotC}deg`);
      shape.style.setProperty('--petal-opacity', opacity);
      shape.style.setProperty('--petal-c1', c1);
      shape.style.setProperty('--petal-c2', c2);

      petal.appendChild(shape);
      frag.appendChild(petal);
    }

    layer.innerHTML = '';
    layer.appendChild(frag);
  }

  /* --------------------------------------------------------------------------
     Initialize
     -------------------------------------------------------------------------- */

  async function init() {
    setupFallingPetals();

    try {
      const res = await fetch(DATA_PATH, { cache: 'no-cache' });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      app.data = data;

      applyThemeAndAssets(data);
      setupMusic(data);
      setupOpeningVideoHero(data);
      setupSaveTheDate(data);
      setupFunctions(data);
      setupStoryGallery(data);
      setupReception(data);
      setupLocation(data);
      setupClosing(data);
    } catch (err) {
      console.error('Failed to load wedding-data.json:', err);
      showToast('Serve this folder over HTTP to load wedding-data.json.');
    }
  }

  document.addEventListener('DOMContentLoaded', init);
})();
