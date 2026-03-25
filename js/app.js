/* ─────────────────────────────────────────
   DROHNENBLICK UNGER 360° — app.js
   Scroll-driven canvas · GSAP · Lenis
   ───────────────────────────────────────── */

"use strict";

const FRAME_COUNT = 169;
const FRAME_SPEED = 1.8;
const FRAME_EXT   = "jpg";

// ─── DOM REFS ──────────────────────────────
const loader        = document.getElementById("loader");
const loaderBar     = document.getElementById("loader-bar");
const loaderPercent = document.getElementById("loader-percent");
const canvas        = document.getElementById("canvas");
const canvasWrap    = document.getElementById("canvas-wrap");
const darkOverlay   = document.getElementById("dark-overlay");
const scrollContainer = document.getElementById("scroll-container");
const heroSection   = document.getElementById("hero");
const marquee1      = document.getElementById("marquee-1");
const marquee2      = document.getElementById("marquee-2");
const siteHeader    = document.getElementById("site-header");
const ctx           = canvas.getContext("2d");

// ─── STATE ─────────────────────────────────
const frames  = new Array(FRAME_COUNT).fill(null);
let currentFrame = 0;
let bgColor   = "#000000";
let allLoaded = false;
let lenis;

// ─── FRAME PATHS ───────────────────────────
function framePath(i) {
  const n = String(i + 1).padStart(4, "0");
  return `frames/frame_${n}.${FRAME_EXT}`;
}

// ─── CANVAS RESIZE ─────────────────────────
function resizeCanvas() {
  const dpr = window.devicePixelRatio || 1;
  canvas.width  = window.innerWidth  * dpr;
  canvas.height = window.innerHeight * dpr;
  canvas.style.width  = window.innerWidth  + "px";
  canvas.style.height = window.innerHeight + "px";
  ctx.scale(dpr, dpr);
  drawFrame(currentFrame);
}
window.addEventListener("resize", resizeCanvas);

// ─── BG COLOR (always dark for this theme) ─
function sampleBgColor() {
  return "#000000";
}

// ─── DRAW FRAME ────────────────────────────
function drawFrame(index) {
  const img = frames[index];
  if (!img || !img.complete || !img.naturalWidth) return;

  const cw = window.innerWidth;
  const ch = window.innerHeight;
  const iw = img.naturalWidth;
  const ih = img.naturalHeight;

  // Cover fill — slightly smaller so vignette can show edges blending to black
  const scale = Math.max(cw / iw, ch / ih) * 0.86;
  const dw = iw * scale;
  const dh = ih * scale;
  const dx = (cw - dw) / 2;
  const dy = (ch - dh) / 2;

  // Fill pure black first — edges will show black naturally
  ctx.fillStyle = "#000000";
  ctx.fillRect(0, 0, cw, ch);
  ctx.drawImage(img, dx, dy, dw, dh);
}

// ─── PRELOADER ─────────────────────────────
function loadFrames() {
  return new Promise((resolve) => {
    let loaded = 0;

    function onLoad(i, img) {
      frames[i] = img;
      loaded++;

      const pct = Math.round((loaded / FRAME_COUNT) * 100);
      loaderBar.style.width = pct + "%";
      loaderPercent.textContent = pct + "%";

      if (loaded === 1) {
        resizeCanvas();
        drawFrame(0);
      }

      if (loaded === FRAME_COUNT) {
        allLoaded = true;
        resolve();
      }
    }

    // Load all frames — first 10 eagerly, rest in background
    for (let i = 0; i < FRAME_COUNT; i++) {
      const img = new Image();
      img.onload  = () => onLoad(i, img);
      img.onerror = () => onLoad(i, img);
      img.src = framePath(i);
    }
  });
}

// ─── HERO ANIMATION ────────────────────────
function animateHeroIn() {
  const words    = heroSection.querySelectorAll(".hero-heading .word");
  const tagline  = heroSection.querySelector(".hero-tagline");
  const label    = heroSection.querySelector(".section-label");
  const scrollInd = heroSection.querySelector(".scroll-indicator");

  gsap.to(label, {
    opacity: 1, y: 0, duration: 0.8, ease: "power3.out", delay: 0.1,
  });

  gsap.to(words, {
    y: 0, opacity: 1, duration: 1.2, stagger: 0.12,
    ease: "power3.out", delay: 0.35,
  });

  gsap.to(tagline, {
    y: 0, opacity: 1, duration: 1.0, ease: "power3.out", delay: 0.8,
  });

  gsap.to(scrollInd, {
    opacity: 1, duration: 0.8, ease: "power2.out", delay: 1.5,
  });
}

