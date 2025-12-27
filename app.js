/* global gsap, ScrollTrigger */
const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

document.getElementById("year").textContent = new Date().getFullYear();

function formatCompact(n) {
  return n >= 1000 ? Intl.NumberFormat(undefined, { notation: "compact" }).format(n) : String(n);
}

/**
 * FULL-HERO 3D WORDS:
 * - Randomized across the hero area (not a small box)
 * - Drift 45° from bottom-right -> top-left endlessly (wrap)
 * - Z-depth impacts scale/opacity
 */
function initHeroWords() {
  const stage = document.getElementById("wordsStage");
  if (!stage) return;

  const hero = stage.closest(".hero");
  const words = Array.from(stage.querySelectorAll(".float-word"));

  const getSize = () => ({
    w: hero.clientWidth,
    h: hero.clientHeight,
  });

  function seed(el) {
    const { w, h } = getSize();

    const z = gsap.utils.random(40, 200);
    const x = gsap.utils.random(-w * 0.55, w * 0.55);
    const y = gsap.utils.random(-h * 0.55, h * 0.55);

    const scale = gsap.utils.mapRange(40, 200, 0.88, 1.18, z);
    const opacity = gsap.utils.mapRange(40, 200, 0.35, 0.9, z);

    gsap.set(el, {
      x, y, z,
      scale,
      opacity,
      rotateX: gsap.utils.random(-10, 10),
      rotateY: gsap.utils.random(-18, 18),
      rotateZ: gsap.utils.random(-8, 8),
      transformOrigin: "50% 50%",
    });

    // 45° drift (equal magnitude); vary per word
    const speed = gsap.utils.random(18, 46); // px/sec
    el.__vx = -speed;
    el.__vy = -speed;
  }

  words.forEach(seed);

  if (prefersReduced) return;

  // subtle “breathing” rotation for the whole layer (very gentle)
  gsap.to(stage, {
    rotateY: "+=6",
    rotateX: "-=3",
    duration: 9,
    yoyo: true,
    repeat: -1,
    ease: "sine.inOut",
  });

  let last = performance.now();
  gsap.ticker.add(() => {
    const now = performance.now();
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;

    const { w, h } = getSize();

    // bounds outside hero to prevent popping
    const pad = 160;
    const minX = -w / 2 - pad;
    const maxX =  w / 2 + pad;
    const minY = -h / 2 - pad;
    const maxY =  h / 2 + pad;

    for (const el of words) {
      const x = Number(gsap.getProperty(el, "x"));
      const y = Number(gsap.getProperty(el, "y"));

      let nx = x + el.__vx * dt;
      let ny = y + el.__vy * dt;

      // wrap: when it exits top/left, respawn bottom/right
      if (nx < minX) nx = maxX + gsap.utils.random(0, 220);
      if (ny < minY) ny = maxY + gsap.utils.random(0, 220);

      gsap.set(el, { x: nx, y: ny });

      // tiny per-tick rotation jitter (kept subtle)
      gsap.set(el, { rotateZ: Number(gsap.getProperty(el, "rotateZ")) + gsap.utils.random(-0.10, 0.10) });
    }
  });

  // Re-seed positions on resize (avoid clumping)
  let t;
  window.addEventListener("resize", () => {
    clearTimeout(t);
    t = setTimeout(() => words.forEach(seed), 150);
  });
}

function initAnimations() {
  if (prefersReduced) {
    document.querySelectorAll(".counter").forEach((el) => {
      el.textContent = formatCompact(Number(el.dataset.target || "0"));
    });
    return;
  }

  gsap.registerPlugin(ScrollTrigger);

  gsap.from(".hero-copy > *", {
    y: 18,
    opacity: 0,
    stagger: 0.08,
    duration: 0.9,
    ease: "power2.out",
  });

  gsap.from(".preview", {
    y: 16,
    opacity: 0,
    duration: 0.9,
    ease: "power2.out",
    delay: 0.15,
  });

  // Counters
  gsap.utils.toArray(".counter").forEach((el) => {
    const target = Number(el.dataset.target || "0");
    ScrollTrigger.create({
      trigger: el,
      start: "top 85%",
      once: true,
      onEnter: () => {
        const obj = { v: 0 };
        gsap.to(obj, {
          v: target,
          duration: 1.2,
          ease: "power1.out",
          onUpdate: () => (el.textContent = formatCompact(Math.round(obj.v))),
        });
      },
    });
  });

  // Feature card hover timeline
  document.querySelectorAll(".feature-card").forEach((card) => {
    const glow = card.querySelector(".card-glow");
    const stat = card.querySelector(".card-stat");
    const icon = card.querySelector(".card-icon");

    const tl = gsap.timeline({ paused: true, defaults: { duration: 0.26, ease: "power2.out" } });
    tl.to(card, { y: -8, scale: 1.01, boxShadow: "0 28px 70px rgba(12, 86, 60, .14)" }, 0)
      .to(glow, { opacity: 1 }, 0)
      .to(icon, { rotate: 4, scale: 1.03 }, 0)
      .fromTo(stat, { y: 10, opacity: 0 }, { y: 0, opacity: 1 }, 0.05);

    card.addEventListener("mouseenter", () => tl.play());
    card.addEventListener("mouseleave", () => tl.reverse());
    card.addEventListener("focusin", () => tl.play());
    card.addEventListener("focusout", () => tl.reverse());
  });

  // Testimonials subtle loop highlight (ignore spotlight)
  const testimonials = Array.from(document.querySelectorAll(".testimonial"))
    .filter(t => !t.classList.contains("spotlight"));

  if (testimonials.length) {
    let idx = 0;
    setInterval(() => {
      testimonials.forEach((t) => t.classList.remove("active"));
      idx = (idx + 1) % testimonials.length;
      testimonials[idx].classList.add("active");
    }, 3200);
  }
}

function initMobileCta() {
  const el = document.getElementById("mobileCta");
  if (!el) return;

  let lastY = window.scrollY;
  let ticking = false;

  function update() {
    const y = window.scrollY;
    const goingUp = y < lastY;
    const pastHero = y > 280;

    if (goingUp && pastHero) el.classList.add("show");
    else el.classList.remove("show");

    lastY = y;
    ticking = false;
  }

  window.addEventListener("scroll", () => {
    if (!ticking) {
      window.requestAnimationFrame(update);
      ticking = true;
    }
  }, { passive: true });
}

initHeroWords();
initAnimations();
initMobileCta();