const body = document.body;
const header = document.querySelector("[data-header]");
const menu = document.querySelector("[data-menu]");
const menuToggle = document.querySelector("[data-menu-toggle]");
const revealItems = document.querySelectorAll(".reveal");
const statCounters = document.querySelectorAll("[data-counter]");
const hero = document.querySelector("[data-hero]");
const heroVideo = document.querySelector("[data-hero-video]");
let heroScrollTween;

const updateHeaderState = () => {
  if (!header) {
    return;
  }

  header.classList.toggle("is-scrolled", window.scrollY > 12);
};

const closeMenu = () => {
  body.classList.remove("menu-open");
  menuToggle?.setAttribute("aria-expanded", "false");
};

if (menuToggle && menu) {
  menuToggle.addEventListener("click", () => {
    const opened = body.classList.toggle("menu-open");
    menuToggle.setAttribute("aria-expanded", String(opened));
  });

  menu.querySelectorAll("a").forEach((link) => {
    link.addEventListener("click", closeMenu);
  });
}

window.addEventListener("resize", () => {
  if (window.innerWidth > 780) {
    closeMenu();
  }
});

window.addEventListener("scroll", () => {
  updateHeaderState();
});

window.addEventListener("keydown", (event) => {
  if (event.key === "Escape") {
    closeMenu();
  }
});

updateHeaderState();

const initHeroVideoScrub = () => {
  if (!hero || !heroVideo || !window.gsap || !window.ScrollTrigger) {
    return;
  }

  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    return;
  }

  window.gsap.registerPlugin(window.ScrollTrigger);

  const createScrollVideo = () => {
    const duration = heroVideo.duration;
    const endSection =
      document.querySelector("#practice") ||
      document.querySelector(".stats-band") ||
      hero;

    if (!Number.isFinite(duration) || duration <= 0) {
      return;
    }

    heroScrollTween?.scrollTrigger?.kill();
    heroScrollTween?.kill();

    heroVideo.pause();
    heroVideo.currentTime = 0;

    heroScrollTween = window.gsap.timeline({
      scrollTrigger: {
        trigger: hero,
        start: "top top",
        endTrigger: endSection,
        end: "top top",
        scrub: true,
        invalidateOnRefresh: true,
      },
    });

    heroScrollTween
      .to(
        heroVideo,
        {
          currentTime: Math.max(duration - 0.1, 0),
          ease: "none",
        },
        0
      )
      .to(
        heroVideo,
        {
          yPercent: 8,
          scale: 1.08,
          opacity: 0.24,
          ease: "none",
        },
        0
      );
  };

  if (heroVideo.readyState >= 1) {
    createScrollVideo();
    return;
  }

  heroVideo.addEventListener("loadedmetadata", createScrollVideo, { once: true });
  heroVideo.addEventListener("loadeddata", () => {
    heroVideo.pause();
  }, { once: true });
  heroVideo.load();
};

initHeroVideoScrub();

const animateCounter = (element) => {
  if (!element || element.dataset.counted === "true") {
    return;
  }

  const target = Number(element.dataset.counter);

  if (!Number.isFinite(target)) {
    return;
  }

  element.dataset.counted = "true";

  const duration = target > 100 ? 1200 : 900;
  const startTime = performance.now();

  const updateValue = (now) => {
    const progress = Math.min((now - startTime) / duration, 1);
    const eased = 1 - (1 - progress) ** 3;
    const current = Math.round(target * eased);

    element.textContent = String(current);

    if (progress < 1) {
      window.requestAnimationFrame(updateValue);
    }
  };

  window.requestAnimationFrame(updateValue);
};

if ("IntersectionObserver" in window) {
  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) {
          return;
        }

        entry.target.classList.add("is-visible");

        if (entry.target.matches(".stats-band__grid")) {
          statCounters.forEach((counter) => animateCounter(counter));
        }

        observer.unobserve(entry.target);
      });
    },
    { threshold: 0.18 }
  );

  revealItems.forEach((item) => observer.observe(item));
} else {
  revealItems.forEach((item) => item.classList.add("is-visible"));
  statCounters.forEach((counter) => animateCounter(counter));
}