// ─── HEADER SCROLL BEHAVIOUR ───────────────
function initHeaderScroll() {
  window.addEventListener("scroll", () => {
    if (window.scrollY > 80) {
      siteHeader.classList.add("scrolled");
    } else {
      siteHeader.classList.remove("scrolled");
    }
  }, { passive: true });
}

// ─── LENIS SMOOTH SCROLL ───────────────────
function initLenis() {
  lenis = new Lenis({
    duration: 1.3,
    easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
    smoothWheel: true,
  });
  lenis.on("scroll", ScrollTrigger.update);
  gsap.ticker.add((time) => lenis.raf(time * 1000));
  gsap.ticker.lagSmoothing(0);
}

// ─── CANVAS SCROLL BINDING ─────────────────
function initCanvasScroll() {
  ScrollTrigger.create({
    trigger: scrollContainer,
    start: "top top",
    end: "bottom bottom",
    scrub: true,
    onUpdate: (self) => {
      const accelerated = Math.min(self.progress * FRAME_SPEED, 1);
      const index = Math.min(
        Math.floor(accelerated * FRAME_COUNT),
        FRAME_COUNT - 1
      );
      if (index !== currentFrame) {
        currentFrame = index;
        requestAnimationFrame(() => drawFrame(currentFrame));
      }
    },
  });
}

// ─── HERO TRANSITION (circle reveal) ───────
function initHeroTransition() {
  ScrollTrigger.create({
    trigger: scrollContainer,
    start: "top top",
    end: "bottom bottom",
    scrub: true,
    onUpdate: (self) => {
      const p = self.progress;

      // Hero fades out
      heroSection.style.opacity = Math.max(0, 1 - p * 20);

      // Canvas expands from center
      const wipeProgress = Math.min(1, Math.max(0, (p - 0.004) / 0.065));
      const radius = wipeProgress * 82;
      canvasWrap.style.clipPath = `circle(${radius}% at 50% 50%)`;
    },
  });
}

// ─── DARK OVERLAY (stats section) ──────────
function initDarkOverlay(enterPct, leavePct) {
  const enter = enterPct / 100;
  const leave = leavePct / 100;
  const fadeRange = 0.03;

  ScrollTrigger.create({
    trigger: scrollContainer,
    start: "top top",
    end: "bottom bottom",
    scrub: true,
    onUpdate: (self) => {
      const p = self.progress;
      let opacity = 0;

      if (p >= enter - fadeRange && p <= enter) {
        opacity = ((p - (enter - fadeRange)) / fadeRange) * 0.88;
      } else if (p > enter && p < leave) {
        opacity = 0.88;
      } else if (p >= leave && p <= leave + fadeRange) {
        opacity = 0.88 * (1 - (p - leave) / fadeRange);
      }

      darkOverlay.style.opacity = opacity;
    },
  });
}

// ─── MARQUEES ──────────────────────────────
function initMarquees() {
  gsap.to(marquee1.querySelector(".marquee-text"), {
    xPercent: -25,
    ease: "none",
    scrollTrigger: {
      trigger: scrollContainer,
      start: "top top",
      end: "bottom bottom",
      scrub: true,
    },
  });

  gsap.to(marquee2.querySelector(".marquee-text"), {
    xPercent: 20,
    ease: "none",
    scrollTrigger: {
      trigger: scrollContainer,
      start: "top top",
      end: "bottom bottom",
      scrub: true,
    },
  });

  // Fade marquees in/out around stats (54-70%)
  ScrollTrigger.create({
    trigger: scrollContainer,
    start: "top top",
    end: "bottom bottom",
    scrub: true,
    onUpdate: (self) => {
      const p = self.progress;
      let mOpacity = 0;
      if      (p >= 0.48 && p <= 0.54) mOpacity = (p - 0.48) / 0.06;
      else if (p >  0.54 && p <  0.67) mOpacity = 1;
      else if (p >= 0.67 && p <= 0.73) mOpacity = 1 - (p - 0.67) / 0.06;
      marquee1.style.opacity = mOpacity;
      marquee2.style.opacity = mOpacity;
    },
  });
}

// ─── SECTION POSITIONING ───────────────────
function positionSections() {
  const totalH = scrollContainer.offsetHeight;

  document.querySelectorAll(".scroll-section").forEach((section) => {
    const enter  = parseFloat(section.dataset.enter)  / 100;
    const leave  = parseFloat(section.dataset.leave)  / 100;
    const midPct = (enter + leave) / 2;
    const topPx  = midPct * totalH;
    section.style.top       = topPx + "px";
    section.style.transform = "translateY(-50%)";
    section.style.width     = "100%";
  });
}

