(() => {
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Entrances: each part of a section rises in, staggered within its parent.
  const reveals = [...document.querySelectorAll("[data-reveal]")];
  const groups = new Map();
  reveals.forEach((el) => {
    const n = groups.get(el.parentElement) || 0;
    el.style.setProperty("--d", `${n * 80}ms`);
    groups.set(el.parentElement, n + 1);
  });

  if (reduced || !("IntersectionObserver" in window)) {
    reveals.forEach((el) => el.classList.add("is-in"));
  } else {
    const seen = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add("is-in");
          seen.unobserve(entry.target);
        });
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0.05 },
    );
    reveals.forEach((el) => seen.observe(el));
  }

  // Nav: one pill slides to the section in view.
  const root = document.documentElement;
  const nav = document.querySelector(".nav");
  const links = [...nav.querySelectorAll("a")];
  const sections = links.map((a) => document.querySelector(a.getAttribute("href")));
  const pill = document.createElement("span");
  pill.className = "nav__pill";
  pill.setAttribute("aria-hidden", "true");
  nav.prepend(pill);

  let current = -1;
  const placePill = () => {
    const link = links[current];
    if (!link) return;
    pill.style.width = `${link.offsetWidth}px`;
    pill.style.transform = `translateX(${link.offsetLeft}px)`;
  };
  const activate = (index) => {
    if (index === current) return;
    current = index;
    links.forEach((a, i) => {
      a.classList.toggle("is-active", i === current);
      if (i === current) a.setAttribute("aria-current", "true");
      else a.removeAttribute("aria-current");
    });
    placePill();
  };
  const sectionInView = () => {
    if (window.innerHeight + window.scrollY >= root.scrollHeight - 4) return links.length - 1;
    const line = window.scrollY + window.innerHeight * 0.3;
    let index = 0;
    sections.forEach((section, i) => {
      if (section && section.offsetTop <= line) index = i;
    });
    return index;
  };

  pill.style.transition = "none";
  activate(sectionInView());
  nav.classList.add("has-pill");
  void pill.offsetWidth;
  pill.style.transition = "";
  window.addEventListener("resize", placePill);
  if (document.fonts) document.fonts.ready.then(placePill);

  // In-page links glide to their section. The clicked link stays marked for the whole
  // trip, so the pill goes straight there instead of stopping at each section on the way.
  root.style.scrollBehavior = "auto";
  let gliding = false;
  let landed = -1;
  let frame = 0;
  const stopGlide = () => {
    cancelAnimationFrame(frame);
    gliding = false;
  };
  const glideTo = (target) => {
    const limit = root.scrollHeight - window.innerHeight;
    const top = target.id === "home" ? 0 : target.getBoundingClientRect().top + window.scrollY - 24;
    const end = Math.max(0, Math.min(limit, top));
    const start = window.scrollY;
    const distance = end - start;
    stopGlide();
    landed = end;
    if (reduced || Math.abs(distance) < 2) {
      window.scrollTo(0, end);
      return;
    }
    const duration = Math.min(1100, 450 + Math.abs(distance) * 0.25);
    const began = performance.now();
    gliding = true;
    const tick = (now) => {
      const t = Math.min(1, (now - began) / duration);
      const eased = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
      window.scrollTo(0, start + distance * eased);
      if (t < 1) frame = requestAnimationFrame(tick);
      else gliding = false;
    };
    frame = requestAnimationFrame(tick);
  };

  document.addEventListener("click", (event) => {
    const link = event.target.closest('a[href^="#"]');
    const target = link && document.querySelector(link.getAttribute("href"));
    if (!target) return;
    event.preventDefault();
    const index = sections.indexOf(target);
    if (index >= 0) activate(index);
    history.pushState(null, "", link.getAttribute("href"));
    glideTo(target);
    target.setAttribute("tabindex", "-1");
    target.focus({ preventScroll: true });
  });

  // Scrolling by hand stops a glide.
  window.addEventListener("wheel", stopGlide, { passive: true });
  window.addEventListener("touchmove", stopGlide, { passive: true });
  window.addEventListener("keydown", (event) => {
    if (["ArrowUp", "ArrowDown", "PageUp", "PageDown", "Home", "End", " "].includes(event.key)) stopGlide();
  });

  // The pill follows the page, except during a glide and while resting where one landed.
  let ticking = false;
  window.addEventListener(
    "scroll",
    () => {
      if (ticking || gliding || Math.abs(window.scrollY - landed) < 2) return;
      ticking = true;
      requestAnimationFrame(() => {
        landed = -1;
        activate(sectionInView());
        ticking = false;
      });
    },
    { passive: true },
  );

  // Typed role line.
  const typed = document.getElementById("typed");
  if (typed && !reduced) {
    const roles = [
      "Senior Software Engineer",
      "AI-first engineer",
      "Payments and public APIs",
      "Founder of Erron Labs",
    ];
    typed.setAttribute("aria-label", roles[0]);
    let role = 0;
    let length = roles[0].length;
    let deleting = true;
    const step = () => {
      const text = roles[role];
      length += deleting ? -1 : 1;
      typed.textContent = text.slice(0, length);
      let wait = deleting ? 32 : 62;
      if (!deleting && length === text.length) {
        deleting = true;
        wait = 2200;
      } else if (deleting && length === 0) {
        deleting = false;
        role = (role + 1) % roles.length;
        wait = 320;
      }
      setTimeout(step, wait);
    };
    setTimeout(step, 2600);
  }

  // The hero window: the chosen need becomes the email subject.
  const ask = document.getElementById("ask");
  if (ask) {
    const go = document.getElementById("ask-go");
    const nah = document.getElementById("ask-nah");
    const nahMsg = document.getElementById("ask-nah-msg");
    const sync = () => {
      const picked = ask.querySelector('input[name="need"]:checked');
      if (!picked) return;
      go.href = `mailto:aaron.ntta@gmail.com?subject=${encodeURIComponent(picked.dataset.subject)}`;
    };
    ask.addEventListener("change", sync);
    ask.addEventListener("submit", (event) => event.preventDefault());
    nah.addEventListener("click", () => {
      nahMsg.hidden = !nahMsg.hidden;
      nah.textContent = nahMsg.hidden ? "Nah." : "OK, maybe.";
    });
    sync();
  }
})();
