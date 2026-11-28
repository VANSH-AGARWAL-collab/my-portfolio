/**
 * Vansh Agarwal Portfolio - Interactive JavaScript
 * Features:
 *  - 3D Z-Depth Starfield with Scroll Warp, Gravity Wells, Shockwaves & Sparks
 *  - Custom Magnetic Starlight Cursor & Synthesized Web Audio Micro-SFX (Opt-In)
 *  - Accessible Theme Override Toggle & Motion Pause/Play Control (WCAG 2.2.2)
 *  - Top-Layer Native <dialog> Modals with Live Project Simulators & Command Palette (Ctrl+K)
 *  - Interactive Skill Constellation Graph & Live Binary Search Visualizer
 *  - View Transitions Project Filtering, Stat Counters, Circuit Rails & 30s Guided Tour
 */

document.addEventListener('DOMContentLoaded', () => {
  'use strict';

  const root = document.documentElement;
  const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  const darkSchemeQuery = window.matchMedia('(prefers-color-scheme: dark)');
  const finePointerQuery = window.matchMedia('(hover: hover) and (pointer: fine)');

  let isMotionPaused = false;
  let sfxEnabled = false;
  let audioCtx = null;
  let starfieldController = null;
  let revealObserver = null;

  const isMotionAllowed = () => !reducedMotionQuery.matches && !isMotionPaused;

  // --- Dynamic Year ---
  const yearElement = document.getElementById('current-year');
  if (yearElement) {
    yearElement.textContent = String(new Date().getFullYear());
  }

  // --- Toast Notification Helper ---
  const toast = document.getElementById('toast');
  const toastMessage = document.getElementById('toast-message');
  let toastTimeout = null;

  const showToast = (message) => {
    if (!toast) return;
    if (toastMessage) toastMessage.textContent = message;
    toast.classList.add('show');

    if (toastTimeout) clearTimeout(toastTimeout);
    toastTimeout = setTimeout(() => {
      toast.classList.remove('show');
    }, 3000);
  };

  // --- Synthesized Web Audio Micro-SFX (Muted by Default) ---
  const playSfx = async (kind = 'click', customFreq = 440) => {
    if (!sfxEnabled) return;
    try {
      const AudioContextCtor = window.AudioContext || window.webkitAudioContext;
      if (!AudioContextCtor) return;
      if (!audioCtx) audioCtx = new AudioContextCtor();
      if (audioCtx.state === 'suspended') {
        await audioCtx.resume();
      }

      const now = audioCtx.currentTime;
      const playTone = (freq, duration, delay = 0, gainPeak = 0.16, type = 'sine') => {
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(freq, now + delay);
        gain.gain.setValueAtTime(0.0001, now + delay);
        gain.gain.exponentialRampToValueAtTime(gainPeak, now + delay + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + delay + duration);
        osc.connect(gain);
        gain.connect(audioCtx.destination);
        osc.start(now + delay);
        osc.stop(now + delay + duration + 0.03);
      };

      if (kind === 'open') {
        playTone(523.25, 0.14, 0, 0.16);
        playTone(659.25, 0.18, 0.07, 0.16);
      } else if (kind === 'success') {
        playTone(523.25, 0.12, 0, 0.15);
        playTone(659.25, 0.12, 0.06, 0.15);
        playTone(783.99, 0.2, 0.12, 0.18);
      } else if (kind === 'step') {
        playTone(540, 0.09, 0, 0.13, 'triangle');
      } else if (kind === 'pitch') {
        playTone(customFreq, 0.06, 0, 0.085, 'triangle');
      } else if (kind === 'spark') {
        playTone(880, 0.1, 0, 0.1, 'sine');
      } else {
        playTone(640, 0.085, 0, 0.14);
      }
    } catch {
      // Ignore Web Audio blocks or unsupported contexts
    }
  };

  const sfxToggleBtn = document.getElementById('sfx-toggle');
  if (sfxToggleBtn) {
    sfxToggleBtn.addEventListener('click', () => {
      sfxEnabled = !sfxEnabled;
      root.classList.toggle('sfx-enabled', sfxEnabled);
      const label = sfxEnabled ? 'Mute subtle sound effects' : 'Enable subtle sound effects';
      sfxToggleBtn.setAttribute('aria-label', label);
      sfxToggleBtn.setAttribute('title', label);
      if (sfxEnabled) playSfx('open');
      showToast(sfxEnabled ? 'Sound effects enabled (click buttons or stars!)' : 'UI sound effects muted');
    });
  }

  // --- Color Scheme Theme Toggle ---
  const colorSchemeMeta = document.querySelector('meta[name="color-scheme"]');
  const themeToggleBtn = document.getElementById('theme-toggle');

  const getStoredScheme = () => {
    try {
      const value = localStorage.getItem('color-scheme');
      return value === 'light' || value === 'dark' ? value : null;
    } catch {
      return null;
    }
  };

  const setStoredScheme = (value) => {
    try {
      if (value === 'light' || value === 'dark') {
        localStorage.setItem('color-scheme', value);
      } else {
        localStorage.removeItem('color-scheme');
      }
    } catch {
      // Ignore restricted storage environments
    }
  };

  const getEffectiveTheme = () => {
    const metaContent = colorSchemeMeta ? colorSchemeMeta.content : 'light dark';
    if (metaContent === 'dark') return 'dark';
    if (metaContent === 'light') return 'light';
    return darkSchemeQuery.matches ? 'dark' : 'light';
  };

  const applyMetaScheme = (storedValue) => {
    if (!colorSchemeMeta) return;
    colorSchemeMeta.content = storedValue ?? 'light dark';
    if (starfieldController) {
      starfieldController.updatePalette(getEffectiveTheme());
    }
  };

  const toggleTheme = () => {
    if (!colorSchemeMeta) return;
    const currentRendered = getEffectiveTheme();
    const targetScheme = currentRendered === 'dark' ? 'light' : 'dark';
    const systemScheme = darkSchemeQuery.matches ? 'dark' : 'light';

    if (targetScheme !== systemScheme) {
      setStoredScheme(targetScheme);
      applyMetaScheme(targetScheme);
    } else {
      setStoredScheme(null);
      applyMetaScheme(null);
    }
    playSfx('click');
    showToast(`Theme switched to ${targetScheme} mode`);
  };

  if (themeToggleBtn) {
    themeToggleBtn.addEventListener('click', toggleTheme);
  }

  window.addEventListener('storage', (event) => {
    if (event.key === 'color-scheme') {
      applyMetaScheme(getStoredScheme());
    }
  });

  darkSchemeQuery.addEventListener('change', () => {
    if (starfieldController) {
      starfieldController.updatePalette(getEffectiveTheme());
    }
  });

  // --- Motion Pause / Play Control (WCAG 2.2.2) ---
  const motionToggleBtn = document.getElementById('motion-toggle');

  const syncMotionState = () => {
    root.classList.toggle('motion-paused', isMotionPaused);

    if (motionToggleBtn) {
      const label = isMotionPaused
        ? 'Play background animations'
        : 'Pause background animations';
      motionToggleBtn.setAttribute('aria-label', label);
      motionToggleBtn.setAttribute('title', label);
    }

    if (isMotionPaused) {
      document.querySelectorAll('[data-reveal]').forEach((el) => {
        el.classList.add('is-visible');
      });
    }

    if (starfieldController) {
      starfieldController.setPaused(!isMotionAllowed());
    }
  };

  if (motionToggleBtn) {
    motionToggleBtn.addEventListener('click', () => {
      isMotionPaused = !isMotionPaused;
      syncMotionState();
      playSfx('click');
      showToast(isMotionPaused ? 'Background animations paused' : 'Background animations playing');
    });
  }

  reducedMotionQuery.addEventListener('change', () => {
    if (reducedMotionQuery.matches) {
      document.querySelectorAll('[data-reveal]').forEach((el) => {
        el.classList.add('is-visible');
      });
    }
    if (starfieldController) {
      starfieldController.setPaused(!isMotionAllowed());
    }
  });

  // --- 3D Z-Depth Starfield, Scroll Warp, Gravity Wells & Click Sparks ---
  const initStarfield = () => {
    const canvas = document.getElementById('starfield-canvas');
    if (!canvas) return null;

    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);
    let stars = [];
    let shootingStars = [];
    let shockwaves = [];
    let clickSparks = [];
    let rafId = null;
    let paused = !isMotionAllowed();
    let lastTime = 0;
    let nextShootingTime = 2400;
    let themeMode = getEffectiveTheme();
    let lastScrollY = window.scrollY || 0;
    let warpVelocity = 0;
    let physicsMode = 'stars'; // 'stars' | 'warp' | 'vortex' | 'matrix'
    let accentTheme = 'blue';
    let matrixColumns = [];

    const pointer = {
      x: -9999,
      y: -9999,
      active: false,
      isDown: false,
      offsetX: 0,
      offsetY: 0,
      targetOffsetX: 0,
      targetOffsetY: 0,
    };

    const accentPalettes = {
      blue: ['248, 250, 252', '147, 197, 253', '196, 181, 253', '103, 232, 249'],
      violet: ['248, 250, 252', '196, 181, 253', '244, 114, 182', '167, 139, 250'],
      emerald: ['248, 250, 252', '110, 231, 183', '56, 189, 248', '52, 211, 153'],
      amber: ['254, 249, 195', '253, 224, 71', '251, 146, 60', '248, 250, 252'],
      rose: ['255, 228, 230', '251, 113, 133', '196, 181, 253', '248, 250, 252'],
    };

    const palettes = {
      light: {
        starColors: ['37, 99, 235', '79, 70, 229', '14, 116, 144', '51, 65, 85'],
        lineColor: '37, 99, 235',
        shootColor: '37, 99, 235',
        baseAlpha: 0.5,
      },
      dark: {
        starColors: accentPalettes.blue,
        lineColor: '147, 197, 253',
        shootColor: '191, 219, 254',
        baseAlpha: 0.92,
      },
    };

    const createStar = () => {
      const z = 0.18 + Math.random() * 0.82; // 3D depth factor
      const colorSet = palettes[themeMode].starColors;
      return {
        x: Math.random() * width,
        y: Math.random() * height,
        z,
        radius: 0.65 + z * 1.55,
        isSparkle: Math.random() < 0.16,
        twinklePhase: Math.random() * Math.PI * 2,
        twinkleSpeed: 0.7 + Math.random() * 1.8,
        driftX: (Math.random() - 0.5) * (0.06 + z * 0.16),
        driftY: -0.04 - z * 0.14,
        colorIndex: Math.floor(Math.random() * colorSet.length),
      };
    };

    const populateStars = () => {
      const area = width * height;
      const count = Math.min(220, Math.max(85, Math.floor(area / 8500)));
      stars = Array.from({ length: count }, createStar);
      const colCount = Math.max(18, Math.floor(width / 26));
      matrixColumns = Array.from({ length: colCount }, () => Math.random() * height);
    };

    const resizeCanvas = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      populateStars();
      drawFrame(0, true);
    };

    const spawnShootingStar = () => {
      const startX = width * (0.15 + Math.random() * 0.8);
      const startY = height * (0.04 + Math.random() * 0.35);
      const speed = 7.5 + Math.random() * 4.5;
      const angle = Math.PI * 0.72 + (Math.random() - 0.5) * 0.16;

      shootingStars.push({
        x: startX,
        y: startY,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        length: 75 + Math.random() * 60,
        life: 0,
        maxLife: 44 + Math.random() * 18,
      });
    };

    const spawnClickEffects = (cx, cy) => {
      if (paused) return;
      shockwaves.push({ x: cx, y: cy, radius: 6, maxRadius: 96, alpha: 0.55 });
      for (let i = 0; i < 7; i++) {
        const angle = (Math.PI * 2 * i) / 7 + (Math.random() - 0.5) * 0.4;
        const speed = 1.6 + Math.random() * 2.4;
        clickSparks.push({
          x: cx,
          y: cy,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          life: 0,
          maxLife: 24 + Math.random() * 14,
          size: 1.2 + Math.random() * 1.4,
        });
      }
    };

    const drawSparkleStar = (cx, cy, outerR, innerR, color, alpha) => {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const r = i % 2 === 0 ? outerR : innerR;
        const angle = (i * Math.PI) / 4;
        const px = Math.cos(angle) * r;
        const py = Math.sin(angle) * r;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fillStyle = `rgba(${color}, ${alpha})`;
      ctx.fill();
      ctx.restore();
    };

    const drawFrame = (timestamp, staticOnly = false) => {
      ctx.clearRect(0, 0, width, height);

      if (physicsMode === 'matrix' && !staticOnly) {
        const glyphs = '01<>/{}[]#*+=';
        ctx.font = '600 13px "JetBrains Mono", monospace';
        matrixColumns.forEach((yPos, idx) => {
          const xPos = idx * 26 + 10;
          const ch = glyphs[Math.floor(Math.random() * glyphs.length)];
          ctx.fillStyle = themeMode === 'dark' ? 'rgba(52, 211, 153, 0.42)' : 'rgba(16, 185, 129, 0.34)';
          ctx.fillText(ch, xPos, yPos);
          ctx.fillStyle = themeMode === 'dark' ? 'rgba(147, 197, 253, 0.2)' : 'rgba(37, 99, 235, 0.18)';
          ctx.fillText(glyphs[(idx + 3) % glyphs.length], xPos, (yPos - 22 + height) % height);
          matrixColumns[idx] = yPos > height ? 0 : yPos + 3.2 + (idx % 3) * 0.9;
        });
      }

      const palette = palettes[themeMode];
      const scrollY = window.scrollY || 0;
      const scrollDelta = scrollY - lastScrollY;
      lastScrollY = scrollY;

      if (!staticOnly) {
        const modeWarp = physicsMode === 'warp' ? 14 : 0;
        warpVelocity = warpVelocity * 0.88 + Math.max(-18, Math.min(18, scrollDelta * 0.35 + modeWarp)) * 0.25;
        pointer.offsetX += (pointer.targetOffsetX - pointer.offsetX) * 0.055;
        pointer.offsetY += (pointer.targetOffsetY - pointer.offsetY) * 0.055;
      } else {
        warpVelocity = 0;
      }

      const deltaSec = lastTime ? Math.min((timestamp - lastTime) / 1000, 0.05) : 0.016;
      lastTime = timestamp;

      const screenStars = [];

      for (const star of stars) {
        if (!staticOnly) {
          if (physicsMode === 'vortex') {
            const cx = width * 0.5;
            const cy = height * 0.5;
            const dx = star.x - cx;
            const dy = star.y - cy;
            const angle = 0.008 * (0.4 + star.z);
            const cos = Math.cos(angle);
            const sin = Math.sin(angle);
            star.x = cx + dx * cos - dy * sin;
            star.y = cy + dx * sin + dy * cos;
          } else {
            star.x += star.driftX;
            star.y += star.driftY - warpVelocity * 0.14 * star.z;
          }
          star.twinklePhase += star.twinkleSpeed * deltaSec;

          if (star.x < -12) star.x = width + 12;
          if (star.x > width + 12) star.x = -12;
          if (star.y < -12) star.y = height + 12;
          if (star.y > height + 12) star.y = -12;
        }

        const parallaxY = ((star.y - scrollY * (0.03 + star.z * 0.11)) % height + height) % height;
        let drawX = star.x + pointer.offsetX * (0.45 + star.z);
        let drawY = parallaxY + pointer.offsetY * (0.45 + star.z);

        // Cursor gravity well & hold-click swirling vortex
        if (!staticOnly && pointer.active && finePointerQuery.matches) {
          const dx = pointer.x - drawX;
          const dy = pointer.y - drawY;
          const dist = Math.hypot(dx, dy);
          const radiusLimit = pointer.isDown ? 260 : 170;
          if (dist > 8 && dist < radiusLimit) {
            const pull = (1 - dist / radiusLimit) * (pointer.isDown ? 24 : 6.5) * star.z;
            drawX += (dx / dist) * pull;
            drawY += (dy / dist) * pull;
            if (pointer.isDown) {
              drawX += (-dy / dist) * pull * 0.85;
              drawY += (dx / dist) * pull * 0.85;
            }
          }
        }

        const twinkle = staticOnly
          ? 0.72
          : 0.45 + 0.55 * (0.5 + 0.5 * Math.sin(star.twinklePhase));
        const alpha = (palette.baseAlpha * (0.32 + star.z * 0.68) * twinkle).toFixed(3);
        const rgb = palette.starColors[star.colorIndex % palette.starColors.length];

        const warpStretch = Math.abs(warpVelocity) * star.z * 1.15;
        if (!staticOnly && warpStretch > 1.8) {
          ctx.beginPath();
          ctx.moveTo(drawX, drawY);
          ctx.lineTo(drawX, drawY + Math.sign(warpVelocity) * Math.min(26, warpStretch));
          ctx.strokeStyle = `rgba(${rgb}, ${alpha})`;
          ctx.lineWidth = star.radius * 0.9;
          ctx.stroke();
        } else if (star.isSparkle && star.radius > 1.35) {
          ctx.beginPath();
          ctx.arc(drawX, drawY, star.radius * 3.8, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(${rgb}, ${(Number(alpha) * 0.14).toFixed(3)})`;
          ctx.fill();
          drawSparkleStar(drawX, drawY, star.radius * 2.25, star.radius * 0.58, rgb, alpha);
        } else {
          ctx.beginPath();
          ctx.arc(drawX, drawY, star.radius, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(${rgb}, ${alpha})`;
          ctx.fill();
        }

        screenStars.push({ x: drawX, y: drawY, z: star.z });
      }

      // Cursor constellation connections
      if (pointer.active && finePointerQuery.matches) {
        const maxCursorDist = 165;
        const nearCursor = [];

        for (const pt of screenStars) {
          const dist = Math.hypot(pt.x - pointer.x, pt.y - pointer.y);
          if (dist < maxCursorDist) {
            nearCursor.push({ ...pt, dist });
          }
        }

        ctx.lineWidth = 0.85;
        for (let i = 0; i < nearCursor.length; i++) {
          const a = nearCursor[i];
          const cursorAlpha = ((1 - a.dist / maxCursorDist) * (themeMode === 'dark' ? 0.36 : 0.25)).toFixed(3);
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(pointer.x, pointer.y);
          ctx.strokeStyle = `rgba(${palette.lineColor}, ${cursorAlpha})`;
          ctx.stroke();

          for (let j = i + 1; j < nearCursor.length; j++) {
            const b = nearCursor[j];
            const pairDist = Math.hypot(a.x - b.x, a.y - b.y);
            if (pairDist < 115) {
              const pairAlpha = ((1 - pairDist / 115) * (themeMode === 'dark' ? 0.28 : 0.18)).toFixed(3);
              ctx.beginPath();
              ctx.moveTo(a.x, a.y);
              ctx.lineTo(b.x, b.y);
              ctx.strokeStyle = `rgba(${palette.lineColor}, ${pairAlpha})`;
              ctx.stroke();
            }
          }
        }
      }

      if (!staticOnly) {
        if (timestamp > nextShootingTime) {
          spawnShootingStar();
          nextShootingTime = timestamp + 4000 + Math.random() * 5000;
        }

        for (let i = shootingStars.length - 1; i >= 0; i--) {
          const s = shootingStars[i];
          s.x += s.vx;
          s.y += s.vy;
          s.life += 1;

          const progress = s.life / s.maxLife;
          const fade = Math.sin(progress * Math.PI);
          const mag = Math.hypot(s.vx, s.vy);
          const tailX = s.x - (s.vx / mag) * s.length;
          const tailY = s.y - (s.vy / mag) * s.length;

          const grad = ctx.createLinearGradient(s.x, s.y, tailX, tailY);
          grad.addColorStop(0, `rgba(${palette.shootColor}, ${(fade * 0.85).toFixed(3)})`);
          grad.addColorStop(1, `rgba(${palette.shootColor}, 0)`);

          ctx.beginPath();
          ctx.moveTo(s.x, s.y);
          ctx.lineTo(tailX, tailY);
          ctx.strokeStyle = grad;
          ctx.lineWidth = 1.65;
          ctx.stroke();

          if (s.life >= s.maxLife) shootingStars.splice(i, 1);
        }

        // Click shockwaves
        for (let i = shockwaves.length - 1; i >= 0; i--) {
          const w = shockwaves[i];
          w.radius += 3.2;
          w.alpha *= 0.92;
          ctx.beginPath();
          ctx.arc(w.x, w.y, w.radius, 0, Math.PI * 2);
          ctx.strokeStyle = `rgba(${palette.lineColor}, ${w.alpha.toFixed(3)})`;
          ctx.lineWidth = 1.25;
          ctx.stroke();
          if (w.radius >= w.maxRadius || w.alpha < 0.02) shockwaves.splice(i, 1);
        }

        // Click star sparks
        for (let i = clickSparks.length - 1; i >= 0; i--) {
          const sp = clickSparks[i];
          sp.x += sp.vx;
          sp.y += sp.vy;
          sp.vx *= 0.95;
          sp.vy *= 0.95;
          sp.life += 1;
          const alpha = (1 - sp.life / sp.maxLife) * 0.85;
          drawSparkleStar(sp.x, sp.y, sp.size * 2, sp.size * 0.55, palette.shootColor, alpha.toFixed(3));
          if (sp.life >= sp.maxLife) clickSparks.splice(i, 1);
        }
      }
    };

    const tick = (timestamp) => {
      if (paused || document.hidden) {
        rafId = null;
        return;
      }
      drawFrame(timestamp, false);
      rafId = window.requestAnimationFrame(tick);
    };

    const start = () => {
      if (!paused && !document.hidden && rafId === null) {
        lastTime = 0;
        rafId = window.requestAnimationFrame(tick);
      }
    };

    const stop = () => {
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
        rafId = null;
      }
    };

    window.addEventListener('pointermove', (e) => {
      pointer.x = e.clientX;
      pointer.y = e.clientY;
      pointer.active = true;
      pointer.targetOffsetX = ((e.clientX / Math.max(width, 1)) - 0.5) * -16;
      pointer.targetOffsetY = ((e.clientY / Math.max(height, 1)) - 0.5) * -16;
    }, { passive: true });

    window.addEventListener('pointerleave', () => {
      pointer.active = false;
      pointer.targetOffsetX = 0;
      pointer.targetOffsetY = 0;
    });

    window.addEventListener('pointerdown', (e) => {
      if (e.button === 0) {
        pointer.isDown = true;
        spawnClickEffects(e.clientX, e.clientY);
        if (!e.target.closest('button, a, input')) {
          playSfx('spark');
        }
      }
    }, { passive: true });

    window.addEventListener('pointerup', () => {
      pointer.isDown = false;
    }, { passive: true });

    window.addEventListener('pointercancel', () => {
      pointer.isDown = false;
    });

    window.addEventListener('dblclick', (e) => {
      if (!paused && !e.target.closest('button, a, input, dialog')) {
        for (let i = 0; i < 4; i++) {
          setTimeout(spawnShootingStar, i * 110);
        }
        playSfx('spark');
      }
    });

    let resizeTimer = null;
    window.addEventListener('resize', () => {
      if (resizeTimer) clearTimeout(resizeTimer);
      resizeTimer = setTimeout(resizeCanvas, 150);
    }, { passive: true });

    document.addEventListener('visibilitychange', () => {
      if (document.hidden) stop();
      else start();
    });

    resizeCanvas();
    if (!paused) start();

    return {
      updatePalette(newTheme) {
        themeMode = newTheme;
        if (paused) drawFrame(0, true);
      },
      setAccent(accentKey) {
        accentTheme = accentPalettes[accentKey] ? accentKey : 'blue';
        palettes.dark.starColors = accentPalettes[accentTheme];
        const lineMap = {
          blue: '147, 197, 253',
          violet: '196, 181, 253',
          emerald: '110, 231, 183',
          amber: '253, 224, 71',
          rose: '251, 113, 133',
        };
        palettes.dark.lineColor = lineMap[accentTheme];
        palettes.dark.shootColor = lineMap[accentTheme];
        if (paused) drawFrame(0, true);
      },
    setMode(newMode) {
        physicsMode = ['stars', 'warp', 'vortex', 'matrix'].includes(newMode) ? newMode : 'stars';
        document.querySelectorAll('[data-fx-mode]').forEach((b) => {
          b.classList.toggle('active', b.getAttribute('data-fx-mode') === physicsMode);
        });
        if (paused) drawFrame(0, true);
      },
      triggerSupernova() {
        if (paused) return;
        const cx = width * 0.5;
        const cy = height * 0.45;
        shockwaves.push({ x: cx, y: cy, radius: 10, maxRadius: Math.min(width, height) * 0.45, alpha: 0.7 });
        shockwaves.push({ x: cx, y: cy, radius: 2, maxRadius: Math.min(width, height) * 0.28, alpha: 0.5 });
        for (let i = 0; i < 54; i++) {
          const angle = (Math.PI * 2 * i) / 54 + (Math.random() - 0.5) * 0.2;
          const speed = 2.4 + Math.random() * 5.8;
          clickSparks.push({
            x: cx,
            y: cy,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed,
            life: 0,
            maxLife: 42 + Math.random() * 24,
            size: 1.5 + Math.random() * 2.2,
          });
        }
        for (let i = 0; i < 3; i++) spawnShootingStar();
      },
      setPaused(shouldPause) {
        paused = shouldPause;
        if (paused) {
          stop();
          shootingStars = [];
          shockwaves = [];
          clickSparks = [];
          drawFrame(0, true);
        } else {
          start();
        }
      },
    };
  };

  starfieldController = initStarfield();

  // --- 3D Hero Wireframe Icosahedron Hologram & Layered Parallax ---
  const initHeroHolo = () => {
    const holoCanvas = document.getElementById('hero-holo-canvas');
    const stageEl = document.getElementById('hero-parallax-stage');
    if (!holoCanvas) return;
    const ctx = holoCanvas.getContext('2d');
    if (!ctx) return;

    const phi = (1 + Math.sqrt(5)) / 2;
    const rawVerts = [
      [-1, phi, 0], [1, phi, 0], [-1, -phi, 0], [1, -phi, 0],
      [0, -1, phi], [0, 1, phi], [0, -1, -phi], [0, 1, -phi],
      [phi, 0, -1], [phi, 0, 1], [-phi, 0, -1], [-phi, 0, 1],
    ];
    const verts = rawVerts.map(([x, y, z]) => {
      const len = Math.hypot(x, y, z);
      return [x / len, y / len, z / len];
    });

    const edges = [];
    for (let i = 0; i < verts.length; i++) {
      for (let j = i + 1; j < verts.length; j++) {
        const d = Math.hypot(
          verts[i][0] - verts[j][0],
          verts[i][1] - verts[j][1],
          verts[i][2] - verts[j][2]
        );
        if (d < 1.15) edges.push([i, j]);
      }
    }

    let angleX = 0.4;
    let angleY = 0.2;
    let velX = 0.005;
    let velY = 0.008;
    let rafId = null;
    let inView = true;

    const drawHolo = () => {
      const w = holoCanvas.width;
      const h = holoCanvas.height;
      ctx.clearRect(0, 0, w, h);

      const accentColor = getComputedStyle(holoCanvas).color || '#60a5fa';
      const cosX = Math.cos(angleX);
      const sinX = Math.sin(angleX);
      const cosY = Math.cos(angleY);
      const sinY = Math.sin(angleY);

      const projected = verts.map(([x, y, z]) => {
        const y1 = y * cosX - z * sinX;
        const z1 = y * sinX + z * cosX;
        const x2 = x * cosY + z1 * sinY;
        const z2 = -x * sinY + z1 * cosY;
        const scale = 178 / (2.5 - z2 * 0.45);
        return {
          sx: w * 0.5 + x2 * scale * 2.1,
          sy: h * 0.5 + y1 * scale * 2.1,
          z: z2,
        };
      });

      ctx.lineWidth = 1.15;
      edges.forEach(([i, j]) => {
        const a = projected[i];
        const b = projected[j];
        const depthAlpha = Math.max(0.12, Math.min(0.55, 0.32 + ((a.z + b.z) * 0.14)));
        ctx.strokeStyle = accentColor;
        ctx.globalAlpha = depthAlpha;
        ctx.beginPath();
        ctx.moveTo(a.sx, a.sy);
        ctx.lineTo(b.sx, b.sy);
        ctx.stroke();
      });

      projected.forEach((p) => {
        ctx.fillStyle = accentColor;
        ctx.globalAlpha = Math.max(0.2, Math.min(0.85, 0.5 + p.z * 0.28));
        ctx.beginPath();
        ctx.arc(p.sx, p.sy, p.z > 0 ? 2.6 : 1.7, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.globalAlpha = 1;
    };

    const loop = () => {
      if (!isMotionAllowed() || !inView || document.hidden) {
        rafId = null;
        return;
      }
      angleX += velX;
      angleY += velY;
      velX *= 0.985;
      velY *= 0.985;
      velX = Math.max(0.004, velX);
      velY = Math.max(0.007, velY);
      drawHolo();
      rafId = window.requestAnimationFrame(loop);
    };

    if (stageEl && finePointerQuery.matches) {
      stageEl.addEventListener('pointermove', (e) => {
        if (!isMotionAllowed()) return;
        const r = stageEl.getBoundingClientRect();
        const nx = (e.clientX - r.left) / Math.max(r.width, 1) - 0.5;
        const ny = (e.clientY - r.top) / Math.max(r.height, 1) - 0.5;
        stageEl.style.setProperty('--px', `${(nx * 14).toFixed(2)}px`);
        stageEl.style.setProperty('--py', `${(ny * 14).toFixed(2)}px`);
        velY = 0.01 + nx * 0.03;
        velX = 0.006 + ny * 0.03;
      });

      stageEl.addEventListener('pointerleave', () => {
        stageEl.style.setProperty('--px', '0px');
        stageEl.style.setProperty('--py', '0px');
      });
    }

    if ('IntersectionObserver' in window) {
      new IntersectionObserver((entries) => {
        inView = entries[0]?.isIntersecting ?? true;
        if (inView && isMotionAllowed() && rafId === null) loop();
      }).observe(holoCanvas);
    }

    drawHolo();
    if (isMotionAllowed()) loop();
  };
  initHeroHolo();

  // --- Custom Magnetic Starlight Cursor ---
  const customCursorEl = document.getElementById('custom-cursor');
  if (customCursorEl && finePointerQuery.matches) {
    let cursorX = -100;
    let cursorY = -100;
    let cursorRaf = null;

    const updateCursorPos = () => {
      cursorRaf = null;
      if (!isMotionAllowed()) {
        customCursorEl.classList.remove('is-active');
        return;
      }
      customCursorEl.style.transform = `translate3d(${cursorX}px, ${cursorY}px, 0) translate(-50%, -50%)`;
      customCursorEl.classList.add('is-active');
    };

    window.addEventListener('pointermove', (e) => {
      if (!isMotionAllowed()) return;
      cursorX = e.clientX;
      cursorY = e.clientY;
      const hoveringInteractive = Boolean(e.target.closest('a, button, input, .skill-pill, .constellation-node'));
      customCursorEl.classList.toggle('is-hovering', hoveringInteractive);
      if (!cursorRaf) {
        cursorRaf = window.requestAnimationFrame(updateCursorPos);
      }
    }, { passive: true });

    window.addEventListener('pointerleave', () => {
      customCursorEl.classList.remove('is-active');
    });
  }

  // --- Scroll Progress Indicator Fallback ---
  const scrollProgressEl = document.getElementById('scroll-progress');
  if (scrollProgressEl && !CSS.supports('animation-timeline', 'scroll()')) {
    let progressTicking = false;

    const updateScrollProgress = () => {
      progressTicking = false;
      const scrollable = document.documentElement.scrollHeight - window.innerHeight;
      const ratio = scrollable > 0 ? Math.min(Math.max(window.scrollY / scrollable, 0), 1) : 0;
      scrollProgressEl.style.transform = `scaleX(${ratio})`;
    };

    window.addEventListener('scroll', () => {
      if (!progressTicking) {
        progressTicking = true;
        window.requestAnimationFrame(updateScrollProgress);
      }
    }, { passive: true });

    updateScrollProgress();
  }

  // --- Matrix Text Scramble Helper (Non-Destructive Visual Polish) ---
  const scrambleTimers = new WeakMap();

  const restoreScrambledText = (el) => {
    if (!el) return;
    const activeTimer = scrambleTimers.get(el);
    if (activeTimer) {
      window.clearInterval(activeTimer);
      scrambleTimers.delete(el);
    }
    if (el.dataset.originalText) {
      el.textContent = el.dataset.originalText;
    }
  };

  const scrambleElementText = (el, allowRepeat = false, customGlyphs = '01<>/#*+') => {
    if (!el || !isMotionAllowed()) return;
    if (!allowRepeat && el.dataset.scrambled === 'true') return;
    const original = el.dataset.originalText || el.textContent || '';
    if (!original.trim()) return;
    el.dataset.originalText = original;
    el.dataset.scrambled = 'true';
    restoreScrambledText(el);

    let frame = 0;
    const totalFrames = Math.min(20, Math.max(12, Math.floor(original.length * 1.1)));

    const timer = window.setInterval(() => {
      frame += 1;
      if (frame >= totalFrames || !isMotionAllowed()) {
        el.textContent = original;
        window.clearInterval(timer);
        scrambleTimers.delete(el);
        return;
      }
      const revealCount = Math.floor((frame / totalFrames) * original.length);
      let out = '';
      for (let i = 0; i < original.length; i++) {
        if (i < revealCount || original[i] === ' ') {
          out += original[i];
        } else {
          out += customGlyphs[Math.floor(Math.random() * customGlyphs.length)];
        }
      }
      el.textContent = out;
    }, 28);

    scrambleTimers.set(el, timer);
  };

  // --- Interactive Hero Holographic Name & Kinetic Shine ---
  const heroNameFx = document.getElementById('hero-name-fx');
  if (heroNameFx) {
    heroNameFx.dataset.originalText = heroNameFx.textContent || 'Vansh Agarwal';
    if (finePointerQuery.matches) {
      heroNameFx.addEventListener('pointermove', (e) => {
        if (!isMotionAllowed()) return;
        const rect = heroNameFx.getBoundingClientRect();
        const pct = rect.width > 0 ? ((e.clientX - rect.left) / rect.width) * 100 : 50;
        heroNameFx.style.setProperty('--shine-x', `${Math.min(100, Math.max(0, pct)).toFixed(1)}%`);
      });
      heroNameFx.addEventListener('pointerenter', () => {
        scrambleElementText(heroNameFx, true, '01XYZ#<>+*');
        playSfx('step');
      });
      heroNameFx.addEventListener('pointerleave', () => {
        restoreScrambledText(heroNameFx);
      });
    }
    heroNameFx.addEventListener('click', () => {
      scrambleElementText(heroNameFx, true, '01XYZ#<>+*');
      playSfx('open');
    });
  }

  // --- Brand Logo Hover Cipher (Monospace Span Safe) ---
  const logoNameEl = document.querySelector('.logo-name');
  if (logoNameEl && finePointerQuery.matches) {
    const brandLink = logoNameEl.closest('.brand-logo');
    logoNameEl.dataset.originalText = logoNameEl.textContent || 'Vansh Agarwal';
    brandLink?.addEventListener('pointerenter', () => {
      scrambleElementText(logoNameEl, true, '<>/01*');
    });
    brandLink?.addEventListener('pointerleave', () => {
      restoreScrambledText(logoNameEl);
    });
  }

  // --- Scroll-Triggered Reveal Animations ---
  const revealTargets = document.querySelectorAll('[data-reveal]');
  if (revealTargets.length > 0 && 'IntersectionObserver' in window && isMotionAllowed()) {
    root.classList.add('js-reveal-ready');

    revealObserver = new IntersectionObserver(
      (entries, observer) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            const tagIdx = entry.target.querySelector('.tag-index');
            if (tagIdx) scrambleElementText(tagIdx);
            const termTab = entry.target.querySelector('.terminal-tab.active');
            if (termTab) scrambleElementText(termTab);
            observer.unobserve(entry.target);
          }
        }
      },
      { threshold: 0.12, rootMargin: '0px 0px -36px 0px' }
    );

    revealTargets.forEach((el) => revealObserver.observe(el));
  }

  // --- Animated Stat Counters ---
  const statCounters = document.querySelectorAll('.stat-counter');
  if (statCounters.length > 0 && 'IntersectionObserver' in window) {
    const animateCounter = (el) => {
      const target = Number.parseFloat(el.getAttribute('data-count-to') || '0');
      const decimals = Number.parseInt(el.getAttribute('data-decimals') || '0', 10);

      if (!isMotionAllowed() || Number.isNaN(target)) {
        el.textContent = target.toFixed(decimals);
        return;
      }

      const duration = 900;
      const startTime = performance.now();

      const step = (now) => {
        const progress = Math.min((now - startTime) / duration, 1);
        const eased = 1 - Math.pow(1 - progress, 3);
        el.textContent = (target * eased).toFixed(decimals);
        if (progress < 1) {
          window.requestAnimationFrame(step);
        } else {
          el.textContent = target.toFixed(decimals);
        }
      };

      window.requestAnimationFrame(step);
    };

    const counterObserver = new IntersectionObserver(
      (entries, observer) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            animateCounter(entry.target);
            observer.unobserve(entry.target);
          }
        }
      },
      { threshold: 0.4 }
    );

    statCounters.forEach((el) => counterObserver.observe(el));
  }

  // --- Interactive Card Cursor Spotlight & Subtle 3D Tilt ---
  const interactiveCards = document.querySelectorAll('.interactive-card');
  if (interactiveCards.length > 0 && finePointerQuery.matches) {
    interactiveCards.forEach((card) => {
      let cardRaf = null;
      let latestEvent = null;

      const updateCardEffect = () => {
        cardRaf = null;
        if (!latestEvent) return;

        const rect = card.getBoundingClientRect();
        const x = latestEvent.clientX - rect.left;
        const y = latestEvent.clientY - rect.top;

        card.style.setProperty('--mouse-x', `${x}px`);
        card.style.setProperty('--mouse-y', `${y}px`);

        if (isMotionAllowed() && rect.width > 0 && rect.height > 0) {
          const normX = (x / rect.width) - 0.5;
          const normY = (y / rect.height) - 0.5;
          const maxTilt = card.classList.contains('education-card') ? 1.4 : 2.6;
          card.style.setProperty('--tilt-x', `${(-normY * maxTilt).toFixed(2)}deg`);
          card.style.setProperty('--tilt-y', `${(normX * maxTilt).toFixed(2)}deg`);
        }
      };

      card.addEventListener('pointermove', (e) => {
        latestEvent = e;
        if (!cardRaf) {
          cardRaf = window.requestAnimationFrame(updateCardEffect);
        }
      });

      card.addEventListener('pointerleave', () => {
        if (cardRaf) {
          window.cancelAnimationFrame(cardRaf);
          cardRaf = null;
        }
        latestEvent = null;
        card.style.setProperty('--tilt-x', '0deg');
        card.style.setProperty('--tilt-y', '0deg');
      });
    });
  }

  // --- Magnetic Pull on Primary Buttons ---
  const magneticButtons = document.querySelectorAll('.btn-magnetic');
  if (magneticButtons.length > 0 && finePointerQuery.matches) {
    magneticButtons.forEach((btn) => {
      let magRaf = null;
      let lastPointer = null;

      const updateMagnetic = () => {
        magRaf = null;
        if (!lastPointer || !isMotionAllowed()) return;
        const rect = btn.getBoundingClientRect();
        if (rect.width === 0 || rect.height === 0) return;

        const offsetX = ((lastPointer.clientX - rect.left) / rect.width - 0.5) * 9;
        const offsetY = ((lastPointer.clientY - rect.top) / rect.height - 0.5) * 7;
        btn.style.setProperty('--mag-x', `${offsetX.toFixed(2)}px`);
        btn.style.setProperty('--mag-y', `${offsetY.toFixed(2)}px`);
      };

      btn.addEventListener('pointermove', (e) => {
        if (!isMotionAllowed()) return;
        lastPointer = e;
        if (!magRaf) {
          magRaf = window.requestAnimationFrame(updateMagnetic);
        }
      });

      btn.addEventListener('pointerleave', () => {
        if (magRaf) {
          window.cancelAnimationFrame(magRaf);
          magRaf = null;
        }
        lastPointer = null;
        btn.style.setProperty('--mag-x', '0px');
        btn.style.setProperty('--mag-y', '0px');
      });
    });
  }

  // --- Hero Role Typewriter Effect + Matrix Morph Click ---
  const typedRoleEl = document.getElementById('typed-role');
  if (typedRoleEl) {
    const rolesAttr = typedRoleEl.getAttribute('data-roles') || '';
    const roles = rolesAttr.split('|').map((item) => item.trim()).filter(Boolean);

    if (roles.length > 1) {
      let roleIndex = 0;
      let charIndex = roles[0].length;
      let isDeleting = false;
      let typeTimer = null;
      const cipherGlyphs = '01#<>+*';

      const scheduleStep = (delay) => {
        if (typeTimer) clearTimeout(typeTimer);
        typeTimer = window.setTimeout(runTypewriter, delay);
      };

      const runTypewriter = () => {
        if (!isMotionAllowed()) {
          typedRoleEl.textContent = roles[0];
          scheduleStep(1200);
          return;
        }

        const currentRole = roles[roleIndex];

        if (!isDeleting) {
          if (charIndex < currentRole.length) {
            charIndex += 1;
            const snapshotRoleIdx = roleIndex;
            const snapshotCharIdx = charIndex;
            const prefix = currentRole.slice(0, snapshotCharIdx - 1);
            const targetChar = currentRole[snapshotCharIdx - 1];
            if (targetChar && targetChar !== ' ' && snapshotCharIdx < currentRole.length) {
              typedRoleEl.textContent = `${prefix}${cipherGlyphs[snapshotCharIdx % cipherGlyphs.length]}`;
              window.setTimeout(() => {
                if (!isDeleting && roleIndex === snapshotRoleIdx && isMotionAllowed()) {
                  typedRoleEl.textContent = currentRole.slice(0, snapshotCharIdx);
                }
              }, 24);
            } else {
              typedRoleEl.textContent = currentRole.slice(0, snapshotCharIdx);
            }
            scheduleStep(58);
          } else {
            isDeleting = true;
            scheduleStep(2100);
          }
        } else if (charIndex > 0) {
          charIndex -= 1;
          typedRoleEl.textContent = currentRole.slice(0, charIndex);
          scheduleStep(30);
        } else {
          isDeleting = false;
          roleIndex = (roleIndex + 1) % roles.length;
          scheduleStep(300);
        }
      };

      const cycleNextRole = () => {
        roleIndex = (roleIndex + 1) % roles.length;
        const nextRole = roles[roleIndex];
        charIndex = nextRole.length;
        isDeleting = true;
        typedRoleEl.dataset.originalText = nextRole;
        typedRoleEl.textContent = nextRole;
        scrambleElementText(typedRoleEl, true, '01#<>+*');
        playSfx('pitch', 540 + roleIndex * 90);
        scheduleStep(2600);
      };

      typedRoleEl.addEventListener('click', cycleNextRole);
      typedRoleEl.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          cycleNextRole();
        }
      });

      scheduleStep(2200);

      document.addEventListener('visibilitychange', () => {
        if (document.hidden && typeTimer) {
          clearTimeout(typeTimer);
          typeTimer = null;
        } else if (!document.hidden && !typeTimer) {
          scheduleStep(1000);
        }
      });
    }
  }

  // --- Interactive Skill Constellation Graph & View Switcher ---
  const skillsTabGrid = document.getElementById('skills-tab-grid');
  const skillsTabConstellation = document.getElementById('skills-tab-constellation');
  const skillsGridEl = document.getElementById('skills-grid');
  const skillConstellationEl = document.getElementById('skill-constellation');
  const constellationLinesSvg = document.getElementById('constellation-lines');
  const constellationNodesEl = document.getElementById('constellation-nodes');
  const constellationReadoutEl = document.getElementById('constellation-readout');

  const CONSTELLATION_NODES = [
    { id: 'cpp', label: 'C++', type: 'skill', x: 16, y: 24 },
    { id: 'c', label: 'C Language', type: 'skill', x: 16, y: 68 },
    { id: 'python', label: 'Python', type: 'skill', x: 40, y: 22 },
    { id: 'flask', label: 'Flask', type: 'skill', x: 42, y: 50 },
    { id: 'js', label: 'JavaScript', type: 'skill', x: 40, y: 78 },
    { id: 'react', label: 'React / TS', type: 'skill', x: 64, y: 72 },
    { id: 'sqlite', label: 'SQLite', type: 'skill', x: 62, y: 34 },
    { id: 'dsa', label: 'DSA & Core CS', type: 'skill', x: 24, y: 46 },
    { id: 'p-shield', label: 'OpportunityShield AI', type: 'project', x: 83, y: 22, projectId: 'opportunityshield' },
    { id: 'p-jal', label: 'JalRakshak AI', type: 'project', x: 84, y: 50, projectId: 'jalrakshak' },
    { id: 'p-emotion', label: 'AI Emotion Detection', type: 'project', x: 82, y: 78, projectId: 'emotion' },
    { id: 'p-lib', label: 'Library CLI (C)', type: 'project', x: 14, y: 88, projectId: 'library' },
  ];

  const CONSTELLATION_EDGES = [
    ['cpp', 'dsa'],
    ['dsa', 'c'],
    ['c', 'p-lib'],
    ['python', 'flask'],
    ['flask', 'p-shield'],
    ['flask', 'p-emotion'],
    ['sqlite', 'p-shield'],
    ['sqlite', 'p-emotion'],
    ['js', 'p-shield'],
    ['js', 'react'],
    ['react', 'p-jal'],
    ['python', 'sqlite'],
  ];

  const renderConstellation = () => {
    if (!constellationLinesSvg || !constellationNodesEl) return;

    const svgNS = 'http://www.w3.org/2000/svg';
    const nodeMap = new Map(CONSTELLATION_NODES.map((n) => [n.id, n]));
    const edgeEls = [];

    constellationLinesSvg.replaceChildren();
    constellationNodesEl.replaceChildren();

    CONSTELLATION_EDGES.forEach(([fromId, toId]) => {
      const a = nodeMap.get(fromId);
      const b = nodeMap.get(toId);
      if (!a || !b) return;
      const line = document.createElementNS(svgNS, 'line');
      line.setAttribute('x1', String((a.x / 100) * 800));
      line.setAttribute('y1', String((a.y / 100) * 360));
      line.setAttribute('x2', String((b.x / 100) * 800));
      line.setAttribute('y2', String((b.y / 100) * 360));
      line.setAttribute('class', 'constellation-edge');
      line.dataset.from = fromId;
      line.dataset.to = toId;
      constellationLinesSvg.appendChild(line);
      edgeEls.push(line);
    });

    const nodeBtns = [];

    const highlightNode = (activeId) => {
      if (!activeId) {
        nodeBtns.forEach((btn) => btn.classList.remove('is-highlighted', 'is-dimmed'));
        edgeEls.forEach((edge) => edge.classList.remove('is-highlighted', 'is-dimmed'));
        if (constellationReadoutEl) {
          constellationReadoutEl.textContent = 'Select a node to inspect connections';
        }
        return;
      }

      const connected = new Set([activeId]);
      CONSTELLATION_EDGES.forEach(([a, b]) => {
        if (a === activeId) connected.add(b);
        if (b === activeId) connected.add(a);
      });

      nodeBtns.forEach((btn) => {
        const isConn = connected.has(btn.dataset.nodeId);
        btn.classList.toggle('is-highlighted', isConn);
        btn.classList.toggle('is-dimmed', !isConn);
      });

      edgeEls.forEach((edge) => {
        const isConn = edge.dataset.from === activeId || edge.dataset.to === activeId;
        edge.classList.toggle('is-highlighted', isConn);
        edge.classList.toggle('is-dimmed', !isConn);
      });

      if (constellationReadoutEl) {
        const activeNode = nodeMap.get(activeId);
        const relatedNames = [...connected]
          .filter((id) => id !== activeId)
          .map((id) => nodeMap.get(id)?.label)
          .filter(Boolean);
        constellationReadoutEl.textContent = `${activeNode?.label}: ${relatedNames.join(' • ')}`;
      }
    };

    CONSTELLATION_NODES.forEach((node) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `constellation-node${node.type === 'project' ? ' node-project' : ''}`;
      btn.style.left = `${node.x}%`;
      btn.style.top = `${node.y}%`;
      btn.textContent = node.label;
      btn.dataset.nodeId = node.id;

      btn.addEventListener('mouseenter', () => highlightNode(node.id));
      btn.addEventListener('focus', () => highlightNode(node.id));
      btn.addEventListener('click', () => {
        playSfx('click');
        highlightNode(node.id);
        if (node.projectId) {
          openProjectCaseStudy(node.projectId);
        }
      });

      constellationNodesEl.appendChild(btn);
      nodeBtns.push(btn);
    });

    constellationNodesEl.addEventListener('mouseleave', () => highlightNode(null));
  };

  if (skillsTabGrid && skillsTabConstellation && skillsGridEl && skillConstellationEl) {
    renderConstellation();

    const switchSkillsView = (mode) => {
      const showConstellation = mode === 'constellation';
      skillsTabGrid.classList.toggle('active', !showConstellation);
      skillsTabGrid.setAttribute('aria-selected', String(!showConstellation));
      skillsTabConstellation.classList.toggle('active', showConstellation);
      skillsTabConstellation.setAttribute('aria-selected', String(showConstellation));
      skillsGridEl.hidden = showConstellation;
      skillConstellationEl.hidden = !showConstellation;
      playSfx('click');
    };

    skillsTabGrid.addEventListener('click', () => switchSkillsView('grid'));
    skillsTabConstellation.addEventListener('click', () => switchSkillsView('constellation'));
  }

  // --- Top-Layer Dialog Lifecycle Helpers (Exit Animation + Light-Dismiss Fallback) ---
  let supportsDisplayTransition;
  const canTransitionDisplay = () => {
    if (supportsDisplayTransition !== undefined) return supportsDisplayTransition;
    if (!window.CSS?.supports?.('transition-behavior', 'allow-discrete') || !document.body) {
      return false;
    }
    const probe = document.createElement('div');
    probe.style.cssText = 'transition: display 1s allow-discrete !important; display: block;';
    document.body.appendChild(probe);
    getComputedStyle(probe).display;
    probe.style.display = 'none';
    supportsDisplayTransition = getComputedStyle(probe).display === 'block';
    probe.remove();
    return supportsDisplayTransition;
  };

  const supportsTopLayerExit = () => (
    Boolean(window.CSS?.supports?.('overlay', 'auto')) && canTransitionDisplay()
  );

  const closeTopLayer = async (dialog) => {
    if (!dialog || !dialog.open) return;
    if (!supportsTopLayerExit()) {
      dialog.setAttribute('data-closing', '');
      const animations = dialog.getAnimations({ subtree: true });
      if (animations.length > 0) {
        await Promise.race([
          Promise.allSettled(animations.map((a) => a.finished)),
          new Promise((resolve) => setTimeout(resolve, 400)),
        ]);
      }
      if (!dialog.hasAttribute('data-closing')) return;
      dialog.removeAttribute('data-closing');
    }
    dialog.close();
  };

  const wireDialog = (dialog) => {
    if (!dialog) return;

    dialog.addEventListener('cancel', (event) => {
      event.preventDefault();
      closeTopLayer(dialog);
    });

    dialog.addEventListener('close', () => {
      dialog.removeAttribute('data-closing');
      dialog.returnValue = '';
    });

    dialog.querySelectorAll('form[method="dialog"]').forEach((form) => {
      form.addEventListener('submit', (event) => {
        event.preventDefault();
        closeTopLayer(dialog);
      });
    });

    dialog.querySelectorAll('.dialog-close-btn').forEach((btn) => {
      if (!btn.closest('form[method="dialog"]')) {
        btn.addEventListener('click', () => closeTopLayer(dialog));
      }
    });

    if (!('closedBy' in HTMLDialogElement.prototype)) {
      let pressedOutside = false;
      const isOutside = (e) => {
        const r = dialog.getBoundingClientRect();
        return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
      };
      dialog.addEventListener('pointerdown', (e) => {
        pressedOutside = isOutside(e);
      });
      dialog.addEventListener('pointerup', (e) => {
        if (pressedOutside && isOutside(e)) {
          closeTopLayer(dialog);
        }
      });
    }
  };

  // --- Project Case-Study Modal + Live Interactive Simulators ---
  const PROJECT_CASE_STUDIES = {
    opportunityshield: {
      badge: 'SerpApi India Hackathon 2026',
      title: 'OpportunityShield AI',
      tagline: 'Forensic Opportunity Investigation Platform for Jobseekers',
      summary: 'Investigates suspicious internship and job postings targeting Indian students by orchestrating multi-engine verification searches and computing an explainable heuristic risk score.',
      problem: 'Students frequently encounter fraudulent internship offers demanding advance registration or training fees using lookalike domains and spoofed recruiter identities.',
      approach: 'Built a Python & Flask pipeline integrating SerpApi (Google Search, Google News, Google Jobs) with deterministic entity extraction, typo-domain checks, and SQLite audit persistence.',
      features: [
        'Real-time extraction of recruiter emails, suspicious domains, and fee-demand patterns',
        'Deterministic 0–100 Heuristic Risk Index with transparent mathematical evidence breakdown',
        '7-section explainable investigation dossier persisted in SQLite',
        'Built-in National Cyber Crime Portal & Helpline 1930 safety references',
      ],
      tech: ['Python', 'Flask', 'SerpApi', 'SQLite', 'JavaScript', 'HTML5 / CSS3'],
      github: 'https://github.com/VANSH-AGARWAL-collab/OpportunityShield-AI',
    },
    jalrakshak: {
      badge: 'Urban Flood Resilience Platform',
      title: 'JalRakshak AI (जल रक्षक)',
      tagline: 'Urban Waterlogging Decision Support Platform',
      summary: 'A localized monsoon waterlogging decision-support platform helping commuters inspect street-level flood depth while giving municipal responders a prioritized dewatering triage console.',
      problem: 'During heavy urban monsoons, commuters lack hyper-local water depth visibility and municipal teams need structured prioritization to dispatch dewatering pumps effectively.',
      approach: 'Engineered a React 19 + TypeScript frontend paired with Leaflet / OpenStreetMap visualization, a Node.js REST API, and an explainable risk scoring model combining depth, corroboration, and time decay.',
      features: [
        'Indian depth-scale reporting (ankle, knee, waist, submerged) with resilient card fallback',
        'Explainable risk calculation weighting water depth, severity, corroboration, and time decay',
        'Interactive Leaflet / OpenStreetMap incident pins for urban corridors',
        'Passkey-protected municipal triage console to dispatch crews and mark clearance',
      ],
      tech: ['React 19', 'TypeScript', 'Tailwind CSS', 'Leaflet / OSM', 'Node.js', 'REST API'],
      github: 'https://github.com/VANSH-AGARWAL-collab/JalRakshak-AI',
    },
    emotion: {
      badge: 'NLP & Machine Learning',
      title: 'AI Emotion Detection',
      tagline: 'NLP Text Classification Web Application',
      summary: 'A Python and Flask web application leveraging Hugging Face text-classification pipelines to classify emotional states from natural language input with confidence scores.',
      problem: 'Making transformer-based sentiment/emotion inference accessible through a clean, persistent web interface with decoupled inference endpoints.',
      approach: 'Structured clean Flask REST endpoints connecting a Hugging Face classification pipeline to a responsive HTML5/CSS3 frontend backed by SQLite history logging.',
      features: [
        'Natural language processing with a Hugging Face text-classification pipeline',
        'Real-time emotion labels paired with confidence percentage breakdown',
        'Persistent SQLite history log tracking past classification submissions',
        'Decoupled REST endpoints separating model inference from UI presentation',
      ],
      tech: ['Python', 'Flask', 'Hugging Face', 'SQLite / DB', 'HTML5 / CSS3'],
      github: 'https://github.com/VANSH-AGARWAL-collab/ai-emotion-detection',
    },
    todo: {
      badge: 'Vanilla Frontend Web',
      title: 'JavaScript Todo Application',
      tagline: 'Client-Side Task Management Web App',
      summary: 'A zero-dependency personal task manager built with semantic HTML5, CSS3, and ES6+ DOM patterns using localStorage persistence.',
      problem: 'Demonstrating clean state management, keyboard accessibility, and DOM updates without relying on external UI frameworks.',
      approach: 'Implemented modular vanilla JS event delegation, localStorage serialization, and filtered views (All, Active, Completed) with live task counters.',
      features: [
        'Dynamic DOM updates for task creation, completion toggles, and removal',
        'Persistent browser storage via the Web localStorage API',
        'Multi-state task filtering (All, Active, Completed) with real-time counters',
        'Keyboard-accessible controls and minimal responsive styling',
      ],
      tech: ['JavaScript (ES6+)', 'HTML5', 'CSS3', 'Web Storage API'],
      github: 'https://github.com/VANSH-AGARWAL-collab/javascript-todo-app',
    },
    library: {
      badge: 'Systems Programming in C',
      title: 'Library Management System',
      tagline: 'C-Based File Record Management Program',
      summary: 'A menu-driven C console application implementing persistent binary/formatted file I/O and structured record management.',
      problem: 'Managing structured inventory records reliably across sessions in C while guarding against invalid console input and buffer issues.',
      approach: 'Designed fixed record structures (struct) coupled with stdio.h file streams, search-by-ID/title routines, and validated CLI input loops.',
      features: [
        'Persistent record storage using C standard file I/O (stdio.h)',
        'Full CRUD inventory workflow: add, view, search by ID/title, update, and delete',
        'Structured C data modeling with structs and careful memory handling',
        'Menu-driven CLI with input validation to prevent buffer overflows',
      ],
      tech: ['C Language', 'File Handling', 'Data Structures', 'Console CLI'],
      github: 'https://github.com/VANSH-AGARWAL-collab/library-management-system',
    },
  };

  const buildSimulator = (projectId, container) => {
    container.replaceChildren();
    container.hidden = false;

    const header = document.createElement('div');
    header.className = 'sim-header';
    const title = document.createElement('span');
    title.className = 'sim-title';

    const scorePill = document.createElement('span');
    scorePill.className = 'sim-score-pill';

    const meterTrack = document.createElement('div');
    meterTrack.className = 'sim-meter-track';
    const meterFill = document.createElement('div');
    meterFill.className = 'sim-meter-fill';
    meterTrack.appendChild(meterFill);

    const output = document.createElement('p');
    output.className = 'sim-output';

    const controls = document.createElement('div');
    controls.className = 'sim-controls';

    if (projectId === 'opportunityshield') {
      title.textContent = 'Interactive Heuristic Risk Simulator';
      const scenarios = [
        { label: 'Verified SDE Intern', score: 12, note: 'Official careers domain verified via SerpApi + zero advance-fee flags.' },
        { label: 'Typo-Domain Recruiter', score: 68, note: 'Lookalike recruiter email domain + unverified news footprint.' },
        { label: 'Paid Certificate Scam', score: 94, note: 'Advance registration fee detected + free-webmail recruiter -> Helpline 1930 alert.' },
      ];
      header.append(title, scorePill);
      const meterRow = document.createElement('div');
      meterRow.className = 'sim-meter-row';
      meterRow.append(meterTrack);

      const applyScenario = (sc, activeBtn) => {
        controls.querySelectorAll('.sim-chip').forEach((b) => b.classList.remove('active'));
        activeBtn.classList.add('active');
        scorePill.textContent = `Risk Index: ${sc.score} / 100`;
        meterFill.style.width = `${sc.score}%`;
        output.textContent = sc.note;
      };

      scenarios.forEach((sc, idx) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `sim-chip${idx === 1 ? ' active' : ''}`;
        btn.textContent = sc.label;
        btn.addEventListener('click', () => {
          playSfx('step');
          applyScenario(sc, btn);
        });
        controls.appendChild(btn);
        if (idx === 1) applyScenario(sc, btn);
      });

      container.append(header, controls, meterRow, output);
      return;
    }

    if (projectId === 'jalrakshak') {
      title.textContent = 'Live Flood Triage Priority Simulator';
      const depths = [
        { label: 'Ankle', base: 22 },
        { label: 'Knee', base: 48 },
        { label: 'Waist', base: 74 },
        { label: 'Submerged', base: 92 },
      ];
      let selectedDepth = depths[2];
      let reports = 4;

      const slider = document.createElement('input');
      slider.type = 'range';
      slider.min = '1';
      slider.max = '10';
      slider.value = String(reports);
      slider.className = 'sim-range';
      slider.setAttribute('aria-label', 'Corroborating commuter reports');

      const updateTriage = () => {
        const score = Math.min(100, selectedDepth.base + reports * 2);
        scorePill.textContent = `Priority: ${score} / 100`;
        meterFill.style.width = `${score}%`;
        const dispatch = score >= 75 ? 'Immediate Dewatering Pump Dispatch' : score >= 45 ? 'Monitor & Route Advisory' : 'Low Urgency Log';
        output.textContent = `Depth: ${selectedDepth.label} • Corroborations: ${reports} reports → Action: ${dispatch}`;
      };

      depths.forEach((d, idx) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `sim-chip${idx === 2 ? ' active' : ''}`;
        btn.textContent = d.label;
        btn.addEventListener('click', () => {
          controls.querySelectorAll('.sim-chip').forEach((b) => b.classList.remove('active'));
          btn.classList.add('active');
          selectedDepth = d;
          playSfx('step');
          updateTriage();
        });
        controls.appendChild(btn);
      });

      slider.addEventListener('input', () => {
        reports = Number.parseInt(slider.value, 10);
        updateTriage();
      });

      header.append(title, scorePill);
      const meterRow = document.createElement('div');
      meterRow.className = 'sim-meter-row';
      meterRow.append(meterTrack);

      updateTriage();
      container.append(header, controls, slider, meterRow, output);
      return;
    }

    if (projectId === 'emotion') {
      title.textContent = 'Sample NLP Emotion Classifier';
      const samples = [
        { label: '"Shipped our hackathon build!"', emotion: 'Joy / Excitement', conf: 94 },
        { label: '"Need to debug this race condition."', emotion: 'Analytical Focus / Concern', conf: 82 },
        { label: '"Server alerts firing in production!"', emotion: 'Urgency / Fear', conf: 89 },
      ];
      header.append(title, scorePill);
      const meterRow = document.createElement('div');
      meterRow.className = 'sim-meter-row';
      meterRow.append(meterTrack);

      const applySample = (s, btn) => {
        controls.querySelectorAll('.sim-chip').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        scorePill.textContent = `${s.emotion} (${s.conf}%)`;
        meterFill.style.width = `${s.conf}%`;
        output.textContent = `Pipeline Output: Predicted class "${s.emotion}" with ${s.conf}% confidence.`;
      };

      samples.forEach((s, idx) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `sim-chip${idx === 0 ? ' active' : ''}`;
        btn.textContent = s.label;
        btn.addEventListener('click', () => {
          playSfx('step');
          applySample(s, btn);
        });
        controls.appendChild(btn);
        if (idx === 0) applySample(s, btn);
      });

      container.append(header, controls, meterRow, output);
      return;
    }

    if (projectId === 'todo') {
      title.textContent = 'Live Interactive Task Preview';
      const tasks = [
        { text: 'Solve 3 LeetCode Two-Pointer problems', done: true },
        { text: 'Review Flask SQLite schema migrations', done: false },
        { text: 'Push portfolio upgrades to GitHub', done: false },
      ];
      header.append(title, scorePill);

      const renderTasks = () => {
        controls.replaceChildren();
        const doneCount = tasks.filter((t) => t.done).length;
        scorePill.textContent = `${doneCount}/${tasks.length} Completed`;
        tasks.forEach((task) => {
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = `sim-chip${task.done ? ' active' : ''}`;
          btn.textContent = `${task.done ? '✓' : '○'} ${task.text}`;
          btn.addEventListener('click', () => {
            task.done = !task.done;
            playSfx('step');
            renderTasks();
          });
          controls.appendChild(btn);
        });
        output.textContent = 'Click any task pill above to toggle completion state dynamically.';
      };
      renderTasks();
      container.append(header, controls, output);
      return;
    }

    if (projectId === 'library') {
      title.textContent = 'C struct Book Record Lookup';
      const records = [
        { id: 101, title: 'CLRS Algorithms', status: 'Available' },
        { id: 102, title: 'Operating Systems Concepts', status: 'Issued' },
        { id: 103, title: 'The C Programming Language', status: 'Available' },
      ];
      header.append(title, scorePill);
      scorePill.textContent = 'sizeof(struct Book)';

      records.forEach((rec, idx) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `sim-chip${idx === 0 ? ' active' : ''}`;
        btn.textContent = `#${rec.id} ${rec.title}`;
        btn.addEventListener('click', () => {
          controls.querySelectorAll('.sim-chip').forEach((b) => b.classList.remove('active'));
          btn.classList.add('active');
          playSfx('step');
          output.textContent = `Record Found → ID: ${rec.id} | Title: "${rec.title}" | Status: ${rec.status}`;
        });
        controls.appendChild(btn);
      });
      output.textContent = `Record Found → ID: ${records[0].id} | Title: "${records[0].title}" | Status: ${records[0].status}`;
      container.append(header, controls, output);
    }
  };

  const PROJECT_FLOWS = {
    opportunityshield: [
      { stage: '1. Input Parser', detail: 'Extracts company name, recruiter email domain, salary claim, and advance-fee keywords from raw job text.' },
      { stage: '2. SerpApi Orchestrator', detail: 'Queries Google Search, Google News, and Google Jobs concurrently to verify domain registration and news footprint.' },
      { stage: '3. Heuristic Risk Scorer', detail: 'Computes a deterministic 0–100 Risk Index combining typo-domain distance, free-webmail usage, and fee flags.' },
      { stage: '4. SQLite Audit Dossier', detail: 'Persists an explainable 7-section report with National Cyber Crime Portal & Helpline 1930 actions.' },
    ],
    jalrakshak: [
      { stage: '1. Citizen Depth Pin', detail: 'Commuter reports location + Indian depth scale (ankle, knee, waist, submerged) onto Leaflet / OSM map.' },
      { stage: '2. Risk & Decay Engine', detail: 'Weights depth severity, nearby corroborating pins, and time-decay into a deterministic triage score.' },
      { stage: '3. Resilient Fallback Grid', detail: 'Renders high-contrast severity cards alongside map pins for low-bandwidth mobile connections.' },
      { stage: '4. Municipal Console', detail: 'Passkey-authenticated coordinator view prioritizes dewatering pump dispatch and clearance updates.' },
    ],
    emotion: [
      { stage: '1. Text Input', detail: 'Validates natural language text from the responsive Flask web interface.' },
      { stage: '2. Hugging Face Pipeline', detail: 'Runs transformer text-classification inference via clean REST endpoints.' },
      { stage: '3. Confidence Formatter', detail: 'Maps predicted emotion labels and confidence percentages for display.' },
      { stage: '4. SQLite History', detail: 'Stores classified inputs and timestamps for persistent review.' },
    ],
    todo: [
      { stage: '1. Event Delegation', detail: 'Captures task creation, completion toggles, and deletion cleanly in vanilla ES6+.' },
      { stage: '2. State Reducer', detail: 'Updates active/completed filter views and live remaining task counters.' },
      { stage: '3. DOM Reconciliation', detail: 'Updates list items smoothly with accessible keyboard focus states.' },
      { stage: '4. Web localStorage', detail: 'Serializes task state to browser storage across reloads with zero backend.' },
    ],
    library: [
      { stage: '1. Validated CLI Menu', detail: 'Parses menu choices safely in C while preventing input buffer overflows.' },
      { stage: '2. struct Book Model', detail: 'Represents book ID, title, author, and issue status in structured C memory.' },
      { stage: '3. CRUD Search Engine', detail: 'Performs linear scan lookups by ID or title across records for updates and deletes.' },
      { stage: '4. stdio.h File Streams', detail: 'Reads and writes persistent inventory records across console sessions.' },
    ],
  };

  const buildFlowInspector = (projectId, container) => {
    const stages = PROJECT_FLOWS[projectId];
    if (!stages) {
      container.hidden = true;
      return;
    }
    container.replaceChildren();

    const header = document.createElement('div');
    header.className = 'sim-header';
    const title = document.createElement('span');
    title.className = 'sim-title';
    title.textContent = 'Interactive System Data-Flow';
    header.appendChild(title);

    const pipeline = document.createElement('div');
    pipeline.className = 'flow-pipeline';

    const detailBox = document.createElement('p');
    detailBox.className = 'flow-detail-box';

    stages.forEach((item, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `flow-step-btn${idx === 0 ? ' active' : ''}`;
      btn.textContent = item.stage;
      btn.addEventListener('click', () => {
        pipeline.querySelectorAll('.flow-step-btn').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        detailBox.textContent = item.detail;
        playSfx('step');
      });
      pipeline.appendChild(btn);
      if (idx < stages.length - 1) {
        const arrow = document.createElement('span');
        arrow.className = 'arch-arrow';
        arrow.setAttribute('aria-hidden', 'true');
        arrow.textContent = '→';
        pipeline.appendChild(arrow);
      }
    });

    detailBox.textContent = stages[0].detail;
    container.append(header, pipeline, detailBox);
  };

  const projectDialog = document.getElementById('project-dialog');
  const dialogTabSim = document.getElementById('dialog-tab-sim');
  const dialogTabFlow = document.getElementById('dialog-tab-flow');
  const simContainer = document.getElementById('project-dialog-simulator');
  const flowContainer = document.getElementById('project-dialog-flow');
  wireDialog(projectDialog);

  const setDialogInteractiveTab = (mode) => {
    const showFlow = mode === 'flow';
    if (dialogTabSim && dialogTabFlow) {
      dialogTabSim.classList.toggle('active', !showFlow);
      dialogTabSim.setAttribute('aria-selected', String(!showFlow));
      dialogTabFlow.classList.toggle('active', showFlow);
      dialogTabFlow.setAttribute('aria-selected', String(showFlow));
    }
    if (simContainer) simContainer.hidden = showFlow;
    if (flowContainer) flowContainer.hidden = !showFlow;
  };

  dialogTabSim?.addEventListener('click', () => {
    playSfx('click');
    setDialogInteractiveTab('sim');
  });

  dialogTabFlow?.addEventListener('click', () => {
    playSfx('click');
    setDialogInteractiveTab('flow');
  });

  const openProjectCaseStudy = (projectId) => {
    const data = PROJECT_CASE_STUDIES[projectId];
    if (!data || !projectDialog) return;

    document.getElementById('project-dialog-badge').textContent = data.badge;
    document.getElementById('project-dialog-title').textContent = data.title;
    document.getElementById('project-dialog-tagline').textContent = data.tagline;
    document.getElementById('project-dialog-summary').textContent = data.summary;
    document.getElementById('project-dialog-problem').textContent = data.problem;
    document.getElementById('project-dialog-approach').textContent = data.approach;
    document.getElementById('project-dialog-github').setAttribute('href', data.github);

    const featuresContainer = document.getElementById('project-dialog-features');
    const featureNodes = data.features.map((item) => {
      const li = document.createElement('li');
      li.textContent = item;
      return li;
    });
    featuresContainer.replaceChildren(...featureNodes);

    if (simContainer) buildSimulator(projectId, simContainer);
    if (flowContainer) buildFlowInspector(projectId, flowContainer);
    setDialogInteractiveTab('sim');

    const techContainer = document.getElementById('project-dialog-tech');
    const techNodes = data.tech.map((tag) => {
      const span = document.createElement('span');
      span.className = 'tech-tag';
      span.textContent = tag;
      return span;
    });
    techContainer.replaceChildren(...techNodes);

    playSfx('open');
    projectDialog.showModal();
  };

  // --- 3D Flippable Holographic Developer ID Card ---
  const summaryFlipContainer = document.getElementById('summary-flip-container');
  const summaryFront = document.getElementById('summary-front');
  const summaryBack = document.getElementById('summary-back');
  const flipToBackBtn = document.getElementById('flip-to-back-btn');
  const flipToFrontBtn = document.getElementById('flip-to-front-btn');

  const setCardFlipped = (flipped) => {
    if (!summaryFlipContainer || !summaryFront || !summaryBack) return;
    summaryFlipContainer.classList.toggle('is-flipped', flipped);
    summaryFront.inert = flipped;
    summaryBack.inert = !flipped;
    playSfx('click');
    if (flipped) {
      flipToFrontBtn?.focus();
    } else {
      flipToBackBtn?.focus();
    }
  };

  flipToBackBtn?.addEventListener('click', () => setCardFlipped(true));
  flipToFrontBtn?.addEventListener('click', () => setCardFlipped(false));

  document.querySelectorAll('.case-study-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      openProjectCaseStudy(btn.getAttribute('data-project-id'));
    });
  });

  // --- Printable Resume Dialog ---
  const resumeDialog = document.getElementById('resume-dialog');
  const openResumeBtn = document.getElementById('open-resume-btn');
  const printResumeBtn = document.getElementById('print-resume-btn');
  wireDialog(resumeDialog);

  if (openResumeBtn && resumeDialog) {
    openResumeBtn.addEventListener('click', () => {
      playSfx('open');
      resumeDialog.showModal();
    });
  }

  if (printResumeBtn && resumeDialog) {
    printResumeBtn.addEventListener('click', async () => {
      await closeTopLayer(resumeDialog);
      window.print();
    });
  }

  // --- 30-Second Guided Recruiter Tour ---
  const tourBarEl = document.getElementById('tour-bar');
  const tourStartBtn = document.getElementById('tour-start-btn');
  const tourStepBadge = document.getElementById('tour-step-badge');
  const tourTitleEl = document.getElementById('tour-title');
  const tourDescEl = document.getElementById('tour-desc');
  const tourPrevBtn = document.getElementById('tour-prev-btn');
  const tourNextBtn = document.getElementById('tour-next-btn');
  const tourExitBtn = document.getElementById('tour-exit-btn');

  const TOUR_STEPS = [
    {
      selector: '.hero-highlights',
      title: 'Academic Standing & SDE Target',
      desc: 'B.Tech CSE (2025–2029) at Asansol Engineering College with a 9.42 / 10 CGPA targeting SDE internships.',
    },
    {
      selector: '.summary-card',
      title: 'Quick Recruiter Profile',
      desc: 'Primary DSA language C++, core CS fundamentals, and direct links to GitHub and LeetCode.',
    },
    {
      selector: '#projects-grid',
      title: 'Verified Projects & Case Studies',
      desc: '5 authentic builds including OpportunityShield AI and JalRakshak AI—click "Case Study" on any card for live simulators.',
    },
    {
      selector: '.terminal-widget',
      title: 'Interactive Engineering Console',
      desc: 'Inspect C++ DSA templates, run the live Binary Search O(log n) visualizer, or query the mini shell.',
    },
    {
      selector: '#contact .contact-grid',
      title: 'Direct Contact Channels',
      desc: 'One-click email copy, GitHub repositories, LinkedIn, and verified LeetCode profile.',
    },
  ];

  let activeTourIndex = -1;
  let activeSpotlightEl = null;

  const clearTourSpotlight = () => {
    if (activeSpotlightEl) {
      activeSpotlightEl.classList.remove('tour-spotlight-target');
      activeSpotlightEl = null;
    }
  };

  const stopTour = () => {
    clearTourSpotlight();
    activeTourIndex = -1;
    if (tourBarEl) tourBarEl.hidden = true;
  };

  const renderTourStep = (index) => {
    if (!tourBarEl || index < 0 || index >= TOUR_STEPS.length) {
      stopTour();
      return;
    }

    activeTourIndex = index;
    const step = TOUR_STEPS[index];
    clearTourSpotlight();

    const target = document.querySelector(step.selector);
    if (target) {
      target.scrollIntoView({
        behavior: isMotionAllowed() ? 'smooth' : 'auto',
        block: 'center',
      });
      target.classList.add('tour-spotlight-target');
      activeSpotlightEl = target;
    }

    tourStepBadge.textContent = `${index + 1} / ${TOUR_STEPS.length}`;
    tourTitleEl.textContent = step.title;
    tourDescEl.textContent = step.desc;
    tourPrevBtn.disabled = index === 0;
    tourNextBtn.textContent = index === TOUR_STEPS.length - 1 ? 'Finish' : 'Next';
    tourBarEl.hidden = false;
    playSfx('step');
  };

  if (tourStartBtn) {
    tourStartBtn.addEventListener('click', () => {
      renderTourStep(0);
    });
  }

  if (tourPrevBtn) {
    tourPrevBtn.addEventListener('click', () => {
      if (activeTourIndex > 0) renderTourStep(activeTourIndex - 1);
    });
  }

  if (tourNextBtn) {
    tourNextBtn.addEventListener('click', () => {
      if (activeTourIndex < TOUR_STEPS.length - 1) {
        renderTourStep(activeTourIndex + 1);
      } else {
        playSfx('success');
        stopTour();
        showToast('Recruiter tour complete!');
      }
    });
  }

  if (tourExitBtn) {
    tourExitBtn.addEventListener('click', stopTour);
  }

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && activeTourIndex !== -1) {
      stopTour();
    }
  });

  // --- Quick-Jump Command Palette (Ctrl+K / /) ---
  const commandDialog = document.getElementById('command-dialog');
  const cmdPaletteBtn = document.getElementById('cmd-palette-btn');
  const commandSearchInput = document.getElementById('command-search');
  const commandListEl = document.getElementById('command-list');
  wireDialog(commandDialog);

  const jumpToSection = (selector) => {
    const target = document.querySelector(selector);
    if (target) {
      target.scrollIntoView({ behavior: isMotionAllowed() ? 'smooth' : 'auto' });
    }
  };

  const COMMANDS = [
    { label: 'Ask AI About Vansh (Recruiter Q&A)', meta: 'Assistant', run: () => document.getElementById('qa-fab')?.click() },
    { label: 'Start 30-Second Guided Recruiter Tour', meta: 'Tour', run: () => renderTourStep(0) },
    { label: 'Flip Profile Card for Radar DNA', meta: 'About', run: () => { jumpToSection('#about'); setCardFlipped(true); } },
    { label: 'Open Binary Search & Sorting Race Arena', meta: 'Console', run: () => { jumpToSection('#learning'); document.getElementById('tab-viz')?.click(); } },
    { label: 'Open Pathfinder Maze (BFS)', meta: 'Console', run: () => { jumpToSection('#learning'); document.getElementById('tab-viz')?.click(); document.getElementById('viz-mode-bfs')?.click(); } },
    { label: 'Toggle Skill Constellation Graph', meta: 'Skills', run: () => { jumpToSection('#skills'); skillsTabConstellation?.click(); } },
    { label: 'Trigger Supernova Burst!', meta: 'FX', run: () => { starfieldController?.triggerSupernova(); playSfx('success'); showToast('Supernova burst triggered!'); } },
    { label: 'Starfield Mode: Matrix Rain', meta: 'FX', run: () => { starfieldController?.setMode('matrix'); showToast('Starfield mode: Matrix Rain'); } },
    { label: 'Starfield Mode: Hyperdrive Warp', meta: 'FX', run: () => { starfieldController?.setMode('warp'); showToast('Starfield mode: Hyperdrive Warp'); } },
    { label: 'Starfield Mode: Orbital Vortex', meta: 'FX', run: () => { starfieldController?.setMode('vortex'); showToast('Starfield mode: Orbital Vortex'); } },
    { label: 'Starfield Mode: Reset Cosmos', meta: 'FX', run: () => { starfieldController?.setMode('stars'); showToast('Starfield mode: Cosmic Stars'); } },
    { label: 'Text FX: Prism Shimmer (Default)', meta: 'Typography', run: () => setTextFx('prism') },
    { label: 'Text FX: Cyber Glitch Split', meta: 'Typography', run: () => setTextFx('cyber') },
    { label: 'Text FX: Neon Halo Bloom', meta: 'Typography', run: () => setTextFx('neon') },
    { label: 'Text FX: Kinetic Optical Wave', meta: 'Typography', run: () => setTextFx('kinetic') },
    { label: 'Go to Hero / Top', meta: 'Section', run: () => jumpToSection('#hero') },
    { label: 'Go to About Me', meta: '01 // Background', run: () => jumpToSection('#about') },
    { label: 'Go to Technical Skills', meta: '02 // Skills', run: () => jumpToSection('#skills') },
    { label: 'Go to Projects', meta: '03 // Work', run: () => jumpToSection('#projects') },
    { label: 'Go to Education (9.42 CGPA)', meta: '04 // Academics', run: () => jumpToSection('#education') },
    { label: 'Go to Milestones & Engineering Console', meta: '05 // Growth', run: () => jumpToSection('#learning') },
    { label: 'Play Dev Arcade (Space Shooter / Type Racer / 2048)', meta: '06 // Arcade', run: () => jumpToSection('#arcade') },
    { label: 'Go to Contact', meta: '07 // Reach Out', run: () => jumpToSection('#contact') },
    { label: 'Case Study & Simulator: OpportunityShield AI', meta: 'Project', run: () => openProjectCaseStudy('opportunityshield') },
    { label: 'Case Study & Simulator: JalRakshak AI', meta: 'Project', run: () => openProjectCaseStudy('jalrakshak') },
    { label: 'Case Study & Simulator: AI Emotion Detection', meta: 'Project', run: () => openProjectCaseStudy('emotion') },
    { label: 'Toggle Light / Dark Theme', meta: 'Action', run: () => toggleTheme() },
    { label: 'Pause / Play Background Animations', meta: 'Action', run: () => motionToggleBtn?.click() },
    { label: 'Toggle UI Sound Effects', meta: 'Audio', run: () => sfxToggleBtn?.click() },
    { label: 'Open Printable Resume Summary', meta: 'Action', run: () => resumeDialog?.showModal() },
    { label: 'Copy Email Address', meta: 'Clipboard', run: () => document.getElementById('copy-email-btn')?.click() },
    { label: 'Open GitHub Profile', meta: 'External', run: () => window.open('https://github.com/VANSH-AGARWAL-collab', '_blank', 'noopener,noreferrer') },
    { label: 'Open LeetCode Profile', meta: 'External', run: () => window.open('https://leetcode.com/u/VANSH_AGARWAL1234/', '_blank', 'noopener,noreferrer') },
  ];

  let filteredCommands = [...COMMANDS];
  let activeCmdIndex = 0;

  const renderCommandList = () => {
    if (!commandListEl) return;

    if (filteredCommands.length === 0) {
      const emptyLi = document.createElement('li');
      emptyLi.className = 'command-empty';
      emptyLi.textContent = 'No matching commands found.';
      commandListEl.replaceChildren(emptyLi);
      return;
    }

    const items = filteredCommands.map((cmd, idx) => {
      const li = document.createElement('li');
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `command-item-btn${idx === activeCmdIndex ? ' is-active' : ''}`;
      btn.setAttribute('role', 'option');
      btn.setAttribute('aria-selected', idx === activeCmdIndex ? 'true' : 'false');

      const labelSpan = document.createElement('span');
      labelSpan.textContent = cmd.label;

      const metaSpan = document.createElement('span');
      metaSpan.className = 'command-item-meta';
      metaSpan.textContent = cmd.meta;

      btn.append(labelSpan, metaSpan);
      btn.addEventListener('click', async () => {
        playSfx('click');
        await closeTopLayer(commandDialog);
        cmd.run();
      });
      li.appendChild(btn);
      return li;
    });

    commandListEl.replaceChildren(...items);
  };

  const openCommandPalette = () => {
    if (!commandDialog) return;
    filteredCommands = [...COMMANDS];
    activeCmdIndex = 0;
    if (commandSearchInput) commandSearchInput.value = '';
    renderCommandList();
    playSfx('open');
    commandDialog.showModal();
  };

  if (cmdPaletteBtn) {
    cmdPaletteBtn.addEventListener('click', openCommandPalette);
  }

  if (commandSearchInput) {
    commandSearchInput.addEventListener('input', () => {
      const q = commandSearchInput.value.trim().toLowerCase();
      filteredCommands = q
        ? COMMANDS.filter((c) => `${c.label} ${c.meta}`.toLowerCase().includes(q))
        : [...COMMANDS];
      activeCmdIndex = 0;
      renderCommandList();
    });

    commandSearchInput.addEventListener('keydown', async (e) => {
      if (filteredCommands.length === 0) return;

      if (e.key === 'ArrowDown') {
        e.preventDefault();
        activeCmdIndex = (activeCmdIndex + 1) % filteredCommands.length;
        renderCommandList();
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        activeCmdIndex = (activeCmdIndex - 1 + filteredCommands.length) % filteredCommands.length;
        renderCommandList();
      } else if (e.key === 'Enter') {
        e.preventDefault();
        const chosen = filteredCommands[activeCmdIndex];
        if (chosen) {
          playSfx('click');
          await closeTopLayer(commandDialog);
          chosen.run();
        }
      }
    });
  }

  document.addEventListener('keydown', (e) => {
    const tag = document.activeElement?.tagName;
    const isTyping = tag === 'INPUT' || tag === 'TEXTAREA' || document.activeElement?.isContentEditable;

    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      if (commandDialog?.open) closeTopLayer(commandDialog);
      else openCommandPalette();
    } else if (e.key === '/' && !isTyping && !commandDialog?.open) {
      e.preventDefault();
      openCommandPalette();
    }
  });

  // --- Interactive Engineering Console (Tabs, Binary Search Visualizer & Mini Shell) ---
  const terminalTabs = document.querySelectorAll('[data-terminal-tab]');
  const terminalPanels = document.querySelectorAll('.terminal-panel');

  const activateTerminalTab = (tabBtn) => {
    const targetKey = tabBtn.getAttribute('data-terminal-tab');
    terminalTabs.forEach((t) => {
      const active = t === tabBtn;
      t.classList.toggle('active', active);
      t.setAttribute('aria-selected', active ? 'true' : 'false');
    });

    terminalPanels.forEach((panel) => {
      const isMatch = panel.id === `panel-${targetKey}`;
      panel.classList.toggle('active', isMatch);
      panel.hidden = !isMatch;
    });
    playSfx('click');
  };

  terminalTabs.forEach((tab, index) => {
    tab.addEventListener('click', () => activateTerminalTab(tab));
    tab.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
        e.preventDefault();
        const dir = e.key === 'ArrowRight' ? 1 : -1;
        const nextTab = terminalTabs[(index + dir + terminalTabs.length) % terminalTabs.length];
        nextTab.focus();
        activateTerminalTab(nextTab);
      }
    });
  });

  // Binary Search Visualizer
  const VIZ_DATA = [3, 7, 12, 18, 24, 31, 42, 56, 68, 79];
  const vizArrayEl = document.getElementById('viz-array');
  const vizTargetInput = document.getElementById('viz-target');
  const vizStatusEl = document.getElementById('viz-status');
  const vizRunBtn = document.getElementById('viz-run-btn');
  const vizStepBtn = document.getElementById('viz-step-btn');
  const vizResetBtn = document.getElementById('viz-reset-btn');

  if (vizArrayEl && vizTargetInput && vizStatusEl) {
    let left = 0;
    let right = VIZ_DATA.length - 1;
    let mid = -1;
    let foundIdx = -1;
    let steps = 0;
    let finished = false;
    let autoTimer = null;

    const renderVizArray = () => {
      const cells = VIZ_DATA.map((val, idx) => {
        const cell = document.createElement('div');
        const outOfBounds = idx < left || idx > right;
        cell.className = 'viz-cell';
        if (outOfBounds && foundIdx === -1) cell.classList.add('is-out');
        if (idx === mid && foundIdx === -1) cell.classList.add('is-mid');
        if (idx === foundIdx) cell.classList.add('is-found');

        const ptrs = [];
        if (idx === left) ptrs.push('L');
        if (idx === mid) ptrs.push('M');
        if (idx === right) ptrs.push('R');

        const ptrSpan = document.createElement('span');
        ptrSpan.className = 'viz-cell-ptr';
        ptrSpan.textContent = ptrs.join('/');

        const valSpan = document.createElement('span');
        valSpan.className = 'viz-cell-val';
        valSpan.textContent = String(val);

        const idxSpan = document.createElement('span');
        idxSpan.className = 'viz-cell-idx';
        idxSpan.textContent = `[${idx}]`;

        cell.append(ptrSpan, valSpan, idxSpan);
        return cell;
      });
      vizArrayEl.replaceChildren(...cells);
    };

    const resetViz = () => {
      if (autoTimer) {
        clearInterval(autoTimer);
        autoTimer = null;
      }
      left = 0;
      right = VIZ_DATA.length - 1;
      mid = -1;
      foundIdx = -1;
      steps = 0;
      finished = false;
      renderVizArray();
      vizStatusEl.textContent = 'Sorted array ready (N = 10). Press Run or Step to trace left, mid, and right pointers.';
    };

    const stepViz = () => {
      if (finished) return false;
      const target = Number.parseInt(vizTargetInput.value, 10);
      if (Number.isNaN(target)) {
        vizStatusEl.textContent = 'Enter a numeric target value.';
        return false;
      }

      if (left > right) {
        finished = true;
        mid = -1;
        renderVizArray();
        vizStatusEl.textContent = `Target ${target} not found after ${steps} steps (returns -1).`;
        return false;
      }

      mid = left + Math.floor((right - left) / 2);
      steps += 1;
      const midVal = VIZ_DATA[mid];

      if (midVal === target) {
        foundIdx = mid;
        finished = true;
        renderVizArray();
        playSfx('success');
        vizStatusEl.textContent = `Found target ${target} at index ${mid} in ${steps} step${steps === 1 ? '' : 's'} (O(log n))!`;
        return false;
      }

      renderVizArray();
      playSfx('step');
      if (midVal < target) {
        vizStatusEl.textContent = `Step ${steps}: mid[${mid}] = ${midVal} < ${target} → moving left = ${mid + 1}`;
        left = mid + 1;
      } else {
        vizStatusEl.textContent = `Step ${steps}: mid[${mid}] = ${midVal} > ${target} → moving right = ${mid - 1}`;
        right = mid - 1;
      }
      return true;
    };

    vizResetBtn?.addEventListener('click', () => {
      playSfx('click');
      resetViz();
    });

    vizStepBtn?.addEventListener('click', () => {
      if (autoTimer) {
        clearInterval(autoTimer);
        autoTimer = null;
      }
      stepViz();
    });

    vizRunBtn?.addEventListener('click', () => {
      resetViz();
      if (!isMotionAllowed()) {
        while (stepViz()) { /* fast-forward synchronously under reduced motion */ }
        return;
      }
      stepViz();
      autoTimer = window.setInterval(() => {
        if (!stepViz() && autoTimer) {
          clearInterval(autoTimer);
          autoTimer = null;
        }
      }, 650);
    });

    resetViz();
  }

  // Algorithm Visualizer Mode Switcher & Audio-Reactive Sorting Race & BFS Maze
  const vizModeSearchBtn = document.getElementById('viz-mode-search');
  const vizModeSortBtn = document.getElementById('viz-mode-sort');
  const vizModeBfsBtn = document.getElementById('viz-mode-bfs');
  const vizSearchView = document.getElementById('viz-search-view');
  const vizSortView = document.getElementById('viz-sort-view');
  const vizBfsView = document.getElementById('viz-bfs-view');
  const quickBarsEl = document.getElementById('quick-bars');
  const insertionBarsEl = document.getElementById('insertion-bars');
  const quickOpsEl = document.getElementById('quick-ops');
  const insertionOpsEl = document.getElementById('insertion-ops');
  const sortStatusEl = document.getElementById('sort-status');
  const sortRaceBtn = document.getElementById('sort-race-btn');
  const sortShuffleBtn = document.getElementById('sort-shuffle-btn');

  if (vizModeSearchBtn && vizModeSortBtn && vizModeBfsBtn && vizSearchView && vizSortView && vizBfsView) {
    const switchVizMode = (mode) => {
      const modes = [
        { key: 'search', btn: vizModeSearchBtn, panel: vizSearchView },
        { key: 'sort', btn: vizModeSortBtn, panel: vizSortView },
        { key: 'bfs', btn: vizModeBfsBtn, panel: vizBfsView },
      ];
      modes.forEach(({ key, btn, panel }) => {
        const active = key === mode;
        btn.classList.toggle('active', active);
        btn.setAttribute('aria-selected', String(active));
        panel.hidden = !active;
      });
      playSfx('click');
    };

    vizModeSearchBtn.addEventListener('click', () => switchVizMode('search'));
    vizModeSortBtn.addEventListener('click', () => switchVizMode('sort'));
    vizModeBfsBtn.addEventListener('click', () => switchVizMode('bfs'));
  }

  if (quickBarsEl && insertionBarsEl && sortRaceBtn && sortShuffleBtn) {
    let baseSortArr = [];
    let raceTimer = null;

    const makeShuffledArray = () => {
      const vals = [18, 26, 33, 41, 49, 57, 64, 72, 80, 86, 92, 98];
      for (let i = vals.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [vals[i], vals[j]] = [vals[j], vals[i]];
      }
      return vals;
    };

    const renderBars = (container, arr, active = [], allSorted = false) => {
      const bars = arr.map((val, idx) => {
        const div = document.createElement('div');
        div.className = 'sort-bar';
        if (allSorted) div.classList.add('is-sorted');
        else if (active.includes(idx)) div.classList.add('is-active');
        div.style.height = `${val}%`;
        return div;
      });
      container.replaceChildren(...bars);
    };

    const recordQuickSort = (arr) => {
      const a = [...arr];
      const frames = [{ arr: [...a], active: [], ops: 0 }];
      let ops = 0;

      const partition = (lo, hi) => {
        const pivot = a[hi];
        let i = lo - 1;
        for (let j = lo; j < hi; j++) {
          ops += 1;
          frames.push({ arr: [...a], active: [j, hi], ops });
          if (a[j] <= pivot) {
            i += 1;
            [a[i], a[j]] = [a[j], a[i]];
            ops += 1;
            frames.push({ arr: [...a], active: [i, j], ops });
          }
        }
        [a[i + 1], a[hi]] = [a[hi], a[i + 1]];
        ops += 1;
        frames.push({ arr: [...a], active: [i + 1, hi], ops });
        return i + 1;
      };

      const qs = (lo, hi) => {
        if (lo < hi) {
          const p = partition(lo, hi);
          qs(lo, p - 1);
          qs(p + 1, hi);
        }
      };
      qs(0, a.length - 1);
      frames.push({ arr: [...a], active: [], ops, done: true });
      return frames;
    };

    const recordInsertionSort = (arr) => {
      const a = [...arr];
      const frames = [{ arr: [...a], active: [], ops: 0 }];
      let ops = 0;

      for (let i = 1; i < a.length; i++) {
        const key = a[i];
        let j = i - 1;
        while (j >= 0 && a[j] > key) {
          ops += 1;
          a[j + 1] = a[j];
          frames.push({ arr: [...a], active: [j, j + 1], ops });
          j -= 1;
        }
        ops += 1;
        a[j + 1] = key;
        frames.push({ arr: [...a], active: [j + 1], ops });
      }
      frames.push({ arr: [...a], active: [], ops, done: true });
      return frames;
    };

    const resetRace = () => {
      if (raceTimer) {
        clearInterval(raceTimer);
        raceTimer = null;
      }
      baseSortArr = makeShuffledArray();
      renderBars(quickBarsEl, baseSortArr);
      renderBars(insertionBarsEl, baseSortArr);
      if (quickOpsEl) quickOpsEl.textContent = '0 ops';
      if (insertionOpsEl) insertionOpsEl.textContent = '0 ops';
      if (sortStatusEl) sortStatusEl.textContent = 'Shuffled N = 12 array ready. Press Start Race!';
    };

    sortShuffleBtn.addEventListener('click', () => {
      playSfx('click');
      resetRace();
    });

    sortRaceBtn.addEventListener('click', () => {
      if (raceTimer) {
        clearInterval(raceTimer);
        raceTimer = null;
      }
      const qFrames = recordQuickSort(baseSortArr);
      const iFrames = recordInsertionSort(baseSortArr);
      let stepIdx = 0;

      const advanceRace = () => {
        const qf = qFrames[Math.min(stepIdx, qFrames.length - 1)];
        const inf = iFrames[Math.min(stepIdx, iFrames.length - 1)];
        renderBars(quickBarsEl, qf.arr, qf.active, Boolean(qf.done));
        renderBars(insertionBarsEl, inf.arr, inf.active, Boolean(inf.done));
        if (quickOpsEl) quickOpsEl.textContent = `${qf.ops} ops`;
        if (insertionOpsEl) insertionOpsEl.textContent = `${inf.ops} ops`;

        const activeVal = qf.active.length > 0 ? qf.arr[qf.active[0]] : inf.arr[inf.active[0] ?? 0];
        if (!qf.done || !inf.done) {
          playSfx('pitch', 240 + (activeVal || 40) * 5.5);
        }

        if (qf.done && inf.done) {
          clearInterval(raceTimer);
          raceTimer = null;
          playSfx('success');
          if (sortStatusEl) {
            sortStatusEl.textContent = `Race complete! Quick Sort: ${qf.ops} ops vs Insertion Sort: ${inf.ops} ops.`;
          }
          return false;
        }
        stepIdx += 1;
        return true;
      };

      if (!isMotionAllowed()) {
        stepIdx = Math.max(qFrames.length, iFrames.length);
        advanceRace();
        return;
      }

      if (sortStatusEl) sortStatusEl.textContent = 'Racing Quick Sort vs Insertion Sort...';
      raceTimer = window.setInterval(advanceRace, 70);
    });

    resetRace();
  }

  // Mini Interactive Shell
  const shellForm = document.getElementById('shell-form');
  const shellInput = document.getElementById('shell-input');
  const shellOutput = document.getElementById('shell-output');

  const SHELL_RESPONSES = {
    help: 'Commands: whoami, skills, projects, cgpa, github, leetcode, matrix, warp, vortex, reset, clear',
    whoami: 'Vansh Agarwal — B.Tech CSE (Class of 2029) at Asansol Engineering College. Aspiring SDE Intern.',
    skills: 'Languages: C++ (DSA), C, JavaScript, Python | Web: Flask, React, Tailwind CSS, HTML5/CSS3 | DB: SQLite',
    projects: '1) OpportunityShield AI  2) JalRakshak AI  3) AI Emotion Detection  4) JS Todo App  5) C Library Management',
    cgpa: 'Academic Standing: 9.42 / 10.0 CGPA (Asansol Engineering College, 2025–2029)',
    github: 'github.com/VANSH-AGARWAL-collab',
    leetcode: 'leetcode.com/u/VANSH_AGARWAL1234',
  };

  const appendShellLine = (prefix, text, isMuted = false) => {
    if (!shellOutput) return;
    const p = document.createElement('p');
    p.className = 'shell-line';
    if (prefix) {
      const promptSpan = document.createElement('span');
      promptSpan.className = 'shell-prompt';
      promptSpan.textContent = `${prefix} `;
      p.appendChild(promptSpan);
    }
    const textSpan = document.createElement('span');
    if (isMuted) textSpan.className = 'shell-muted';
    textSpan.textContent = text;
    p.appendChild(textSpan);
    shellOutput.appendChild(p);
    shellOutput.scrollTop = shellOutput.scrollHeight;
  };

  const runShellCommand = (rawCmd) => {
    const cmd = rawCmd.trim().toLowerCase();
    if (!cmd || !shellOutput) return;

    if (cmd === 'clear') {
      shellOutput.replaceChildren();
      appendShellLine('vansh@portfolio:~$', 'Console cleared. Type "help" for commands.', true);
      return;
    }

    appendShellLine('vansh@portfolio:~$', cmd, false);

    if (cmd === 'matrix' || cmd === 'warp' || cmd === 'vortex' || cmd === 'reset') {
      const targetMode = cmd === 'reset' ? 'stars' : cmd;
      starfieldController?.setMode(targetMode);
      const labels = {
        stars: 'Cosmic starfield reset to default 3D mode.',
        matrix: 'Matrix Rain overlay activated on background canvas!',
        warp: 'Hyperdrive Warp engaged! Stars are streaking at light speed.',
        vortex: 'Orbital Vortex engaged! Stars are swirling around the galaxy core.',
      };
      appendShellLine('', labels[targetMode], true);
      playSfx('open');
      showToast(labels[targetMode]);
      return;
    }

    const reply = SHELL_RESPONSES[cmd] ?? `Unknown command "${cmd}". Type "help" to see supported commands.`;
    appendShellLine('', reply, true);
    playSfx('step');
  };

  if (shellForm && shellInput) {
    shellForm.addEventListener('submit', (e) => {
      e.preventDefault();
      runShellCommand(shellInput.value);
      shellInput.value = '';
    });
  }

  document.querySelectorAll('[data-shell-cmd]').forEach((chip) => {
    chip.addEventListener('click', () => {
      runShellCommand(chip.getAttribute('data-shell-cmd') || '');
    });
  });

  // --- Header Elevation on Scroll ---
  const header = document.getElementById('navbar');
  const handleScrollHeader = () => {
    if (!header) return;
    header.classList.toggle('scrolled', window.scrollY > 20);
  };
  window.addEventListener('scroll', handleScrollHeader, { passive: true });
  handleScrollHeader();

  // --- Mobile Navigation Menu ---
  const mobileToggle = document.getElementById('mobile-toggle');
  const navMenu = document.getElementById('nav-menu');
  const navLinks = document.querySelectorAll('.nav-link');

  const openMobileMenu = () => {
    mobileToggle.classList.add('active');
    mobileToggle.setAttribute('aria-expanded', 'true');
    mobileToggle.setAttribute('aria-label', 'Close mobile navigation menu');
    navMenu.classList.add('open');
    document.body.style.overflow = 'hidden';
  };

  const closeMobileMenu = () => {
    mobileToggle.classList.remove('active');
    mobileToggle.setAttribute('aria-expanded', 'false');
    mobileToggle.setAttribute('aria-label', 'Open mobile navigation menu');
    navMenu.classList.remove('open');
    document.body.style.overflow = '';
  };

  if (mobileToggle && navMenu) {
    mobileToggle.addEventListener('click', (e) => {
      e.stopPropagation();
      if (navMenu.classList.contains('open')) closeMobileMenu();
      else openMobileMenu();
    });

    navLinks.forEach((link) => {
      link.addEventListener('click', () => {
        playSfx('click');
        if (navMenu.classList.contains('open')) closeMobileMenu();
      });
    });

    document.addEventListener('click', (e) => {
      if (navMenu.classList.contains('open') && !navMenu.contains(e.target) && e.target !== mobileToggle) {
        closeMobileMenu();
      }
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && navMenu.classList.contains('open')) {
        closeMobileMenu();
        mobileToggle.focus();
      }
    });
  }

  // --- Active Nav Link, Section Rail & Section-Aware Aurora ---
  const sections = document.querySelectorAll('section[id]');
  const railDots = document.querySelectorAll('.rail-dot');
  const updateActiveNavLink = () => {
    const scrollY = window.scrollY;

    sections.forEach((current) => {
      const sectionHeight = current.offsetHeight;
      const sectionTop = current.offsetTop - 160;
      const sectionId = current.getAttribute('id');

      if (scrollY > sectionTop && scrollY <= sectionTop + sectionHeight) {
        document.body.dataset.activeSection = sectionId;
        const targetLink = document.querySelector(`.nav-link[href*="${sectionId}"]`);
        if (targetLink) {
          navLinks.forEach((link) => link.classList.remove('active'));
          targetLink.classList.add('active');
        }
        railDots.forEach((dot) => {
          dot.classList.toggle('active', dot.getAttribute('data-rail') === sectionId);
        });
      }
    });
  };
  window.addEventListener('scroll', updateActiveNavLink, { passive: true });
  updateActiveNavLink();

  // --- Project Filtering with Scoped/Document View Transitions ---
  const projectsGridEl = document.getElementById('projects-grid');
  const filterButtons = document.querySelectorAll('.filter-btn');
  const projectCards = document.querySelectorAll('.project-card');
  const activeTechBanner = document.getElementById('active-tech-filter');
  const activeTechNameEl = document.getElementById('active-tech-name');
  const clearTechBtn = document.getElementById('clear-tech-btn');

  let activeCategory = 'all';
  let activeTechTag = '';

  const applyProjectFilters = () => {
    projectCards.forEach((card) => {
      const categories = (card.getAttribute('data-category') || '').split(' ');
      const techs = (card.getAttribute('data-tech') || '').split(',');

      const catMatch = activeCategory === 'all' || categories.includes(activeCategory);
      const techMatch = !activeTechTag || techs.includes(activeTechTag);

      card.classList.remove('filter-pop');
      if (catMatch && techMatch) {
        card.classList.remove('is-hidden');
        card.classList.add('is-visible');
      } else {
        card.classList.add('is-hidden');
      }
    });

    document.querySelectorAll('.tech-tag[data-tech]').forEach((tagBtn) => {
      tagBtn.classList.toggle('is-active', tagBtn.getAttribute('data-tech') === activeTechTag);
    });

    if (activeTechBanner && activeTechNameEl) {
      if (activeTechTag) {
        activeTechNameEl.textContent = activeTechTag;
        activeTechBanner.hidden = false;
      } else {
        activeTechBanner.hidden = true;
      }
    }
  };

  const runFilteredUpdate = () => {
    if (!isMotionAllowed()) {
      applyProjectFilters();
      return;
    }

    if (projectsGridEl && 'startViewTransition' in Element.prototype) {
      const vt = projectsGridEl.startViewTransition(applyProjectFilters);
      vt.ready.catch(() => {});
      return;
    }

    if (typeof document.startViewTransition === 'function') {
      const vt = document.startViewTransition(applyProjectFilters);
      vt.ready.catch(() => {});
      return;
    }

    applyProjectFilters();
    projectCards.forEach((card) => {
      if (!card.classList.contains('is-hidden')) {
        window.requestAnimationFrame(() => card.classList.add('filter-pop'));
      }
    });
  };

  if (filterButtons.length > 0 && projectCards.length > 0) {
    filterButtons.forEach((btn) => {
      btn.addEventListener('click', () => {
        activeCategory = btn.getAttribute('data-filter') || 'all';
        filterButtons.forEach((b) => {
          b.classList.remove('active');
          b.setAttribute('aria-selected', 'false');
        });
        btn.classList.add('active');
        btn.setAttribute('aria-selected', 'true');
        playSfx('click');
        runFilteredUpdate();
      });
    });

    document.querySelectorAll('.tech-tag[data-tech]').forEach((tagBtn) => {
      tagBtn.addEventListener('click', () => {
        const tech = tagBtn.getAttribute('data-tech') || '';
        activeTechTag = activeTechTag === tech ? '' : tech;
        if (activeTechTag) {
          activeCategory = 'all';
          filterButtons.forEach((b) => {
            const isAll = b.getAttribute('data-filter') === 'all';
            b.classList.toggle('active', isAll);
            b.setAttribute('aria-selected', isAll ? 'true' : 'false');
          });
          showToast(`Filtered projects by ${tagBtn.textContent}`);
        }
        playSfx('click');
        runFilteredUpdate();
      });
    });

    if (clearTechBtn) {
      clearTechBtn.addEventListener('click', () => {
        activeTechTag = '';
        playSfx('click');
        runFilteredUpdate();
      });
    }

    projectCards.forEach((card) => {
      card.addEventListener('animationend', (e) => {
        if (e.animationName === 'card-filter-in') {
          card.classList.remove('filter-pop');
        }
      });
    });
  }

  // --- Clipboard Copy Helper ---
  document.querySelectorAll('.copy-btn').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const textToCopy = btn.getAttribute('data-copy');
      if (!textToCopy) return;

      try {
        if (navigator.clipboard && window.isSecureContext) {
          await navigator.clipboard.writeText(textToCopy);
        } else {
          const textArea = document.createElement('textarea');
          textArea.value = textToCopy;
          textArea.style.position = 'fixed';
          textArea.style.left = '-999999px';
          textArea.style.top = '-999999px';
          document.body.appendChild(textArea);
          textArea.focus();
          textArea.select();
          document.execCommand('copy');
          textArea.remove();
        }
        playSfx('success');
        const preview = textToCopy.length > 42 ? 'Snippet copied to clipboard!' : `Copied: ${textToCopy}`;
        showToast(preview);
      } catch {
        showToast('Unable to copy automatically');
      }
    });
  });

  // --- Back to Top Button ---
  const backToTopBtn = document.getElementById('back-to-top');
  if (backToTopBtn) {
    const toggleBackToTop = () => {
      backToTopBtn.classList.toggle('visible', window.scrollY > 400);
    };

    window.addEventListener('scroll', toggleBackToTop, { passive: true });
    toggleBackToTop();

    backToTopBtn.addEventListener('click', () => {
      playSfx('click');
      window.scrollTo({
        top: 0,
        behavior: isMotionAllowed() ? 'smooth' : 'auto',
      });
    });
  }

  // --- Client-Side "Ask About Vansh" Recruiter Q&A Assistant ---
  const qaFab = document.getElementById('qa-fab');
  const qaDialog = document.getElementById('qa-dialog');
  const qaMessagesEl = document.getElementById('qa-messages');
  const qaForm = document.getElementById('qa-form');
  const qaInput = document.getElementById('qa-input');
  wireDialog(qaDialog);

  const answerRecruiterQuestion = (question) => {
    const q = question.toLowerCase();
    if (q.includes('opportunity') || q.includes('scam') || q.includes('serpapi') || q.includes('hackathon')) {
      return 'OpportunityShield AI (built for SerpApi India Hackathon 2026) uses Python, Flask, SerpApi (Search/News/Jobs), and SQLite to parse job posts, detect lookalike typo domains or advance-fee red flags, and output an explainable 0–100 Heuristic Risk Index.';
    }
    if (q.includes('jal') || q.includes('flood') || q.includes('water')) {
      return 'JalRakshak AI is a full-stack monsoon waterlogging decision-support platform built with React 19, TypeScript, Tailwind CSS, Leaflet/OSM, and a Node.js REST API, featuring depth-scale reporting and a passkey-protected municipal pump triage console.';
    }
    if (q.includes('emotion') || q.includes('nlp') || q.includes('hugging')) {
      return 'AI Emotion Detection is a Python and Flask NLP web app integrating a Hugging Face text-classification pipeline with SQLite history tracking and decoupled REST inference endpoints.';
    }
    if (q.includes('c++') || q.includes('dsa') || q.includes('core') || q.includes('leetcode') || q.includes('algorithm')) {
      return 'Vansh practices Data Structures & Algorithms daily in C++ on LeetCode (@VANSH_AGARWAL1234)—covering arrays, strings, two-pointers, stacks, queues, linked lists, and sorting—backed by Core CS coursework in OOP, Operating Systems, and Discrete Math.';
    }
    if (q.includes('cgpa') || q.includes('college') || q.includes('education') || q.includes('degree') || q.includes('2029')) {
      return 'Vansh is pursuing a B.Tech in Computer Science & Engineering at Asansol Engineering College (Class of 2029) with a current CGPA of 9.42 / 10.0.';
    }
    if (q.includes('hire') || q.includes('sde') || q.includes('intern') || q.includes('flipkart') || q.includes('amazon') || q.includes('why')) {
      return 'Vansh combines strong academic rigor (9.42 CGPA) and daily C++ DSA problem-solving with shipped full-stack & AI projects (OpportunityShield AI, JalRakshak AI, AI Emotion Detection, and C Systems File I/O), making him well-prepared to ramp up quickly as an SDE Intern.';
    }
    if (q.includes('contact') || q.includes('github') || q.includes('email')) {
      return 'You can explore his repositories at github.com/VANSH-AGARWAL-collab, problem-solving at leetcode.com/u/VANSH_AGARWAL1234, or use the Contact section for email copy and LinkedIn.';
    }
    return 'Vansh Agarwal (B.Tech CSE 2029, 9.42 CGPA at Asansol Engineering College) focuses on C++/DSA, Python/Flask, React/TypeScript, C systems programming, and AI pipelines. Try asking about OpportunityShield AI, JalRakshak AI, C++/DSA, or SDE internships!';
  };

  const pushQaTurn = (questionText) => {
    const trimmed = questionText.trim();
    if (!trimmed || !qaMessagesEl) return;

    const userMsg = document.createElement('div');
    userMsg.className = 'qa-msg qa-msg-user';
    userMsg.textContent = trimmed;
    qaMessagesEl.appendChild(userMsg);

    const botMsg = document.createElement('div');
    botMsg.className = 'qa-msg qa-msg-bot';
    const fullAnswer = answerRecruiterQuestion(trimmed);
    qaMessagesEl.appendChild(botMsg);
    qaMessagesEl.scrollTop = qaMessagesEl.scrollHeight;

    if (!isMotionAllowed()) {
      botMsg.textContent = fullAnswer;
      playSfx('step');
      return;
    }

    const words = fullAnswer.split(' ');
    let idx = 0;
    const streamTimer = window.setInterval(() => {
      idx += 2;
      botMsg.textContent = words.slice(0, idx).join(' ');
      qaMessagesEl.scrollTop = qaMessagesEl.scrollHeight;
      if (idx >= words.length) {
        window.clearInterval(streamTimer);
        playSfx('open');
      }
    }, 32);
  };

  if (qaFab && qaDialog) {
    qaFab.addEventListener('click', () => {
      playSfx('open');
      qaDialog.showModal();
    });
  }

  document.querySelectorAll('[data-qa-q]').forEach((chip) => {
    chip.addEventListener('click', () => {
      playSfx('click');
      pushQaTurn(chip.getAttribute('data-qa-q') || '');
    });
  });

  if (qaForm && qaInput) {
    qaForm.addEventListener('submit', (e) => {
      e.preventDefault();
      pushQaTurn(qaInput.value);
      qaInput.value = '';
    });
  }

  // --- Interactive BFS Shortest-Path Maze Visualizer ---
  const bfsGridEl = document.getElementById('bfs-grid');
  const bfsRunBtn = document.getElementById('bfs-run-btn');
  const bfsMazeBtn = document.getElementById('bfs-maze-btn');
  const bfsClearBtn = document.getElementById('bfs-clear-btn');
  const bfsStatusEl = document.getElementById('bfs-status');

  if (bfsGridEl && bfsRunBtn && bfsMazeBtn && bfsClearBtn && bfsStatusEl) {
    const COLS = 12;
    const ROWS = 6;
    const START_KEY = '2,1';
    const TARGET_KEY = '9,4';
    const walls = new Set(['4,0', '4,1', '4,2', '4,3', '7,2', '7,3', '7,4', '7,5']);
    let bfsTimer = null;
    const cellEls = new Map();

    const keyOf = (x, y) => `${x},${y}`;

    const clearTraversalMarks = () => {
      if (bfsTimer) {
        clearInterval(bfsTimer);
        bfsTimer = null;
      }
      cellEls.forEach((btn) => btn.classList.remove('is-visited', 'is-path'));
    };

    const renderBfsGrid = () => {
      const nodes = [];
      cellEls.clear();
      for (let y = 0; y < ROWS; y++) {
        for (let x = 0; x < COLS; x++) {
          const k = keyOf(x, y);
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'bfs-cell';
          if (k === START_KEY) {
            btn.classList.add('is-start');
            btn.textContent = 'S';
            btn.setAttribute('aria-label', `Start node at ${x}, ${y}`);
          } else if (k === TARGET_KEY) {
            btn.classList.add('is-target');
            btn.textContent = 'T';
            btn.setAttribute('aria-label', `Target node at ${x}, ${y}`);
          } else {
            if (walls.has(k)) btn.classList.add('is-wall');
            btn.setAttribute('aria-label', `Grid cell ${x}, ${y}`);
            btn.addEventListener('click', () => {
              clearTraversalMarks();
              if (walls.has(k)) walls.delete(k);
              else walls.add(k);
              btn.classList.toggle('is-wall', walls.has(k));
              playSfx('step');
            });
          }
          cellEls.set(k, btn);
          nodes.push(btn);
        }
      }
      bfsGridEl.replaceChildren(...nodes);
    };

    bfsClearBtn.addEventListener('click', () => {
      clearTraversalMarks();
      walls.clear();
      renderBfsGrid();
      bfsStatusEl.textContent = 'Walls cleared. Click cells to draw obstacles or press Find Shortest Path.';
      playSfx('click');
    });

    bfsMazeBtn.addEventListener('click', () => {
      clearTraversalMarks();
      walls.clear();
      for (let y = 0; y < ROWS; y++) {
        for (let x = 0; x < COLS; x++) {
          const k = keyOf(x, y);
          if (k !== START_KEY && k !== TARGET_KEY && Math.random() < 0.28) {
            walls.add(k);
          }
        }
      }
      renderBfsGrid();
      bfsStatusEl.textContent = 'Random obstacle layout generated. Press Find Shortest Path!';
      playSfx('click');
    });

    bfsRunBtn.addEventListener('click', () => {
      clearTraversalMarks();
      const queue = [START_KEY];
      const visited = new Set([START_KEY]);
      const parent = new Map();
      const visitOrder = [];
      let found = false;

      const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
      while (queue.length > 0) {
        const cur = queue.shift();
        if (cur === TARGET_KEY) {
          found = true;
          break;
        }
        if (cur !== START_KEY) visitOrder.push(cur);
        const [cx, cy] = cur.split(',').map(Number);
        for (const [dx, dy] of dirs) {
          const nx = cx + dx;
          const ny = cy + dy;
          if (nx < 0 || nx >= COLS || ny < 0 || ny >= ROWS) continue;
          const nk = keyOf(nx, ny);
          if (visited.has(nk) || walls.has(nk)) continue;
          visited.add(nk);
          parent.set(nk, cur);
          queue.push(nk);
        }
      }

      const path = [];
      if (found) {
        let cur = parent.get(TARGET_KEY);
        while (cur && cur !== START_KEY) {
          path.push(cur);
          cur = parent.get(cur);
        }
        path.reverse();
      }

      if (!isMotionAllowed()) {
        visitOrder.forEach((k) => cellEls.get(k)?.classList.add('is-visited'));
        path.forEach((k) => cellEls.get(k)?.classList.add('is-path'));
        bfsStatusEl.textContent = found
          ? `BFS shortest path found: ${path.length + 1} steps (explored ${visitOrder.length} cells).`
          : `No path found after exploring ${visitOrder.length} cells.`;
        return;
      }

      let vIdx = 0;
      let pIdx = 0;
      bfsStatusEl.textContent = 'Running Breadth-First Search wave...';
      bfsTimer = window.setInterval(() => {
        if (vIdx < visitOrder.length) {
          const k = visitOrder[vIdx++];
          cellEls.get(k)?.classList.add('is-visited');
          if (vIdx % 3 === 0) playSfx('pitch', 320 + vIdx * 8);
        } else if (pIdx < path.length) {
          const k = path[pIdx++];
          cellEls.get(k)?.classList.add('is-path');
          playSfx('pitch', 520 + pIdx * 32);
        } else {
          clearInterval(bfsTimer);
          bfsTimer = null;
          if (found) {
            playSfx('success');
            window.awardPortfolioXp?.(35, 'cosmic-ops');
          }
          bfsStatusEl.textContent = found
            ? `Shortest path found in ${path.length + 1} hops (BFS explored ${visitOrder.length} cells)!`
            : `Target unreachable — ${visitOrder.length} cells explored.`;
        }
      }, 36);
    });

    renderBfsGrid();
  }

  // --- Floating FX Lab Dock (Cosmos Physics & Dynamic Accent Spectrum) ---
  const fxDockToggle = document.getElementById('fx-dock-toggle');
  const fxDockPanel = document.getElementById('fx-dock-panel');
  const fxSupernovaBtn = document.getElementById('fx-supernova-btn');

  if (fxDockToggle && fxDockPanel) {
    fxDockToggle.addEventListener('click', () => {
      const isOpen = !fxDockPanel.hidden;
      fxDockPanel.hidden = isOpen;
      fxDockToggle.setAttribute('aria-expanded', String(!isOpen));
      playSfx(isOpen ? 'click' : 'open');
    });
  }

  document.querySelectorAll('[data-fx-mode]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const mode = btn.getAttribute('data-fx-mode') || 'stars';
      document.querySelectorAll('[data-fx-mode]').forEach((b) => b.classList.toggle('active', b === btn));
      starfieldController?.setMode(mode);
      playSfx('open');
      showToast(`Cosmos physics: ${btn.textContent}`);
    });
  });

  fxSupernovaBtn?.addEventListener('click', () => {
    starfieldController?.triggerSupernova();
    playSfx('success');
    showToast('Supernova burst triggered!');
    window.awardPortfolioXp?.(40, 'cosmic-ops');
  });

  const setTextFx = (fxMode = 'prism') => {
    const valid = ['prism', 'cyber', 'neon', 'kinetic'].includes(fxMode) ? fxMode : 'prism';
    if (valid === 'prism') {
      delete root.dataset.textFx;
    } else {
      root.dataset.textFx = valid;
    }
    document.querySelectorAll('[data-text-fx]').forEach((b) => {
      b.classList.toggle('active', b.getAttribute('data-text-fx') === valid);
    });
    playSfx('open');
    const labels = { prism: 'Prism Shimmer', cyber: 'Cyber Glitch', neon: 'Neon Halo', kinetic: 'Kinetic Wave' };
    showToast(`Text FX: ${labels[valid]}`);
  };

  document.querySelectorAll('[data-text-fx]').forEach((btn) => {
    btn.addEventListener('click', () => {
      setTextFx(btn.getAttribute('data-text-fx') || 'prism');
    });
  });

  document.querySelectorAll('[data-accent]').forEach((swatch) => {
    swatch.addEventListener('click', () => {
      const accent = swatch.getAttribute('data-accent') || 'blue';
      document.querySelectorAll('[data-accent]').forEach((s) => s.classList.toggle('active', s === swatch));
      if (accent === 'blue') {
        delete root.dataset.accent;
      } else {
        root.dataset.accent = accent;
      }
      starfieldController?.setAccent(accent);
      playSfx('open');
      showToast(`Accent spectrum: ${accent}`);
    });
  });

  // =========================================================================
  // Dev Arcade & Persistent XP Engine (Cosmic Bug Blaster + Type Racer + 2048)
  // =========================================================================
  const initDevArcade = () => {
    const xpLevelPill = document.getElementById('xp-level-pill');
    const xpRankTitle = document.getElementById('xp-rank-title');
    const xpNumbers = document.getElementById('xp-numbers');
    const xpTrack = document.getElementById('xp-progress-track');
    const xpFill = document.getElementById('xp-progress-fill');
    const bestBlasterEl = document.getElementById('best-blaster');
    const bestTyperEl = document.getElementById('best-typer');
    const best2048El = document.getElementById('best-2048');

    const RANKS = ['Code Initiate', 'Stack Sprinter', 'Algorithm Ace', 'Systems Architect', 'Cosmic 10x Wizard'];
    const STORAGE_KEY = 'vansh_portfolio_arcade_v1';

    let store = { xp: 0, badges: [], bestBlaster: 0, bestTyper: 0, best2048: 0 };
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) store = { ...store, ...JSON.parse(raw) };
    } catch (_) {}

    const saveStore = () => {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
      } catch (_) {}
    };

    const renderXpHud = () => {
      const level = Math.floor(store.xp / 250) + 1;
      const inLevelXp = store.xp % 250;
      const pct = Math.min(100, Math.round((inLevelXp / 250) * 100));
      const rank = RANKS[Math.min(level - 1, RANKS.length - 1)];

      if (xpLevelPill) xpLevelPill.textContent = `LV ${level}`;
      if (xpRankTitle) xpRankTitle.textContent = rank;
      if (xpNumbers) xpNumbers.textContent = `${inLevelXp} / 250 XP (Total: ${store.xp})`;
      if (xpFill) xpFill.style.width = `${pct}%`;
      if (xpTrack) xpTrack.setAttribute('aria-valuenow', String(pct));
      if (bestBlasterEl) bestBlasterEl.textContent = `Best: ${store.bestBlaster}`;
      if (bestTyperEl) bestTyperEl.textContent = `Best: ${store.bestTyper} WPM`;
      if (best2048El) best2048El.textContent = `Best: ${store.best2048}`;

      document.querySelectorAll('[data-badge]').forEach((b) => {
        const key = b.getAttribute('data-badge');
        b.classList.toggle('is-unlocked', store.badges.includes(key));
      });
    };

    const awardXp = (amount, badgeId = null) => {
      const prevLevel = Math.floor(store.xp / 250) + 1;
      store.xp += Math.max(0, Math.round(amount));
      const nextLevel = Math.floor(store.xp / 250) + 1;
      if (badgeId && !store.badges.includes(badgeId)) {
        store.badges.push(badgeId);
        showToast(`Badge Unlocked: ${badgeId.replace('-', ' ').toUpperCase()}!`);
        playSfx('success');
      } else if (nextLevel > prevLevel) {
        showToast(`Level Up! Reached LV ${nextLevel}: ${RANKS[Math.min(nextLevel - 1, RANKS.length - 1)]}`);
        playSfx('success');
      }
      saveStore();
      renderXpHud();
    };

    window.awardPortfolioXp = awardXp;
    renderXpHud();

    // Arcade Tab Switcher
    const arcadeTabs = document.querySelectorAll('[data-arcade-tab]');
    const arcadePanels = document.querySelectorAll('.arcade-panel');
    let activeArcadeTab = 'blaster';

    arcadeTabs.forEach((tab) => {
      tab.addEventListener('click', () => {
        const target = tab.getAttribute('data-arcade-tab') || 'blaster';
        activeArcadeTab = target;
        arcadeTabs.forEach((t) => {
          const on = t === tab;
          t.classList.toggle('active', on);
          t.setAttribute('aria-selected', on ? 'true' : 'false');
        });
        arcadePanels.forEach((panel) => {
          const match = panel.id === `arcade-panel-${target}`;
          panel.classList.toggle('active', match);
          panel.hidden = !match;
        });
        playSfx('click');
      });
    });

    // --- Game 1: Cosmic Bug Blaster ---
    const canvas = document.getElementById('blaster-canvas');
    const overlay = document.getElementById('blaster-overlay');
    const overlayTitle = document.getElementById('blaster-overlay-title');
    const overlayDesc = document.getElementById('blaster-overlay-desc');
    const startBtn = document.getElementById('blaster-start-btn');
    const pauseBtn = document.getElementById('blaster-pause-btn');
    const empBtn = document.getElementById('blaster-emp-btn');
    const restartBtn = document.getElementById('blaster-restart-btn');
    const scoreEl = document.getElementById('blaster-score');
    const waveEl = document.getElementById('blaster-wave');
    const comboEl = document.getElementById('blaster-combo');
    const livesEl = document.getElementById('blaster-lives');
    const powerEl = document.getElementById('blaster-power');

    if (canvas) {
      const ctx = canvas.getContext('2d');
      const W = canvas.width;
      const H = canvas.height;
      const BUG_LABELS = ['NaN', '404', 'NULL', '500', 'SEGFAULT', 'LEAK'];

      let state = 'idle'; // idle | playing | paused | over
      let rafId = null;
      let lastTs = 0;
      let fireAccum = 0;
      let spawnAccum = 0;
      let playerX = W / 2;
      let keys = { left: false, right: false };
      let bullets = [];
      let enemies = [];
      let drops = [];
      let sparks = [];
      let waveRing = 0;
      let score = 0;
      let wave = 1;
      let kills = 0;
      let empKills = 0;
      let combo = 1;
      let lives = 3;
      let spreadMs = 0;
      let shield = false;
      let doubleXpMs = 0;
      let shakeMs = 0;

      const syncHud = () => {
        if (scoreEl) scoreEl.textContent = String(score);
        if (waveEl) waveEl.textContent = String(wave);
        if (comboEl) comboEl.textContent = `x${combo}`;
        if (livesEl) livesEl.textContent = shield ? `${lives} + Shield` : String(lives);
        if (powerEl) {
          const modes = [];
          if (spreadMs > 0) modes.push('Triple Plasma');
          if (doubleXpMs > 0) modes.push('2x Points');
          powerEl.textContent = `Weapon: ${modes.length ? modes.join(' + ') : 'Laser'}`;
        }
        if (empBtn) {
          const ready = empKills >= 12;
          empBtn.disabled = !ready || state !== 'playing';
          empBtn.textContent = ready ? 'EMP Nova READY! (Space)' : `EMP Nova (${empKills}/12)`;
        }
      };

      const spawnSparks = (x, y, color, count = 12) => {
        for (let i = 0; i < count; i++) {
          const a = Math.random() * Math.PI * 2;
          const sp = 0.08 + Math.random() * 0.24;
          sparks.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 360 + Math.random() * 240, color });
        }
      };

      const spawnEnemy = (isBoss = false) => {
        if (isBoss) {
          enemies.push({
            x: W / 2,
            y: -36,
            w: 112,
            h: 36,
            vy: 0.032 + wave * 0.004,
            vx: 0.08,
            hp: 10 + wave * 2,
            maxHp: 10 + wave * 2,
            label: `O(n!) BOSS W${wave}`,
            boss: true,
          });
          return;
        }
        const label = BUG_LABELS[Math.floor(Math.random() * BUG_LABELS.length)];
        const w = Math.max(54, label.length * 10 + 18);
        enemies.push({
          x: 40 + Math.random() * (W - 80),
          y: -24,
          w,
          h: 26,
          vy: 0.068 + Math.min(0.14, wave * 0.011) + Math.random() * 0.025,
          vx: (Math.random() - 0.5) * 0.035,
          hp: wave >= 4 && Math.random() < 0.3 ? 2 : 1,
          maxHp: 2,
          label,
          boss: false,
        });
      };

      const triggerEmp = () => {
        if (state !== 'playing' || empKills < 12) return;
        empKills = 0;
        waveRing = 18;
        starfieldController?.triggerSupernova();
        playSfx('success');
        let gained = 0;
        enemies = enemies.filter((e) => {
          spawnSparks(e.x, e.y, '#38bdf8', 16);
          if (e.boss) {
            e.hp -= 8;
            gained += 120;
            return e.hp > 0;
          }
          gained += 45 * combo;
          return false;
        });
        score += gained;
        syncHud();
      };

      const resetRun = () => {
        score = 0;
        wave = 1;
        kills = 0;
        empKills = 0;
        combo = 1;
        lives = 3;
        spreadMs = 0;
        shield = false;
        doubleXpMs = 0;
        shakeMs = 0;
        waveRing = 0;
        playerX = W / 2;
        bullets = [];
        enemies = [];
        drops = [];
        sparks = [];
        fireAccum = 0;
        spawnAccum = 400;
        syncHud();
      };

      const endGame = () => {
        state = 'over';
        if (rafId) cancelAnimationFrame(rafId);
        rafId = null;
        const earnedXp = Math.max(15, Math.round(score / 18));
        if (score > store.bestBlaster) store.bestBlaster = score;
        awardXp(earnedXp, score >= 300 ? 'bug-hunter' : null);
        if (overlayTitle) overlayTitle.textContent = `Mission Complete — ${score} pts`;
        if (overlayDesc) overlayDesc.textContent = `Reached Wave ${wave} and earned +${earnedXp} XP. ${score === store.bestBlaster ? 'New Personal Best!' : `Best: ${store.bestBlaster}`}`;
        if (startBtn) startBtn.textContent = 'Play Again';
        if (overlay) overlay.hidden = false;
        syncHud();
      };

      const drawFrame = () => {
        ctx.save();
        if (shakeMs > 0) {
          ctx.translate((Math.random() - 0.5) * 8, (Math.random() - 0.5) * 8);
        }
        ctx.clearRect(0, 0, W, H);

        // Subtle grid floor
        ctx.strokeStyle = 'rgba(96, 165, 250, 0.08)';
        ctx.lineWidth = 1;
        for (let gx = 40; gx < W; gx += 60) {
          ctx.beginPath();
          ctx.moveTo(gx, 0);
          ctx.lineTo(gx, H);
          ctx.stroke();
        }

        // EMP shockwave
        if (waveRing > 0) {
          ctx.strokeStyle = 'rgba(56, 189, 248, 0.75)';
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.arc(playerX, H - 34, waveRing, 0, Math.PI * 2);
          ctx.stroke();
        }

        // Player Ship
        const py = H - 30;
        ctx.fillStyle = shield ? '#34d399' : '#60a5fa';
        ctx.beginPath();
        ctx.moveTo(playerX, py - 18);
        ctx.lineTo(playerX - 18, py + 12);
        ctx.lineTo(playerX, py + 5);
        ctx.lineTo(playerX + 18, py + 12);
        ctx.closePath();
        ctx.fill();

        if (shield) {
          ctx.strokeStyle = 'rgba(52, 211, 153, 0.75)';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(playerX, py - 2, 25, 0, Math.PI * 2);
          ctx.stroke();
        }

        // Bullets
        ctx.fillStyle = spreadMs > 0 ? '#a78bfa' : '#38bdf8';
        bullets.forEach((b) => {
          ctx.fillRect(b.x - 2, b.y - 8, 4, 14);
        });

        // Powerups
        ctx.font = 'bold 12px monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        drops.forEach((d) => {
          ctx.fillStyle = d.kind === 'spread' ? '#8b5cf6' : d.kind === 'shield' ? '#10b981' : '#f59e0b';
          ctx.beginPath();
          ctx.arc(d.x, d.y, 13, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#ffffff';
          ctx.fillText(d.kind === 'spread' ? '3X' : d.kind === 'shield' ? 'SH' : '2X', d.x, d.y + 1);
        });

        // Enemies
        enemies.forEach((e) => {
          ctx.fillStyle = e.boss ? 'rgba(225, 29, 72, 0.92)' : 'rgba(30, 41, 59, 0.92)';
          ctx.strokeStyle = e.boss ? '#fda4af' : '#f43f5e';
          ctx.lineWidth = 1.6;
          ctx.fillRect(e.x - e.w / 2, e.y - e.h / 2, e.w, e.h);
          ctx.strokeRect(e.x - e.w / 2, e.y - e.h / 2, e.w, e.h);
          ctx.fillStyle = '#ffffff';
          ctx.font = e.boss ? 'bold 13px monospace' : 'bold 12px monospace';
          ctx.fillText(e.label, e.x, e.y + 1);
          if (e.boss) {
            ctx.fillStyle = '#10b981';
            ctx.fillRect(e.x - e.w / 2, e.y - e.h / 2 - 7, e.w * (e.hp / e.maxHp), 4);
          }
        });

        // Particles
        sparks.forEach((s) => {
          ctx.globalAlpha = Math.max(0, s.life / 500);
          ctx.fillStyle = s.color;
          ctx.fillRect(s.x, s.y, 3, 3);
        });
        ctx.globalAlpha = 1;
        ctx.restore();
      };

      const tick = (ts) => {
        if (state !== 'playing' || document.hidden || activeArcadeTab !== 'blaster') {
          rafId = null;
          return;
        }
        const dt = Math.min(34, ts - (lastTs || ts));
        lastTs = ts;

        if (keys.left) playerX -= 0.44 * dt;
        if (keys.right) playerX += 0.44 * dt;
        playerX = Math.max(24, Math.min(W - 24, playerX));

        if (spreadMs > 0) spreadMs = Math.max(0, spreadMs - dt);
        if (doubleXpMs > 0) doubleXpMs = Math.max(0, doubleXpMs - dt);
        if (shakeMs > 0) shakeMs = Math.max(0, shakeMs - dt);
        if (waveRing > 0) {
          waveRing += dt * 1.1;
          if (waveRing > W) waveRing = 0;
        }

        // Auto-fire
        fireAccum += dt;
        if (fireAccum >= (spreadMs > 0 ? 150 : 185)) {
          fireAccum = 0;
          bullets.push({ x: playerX, y: H - 46, vx: 0, vy: -0.58 });
          if (spreadMs > 0) {
            bullets.push({ x: playerX - 8, y: H - 42, vx: -0.14, vy: -0.55 });
            bullets.push({ x: playerX + 8, y: H - 42, vx: 0.14, vy: -0.55 });
          }
          playSfx('pitch', 620);
        }

        // Spawn bugs
        spawnAccum -= dt;
        if (spawnAccum <= 0) {
          spawnEnemy(false);
          spawnAccum = Math.max(360, 1080 - wave * 85);
        }

        bullets = bullets.filter((b) => {
          b.x += b.vx * dt;
          b.y += b.vy * dt;
          return b.y > -20;
        });

        drops = drops.filter((d) => {
          d.y += 0.12 * dt;
          if (Math.hypot(d.x - playerX, d.y - (H - 30)) < 26) {
            if (d.kind === 'spread') spreadMs = 8500;
            else if (d.kind === 'shield') shield = true;
            else doubleXpMs = 9000;
            playSfx('open');
            syncHud();
            return false;
          }
          return d.y < H + 20;
        });

        let hitLost = false;
        enemies = enemies.filter((e) => {
          e.x += e.vx * dt;
          e.y += e.vy * dt;
          if (e.x < e.w / 2 + 8 || e.x > W - e.w / 2 - 8) e.vx *= -1;

          // Bullet hits
          for (let i = bullets.length - 1; i >= 0; i--) {
            const b = bullets[i];
            if (Math.abs(b.x - e.x) < e.w / 2 + 4 && Math.abs(b.y - e.y) < e.h / 2 + 8) {
              bullets.splice(i, 1);
              e.hp -= 1;
              if (e.hp <= 0) {
                kills += 1;
                empKills = Math.min(12, empKills + 1);
                combo = Math.min(8, combo + 1);
                const mult = doubleXpMs > 0 ? 2 : 1;
                score += (e.boss ? 250 : 25) * combo * mult;
                spawnSparks(e.x, e.y, e.boss ? '#facc15' : '#f43f5e', e.boss ? 26 : 12);
                playSfx('pitch', 380 + combo * 45);
                if (kills % 14 === 0) {
                  wave += 1;
                  if (wave % 5 === 0) spawnEnemy(true);
                }
                if (Math.random() < 0.13) {
                  const kinds = ['spread', 'shield', '2x'];
                  drops.push({ x: e.x, y: e.y, kind: kinds[Math.floor(Math.random() * kinds.length)] });
                }
                syncHud();
                return false;
              }
            }
          }

          // Reached player or bottom
          if (e.y > H - 24 || (Math.abs(e.x - playerX) < e.w / 2 + 12 && Math.abs(e.y - (H - 30)) < 20)) {
            spawnSparks(e.x, e.y, '#ef4444', 14);
            hitLost = true;
            return false;
          }
          return true;
        });

        if (hitLost) {
          if (shield) {
            shield = false;
            playSfx('step');
          } else {
            lives -= 1;
            combo = 1;
            shakeMs = 180;
            playSfx('pitch', 170);
          }
          syncHud();
          if (lives <= 0) {
            drawFrame();
            endGame();
            return;
          }
        }

        sparks = sparks.filter((s) => {
          s.x += s.vx * dt;
          s.y += s.vy * dt;
          s.life -= dt;
          return s.life > 0;
        });

        drawFrame();
        rafId = requestAnimationFrame(tick);
      };

      const startMission = () => {
        if (state === 'idle' || state === 'over') resetRun();
        state = 'playing';
        if (overlay) overlay.hidden = true;
        lastTs = performance.now();
        syncHud();
        if (rafId) cancelAnimationFrame(rafId);
        rafId = requestAnimationFrame(tick);
      };

      startBtn?.addEventListener('click', startMission);
      restartBtn?.addEventListener('click', () => {
        resetRun();
        startMission();
      });
      empBtn?.addEventListener('click', triggerEmp);
      pauseBtn?.addEventListener('click', () => {
        if (state === 'playing') {
          state = 'paused';
          if (overlayTitle) overlayTitle.textContent = 'Mission Paused';
          if (overlayDesc) overlayDesc.textContent = 'Press Launch Mission or Pause/Resume to continue.';
          if (startBtn) startBtn.textContent = 'Resume Mission';
          if (overlay) overlay.hidden = false;
        } else if (state === 'paused') {
          startMission();
        }
      });

      canvas.addEventListener('pointermove', (e) => {
        if (state !== 'playing') return;
        const r = canvas.getBoundingClientRect();
        if (r.width > 0) playerX = ((e.clientX - r.left) / r.width) * W;
      });
      canvas.addEventListener('keydown', (e) => {
        if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
          keys.left = true;
          e.preventDefault();
        } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
          keys.right = true;
          e.preventDefault();
        } else if (e.key === ' ' && state === 'playing') {
          e.preventDefault();
          triggerEmp();
        }
      });
      canvas.addEventListener('keyup', (e) => {
        if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') keys.left = false;
        if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') keys.right = false;
      });
      drawFrame();
      syncHud();
    }

    // --- Game 2: Code Type Racer ---
    const typerPromptEl = document.getElementById('typer-prompt');
    const typerInputEl = document.getElementById('typer-input');
    const typerWpmEl = document.getElementById('typer-wpm');
    const typerAccEl = document.getElementById('typer-acc');
    const typerStreakEl = document.getElementById('typer-streak');
    const typerTitleEl = document.getElementById('typer-title');
    const typerFillEl = document.getElementById('typer-progress-fill');
    const typerStatusEl = document.getElementById('typer-status');
    const typerResetBtn = document.getElementById('typer-reset-btn');
    const typerNextBtn = document.getElementById('typer-next-btn');

    if (typerPromptEl && typerInputEl) {
      const SNIPPETS = [
        { title: 'Binary Search (C++)', code: 'int mid = left + (right - left) / 2; if (nums[mid] == target) return mid;' },
        { title: 'Two-Sum Hash Map (C++)', code: 'if (seen.count(target - nums[i])) return {seen[target - nums[i]], i};' },
        { title: 'Flask JSON Route (Python)', code: '@app.route("/api/scan", methods=["POST"]) def scan(): return jsonify(ok=True)' },
        { title: 'BFS Queue Pop (C++)', code: 'auto [r, c] = q.front(); q.pop(); for (auto& d : dirs) pushIfValid(r + d[0], c + d[1]);' },
        { title: 'Async Debounce (JavaScript)', code: 'clearTimeout(timer); timer = setTimeout(() => fn(...args), delay);' },
      ];
      let snipIdx = 0;
      let startMs = null;
      let streak = 0;
      let finished = false;
      let charSpans = [];

      const loadSnippet = () => {
        const s = SNIPPETS[snipIdx];
        startMs = null;
        streak = 0;
        finished = false;
        typerInputEl.value = '';
        if (typerTitleEl) typerTitleEl.textContent = s.title;
        if (typerWpmEl) typerWpmEl.textContent = '0';
        if (typerAccEl) typerAccEl.textContent = '100%';
        if (typerStreakEl) typerStreakEl.textContent = '0';
        if (typerFillEl) typerFillEl.style.width = '0%';
        if (typerStatusEl) typerStatusEl.textContent = 'Timer starts on your first keystroke.';

        charSpans = [...s.code].map((ch, idx) => {
          const span = document.createElement('span');
          span.className = `typer-char${idx === 0 ? ' is-current' : ''}`;
          span.textContent = ch;
          return span;
        });
        typerPromptEl.replaceChildren(...charSpans);
      };

      typerInputEl.addEventListener('input', () => {
        if (finished) return;
        const target = SNIPPETS[snipIdx].code;
        const typed = typerInputEl.value;
        if (typed.length > 0 && !startMs) startMs = performance.now();

        let correct = 0;
        let currentStreak = 0;
        charSpans.forEach((span, idx) => {
          span.className = 'typer-char';
          if (idx < typed.length) {
            if (typed[idx] === target[idx]) {
              span.classList.add('is-done');
              correct += 1;
              currentStreak += 1;
            } else {
              span.classList.add('is-wrong');
              currentStreak = 0;
            }
          } else if (idx === typed.length) {
            span.classList.add('is-current');
          }
        });
        streak = currentStreak;
        const acc = typed.length ? Math.round((correct / typed.length) * 100) : 100;
        const mins = startMs ? Math.max(0.02, (performance.now() - startMs) / 60000) : 1;
        const wpm = startMs ? Math.round((correct / 5) / mins) : 0;

        if (typerWpmEl) typerWpmEl.textContent = String(wpm);
        if (typerAccEl) typerAccEl.textContent = `${acc}%`;
        if (typerStreakEl) typerStreakEl.textContent = String(streak);
        if (typerFillEl) typerFillEl.style.width = `${Math.min(100, Math.round((correct / target.length) * 100))}%`;

        if (typed === target) {
          finished = true;
          const earnedXp = Math.max(20, Math.round(wpm * 0.7));
          if (wpm > store.bestTyper) store.bestTyper = wpm;
          awardXp(earnedXp, wpm >= 55 ? 'speed-typist' : null);
          playSfx('success');
          if (typerStatusEl) typerStatusEl.textContent = `Completed at ${wpm} WPM (${acc}% acc)! Earned +${earnedXp} XP.`;
        }
      });

      typerResetBtn?.addEventListener('click', () => { loadSnippet(); typerInputEl.focus(); });
      typerNextBtn?.addEventListener('click', () => {
        snipIdx = (snipIdx + 1) % SNIPPETS.length;
        loadSnippet();
        typerInputEl.focus();
      });
      loadSnippet();
    }

    // --- Game 3: Big-O 2048 Matrix Puzzle ---
    const gBoardEl = document.getElementById('g2048-board');
    const gScoreEl = document.getElementById('g2048-score');
    const gMaxEl = document.getElementById('g2048-max');
    const gMovesEl = document.getElementById('g2048-moves');
    const gStatusEl = document.getElementById('g2048-status');
    const gUndoBtn = document.getElementById('g2048-undo-btn');
    const gNewBtn = document.getElementById('g2048-new-btn');

    if (gBoardEl) {
      const BIG_O_LABELS = {
        2: 'O(1)', 4: 'O(lg n)', 8: 'O(n)', 16: 'O(n lg n)', 32: 'O(n²)',
        64: 'O(n³)', 128: 'O(2ⁿ)', 256: 'O(n!)', 512: 'P', 1024: 'NP', 2048: 'NP-C', 4096: 'HALTS',
      };
      let grid = Array(16).fill(0);
      let gScore = 0;
      let gMoves = 0;
      let prevState = null;

      const addRandomTile = () => {
        const empties = grid.map((v, i) => (v === 0 ? i : -1)).filter((i) => i !== -1);
        if (!empties.length) return false;
        const idx = empties[Math.floor(Math.random() * empties.length)];
        grid[idx] = Math.random() < 0.9 ? 2 : 4;
        return true;
      };

      const renderBoard = () => {
        const maxTile = Math.max(...grid);
        const cells = grid.map((val) => {
          const cell = document.createElement('div');
          cell.className = 'g2048-cell';
          if (val > 0) {
            cell.setAttribute('data-val', String(Math.min(2048, val)));
            const num = document.createElement('strong');
            num.textContent = String(val);
            const tag = document.createElement('small');
            tag.textContent = BIG_O_LABELS[val] || 'Σ';
            cell.append(num, tag);
          }
          return cell;
        });
        gBoardEl.replaceChildren(...cells);
        if (gScoreEl) gScoreEl.textContent = String(gScore);
        if (gMaxEl) gMaxEl.textContent = String(maxTile);
        if (gMovesEl) gMovesEl.textContent = String(gMoves);
        if (gScore > store.best2048) {
          store.best2048 = gScore;
          saveStore();
          renderXpHud();
        }
        if (maxTile >= 256 && !store.badges.includes('matrix-256')) {
          awardXp(80, 'matrix-256');
        }
      };

      const slideLine = (line) => {
        const filtered = line.filter((v) => v !== 0);
        const out = [];
        let gained = 0;
        for (let i = 0; i < filtered.length; i++) {
          if (i + 1 < filtered.length && filtered[i] === filtered[i + 1]) {
            const merged = filtered[i] * 2;
            out.push(merged);
            gained += merged;
            i += 1;
          } else {
            out.push(filtered[i]);
          }
        }
        while (out.length < 4) out.push(0);
        return { out, gained };
      };

      const moveGrid = (dir) => {
        const snapshot = { grid: [...grid], score: gScore, moves: gMoves };
        let moved = false;
        let totalGain = 0;

        for (let i = 0; i < 4; i++) {
          const line = [];
          for (let j = 0; j < 4; j++) {
            const idx = dir === 'left' ? i * 4 + j
              : dir === 'right' ? i * 4 + (3 - j)
              : dir === 'up' ? j * 4 + i
              : (3 - j) * 4 + i;
            line.push(grid[idx]);
          }
          const { out, gained } = slideLine(line);
          totalGain += gained;
          for (let j = 0; j < 4; j++) {
            const idx = dir === 'left' ? i * 4 + j
              : dir === 'right' ? i * 4 + (3 - j)
              : dir === 'up' ? j * 4 + i
              : (3 - j) * 4 + i;
            if (grid[idx] !== out[j]) moved = true;
            grid[idx] = out[j];
          }
        }

        if (!moved) return;
        prevState = snapshot;
        gScore += totalGain;
        gMoves += 1;
        addRandomTile();
        renderBoard();
        if (totalGain > 0) {
          playSfx('pitch', Math.min(880, 340 + totalGain * 2));
          if (totalGain >= 32) awardXp(Math.round(totalGain / 8));
        } else {
          playSfx('step');
        }
        if (Math.max(...grid) >= 2048 && gStatusEl) {
          gStatusEl.textContent = '2048 Unlocked! Keep merging toward 4096!';
        }
      };

      const reset2048 = () => {
        grid = Array(16).fill(0);
        gScore = 0;
        gMoves = 0;
        prevState = null;
        addRandomTile();
        addRandomTile();
        if (gStatusEl) gStatusEl.textContent = 'Merge matching Big-O powers to reach 2048!';
        renderBoard();
      };

      gBoardEl.addEventListener('keydown', (e) => {
        const map = {
          ArrowUp: 'up', w: 'up', W: 'up',
          ArrowDown: 'down', s: 'down', S: 'down',
          ArrowLeft: 'left', a: 'left', A: 'left',
          ArrowRight: 'right', d: 'right', D: 'right',
        };
        if (map[e.key]) {
          e.preventDefault();
          moveGrid(map[e.key]);
        }
      });

      let touchStart = null;
      gBoardEl.addEventListener('pointerdown', (e) => {
        touchStart = { x: e.clientX, y: e.clientY };
        gBoardEl.focus();
      });
      gBoardEl.addEventListener('pointerup', (e) => {
        if (!touchStart) return;
        const dx = e.clientX - touchStart.x;
        const dy = e.clientY - touchStart.y;
        touchStart = null;
        if (Math.max(Math.abs(dx), Math.abs(dy)) < 24) return;
        moveGrid(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up'));
      });

      document.querySelectorAll('.dpad-btn[data-dir]').forEach((btn) => {
        btn.addEventListener('click', () => moveGrid(btn.getAttribute('data-dir')));
      });
      gUndoBtn?.addEventListener('click', () => {
        if (!prevState) return;
        grid = [...prevState.grid];
        gScore = prevState.score;
        gMoves = prevState.moves;
        prevState = null;
        playSfx('click');
        renderBoard();
      });
      gNewBtn?.addEventListener('click', () => { reset2048(); playSfx('open'); });
      reset2048();
    }
  };
  initDevArcade();
});