// ─── SECTION ANIMATIONS ────────────────────
function setupSectionAnimation(section) {
  const type    = section.dataset.animation;
  const persist = section.dataset.persist === "true";
  const enter   = parseFloat(section.dataset.enter) / 100;
  const leave   = parseFloat(section.dataset.leave) / 100;

  const children = Array.from(section.querySelectorAll(
    ".section-label, .section-heading, .section-body, .section-note, " +
    ".cta-button, .stat, .service-item"
  ));
  if (!children.length) return;

  const tl = gsap.timeline({ paused: true });

  switch (type) {
    case "slide-left":
      tl.from(children, { x: -70, opacity: 0, stagger: 0.13, duration: 0.95, ease: "power3.out" });
      break;
    case "slide-right":
      tl.from(children, { x: 70,  opacity: 0, stagger: 0.13, duration: 0.95, ease: "power3.out" });
      break;
    case "scale-up":
      tl.from(children, { scale: 0.88, opacity: 0, stagger: 0.11, duration: 1.0, ease: "power2.out" });
      break;
    case "rotate-in":
      tl.from(children, { y: 40, rotation: 2, opacity: 0, stagger: 0.1, duration: 0.9, ease: "power3.out" });
      break;
    case "stagger-up":
      tl.from(children, { y: 55, opacity: 0, stagger: 0.14, duration: 0.85, ease: "power3.out" });
      break;
    case "clip-reveal":
      tl.from(children, { clipPath: "inset(100% 0 0 0)", opacity: 0, stagger: 0.14, duration: 1.2, ease: "power4.inOut" });
      break;
    default:
      tl.from(children, { y: 40, opacity: 0, stagger: 0.1, duration: 0.9, ease: "power3.out" });
  }

  let hasPlayed = false;
  let isIn      = false;

  ScrollTrigger.create({
    trigger: scrollContainer,
    start: "top top",
    end: "bottom bottom",
    scrub: false,
    onUpdate: (self) => {
      const p = self.progress;

      if (p >= enter && p <= leave) {
        if (!isIn) {
          isIn = true;
          section.style.opacity = "1";
          section.style.pointerEvents = "auto";
          if (!hasPlayed) {
            hasPlayed = true;
            tl.restart();
          } else {
            tl.play();
          }
        }
      } else {
        if (isIn) {
          isIn = false;
          if (!persist) {
            tl.reverse();
            setTimeout(() => {
              if (!isIn) {
                section.style.opacity = "0";
                section.style.pointerEvents = "none";
              }
            }, 600);
          }
        }
      }
    },
  });
}

// ─── STAT COUNTERS ─────────────────────────
function initCounters() {
  const statSection = document.querySelector(".section-stats");
  if (!statSection) return;

  const statEls = statSection.querySelectorAll(".stat-number");
  const statEnter = parseFloat(statSection.dataset.enter) / 100;
  let countersStarted = false;

  ScrollTrigger.create({
    trigger: scrollContainer,
    start: "top top",
    end: "bottom bottom",
    onUpdate: (self) => {
      if (!countersStarted && self.progress >= statEnter) {
        countersStarted = true;
        statEls.forEach((el) => {
          const target   = parseFloat(el.dataset.value);
          const decimals = parseInt(el.dataset.decimals || "0");
          const obj = { val: 0 };
          gsap.to(obj, {
            val: target,
            duration: 2.4,
            ease: "power2.out",
            onUpdate: () => {
              el.textContent = decimals === 0
                ? Math.round(obj.val)
                : obj.val.toFixed(decimals);
            },
          });
        });
      }
      if (self.progress < statEnter - 0.04) {
        countersStarted = false;
        statEls.forEach((el) => { el.textContent = "0"; });
      }
    },
  });
}

// ─── INIT ───────────────────────────────────
async function init() {
  gsap.registerPlugin(ScrollTrigger);

  // Set initial states
  heroSection.querySelectorAll(".section-label").forEach(el => {
    gsap.set(el, { opacity: 0, y: 15 });
  });
  heroSection.querySelectorAll(".hero-tagline").forEach(el => {
    gsap.set(el, { opacity: 0, y: 20 });
  });

  // Load frames
  await loadFrames();

  // Hide loader with fade
  loader.classList.add("hidden");

  // Kick off hero
  animateHeroIn();

  // Header scroll behaviour
  initHeaderScroll();

  // Smooth scroll
  initLenis();

  // Layout sections
  positionSections();
  window.addEventListener("resize", positionSections);

  // Canvas scroll drive
  initCanvasScroll();

  // Hero → canvas transition
  initHeroTransition();

  // Dark overlay for stats section (54–70%)
  initDarkOverlay(51, 73);

  // Marquees
  initMarquees();

  // Section enter/exit animations
  document.querySelectorAll(".scroll-section").forEach(setupSectionAnimation);

  // Stat counters
  initCounters();

  // Final refresh
  ScrollTrigger.refresh();
}

init();
