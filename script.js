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

  // Nav: mark the section in view.
  const links = [...document.querySelectorAll(".nav a")];
  const sections = links.map((a) => document.querySelector(a.getAttribute("href")));
  const setActive = () => {
    const line = window.scrollY + window.innerHeight * 0.4;
    let current = 0;
    sections.forEach((section, i) => {
      if (section && section.offsetTop <= line) current = i;
    });
    const atEnd = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4;
    if (atEnd) current = links.length - 1;
    links.forEach((a, i) => {
      a.classList.toggle("is-active", i === current);
      if (i === current) a.setAttribute("aria-current", "true");
      else a.removeAttribute("aria-current");
    });
  };
  let ticking = false;
  window.addEventListener(
    "scroll",
    () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(() => {
        setActive();
        ticking = false;
      });
    },
    { passive: true },
  );
  setActive();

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
