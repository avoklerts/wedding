const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");

function landCalendarHeart(day) {
  const finish = () => day.classList.remove("heart-waiting");
  if (reducedMotion.matches) { finish(); return; }
  const marker = getComputedStyle(day, "::before");
  const heart = document.createElement("div");
  heart.className = "flying-heart";
  heart.setAttribute("aria-hidden", "true");
  Object.assign(heart.style, {
    width:marker.width, height:marker.height, backgroundColor:marker.backgroundColor,
    mask:marker.mask
  });
  document.body.append(heart);
  const start = performance.now();
  function draw(now) {
    const t = Math.min(1, (now - start) / 1350);
    const rect = day.getBoundingClientRect();
    if (t >= 1 || reducedMotion.matches || document.hidden || !rect.width) {
      heart.remove(); finish(); return;
    }
    const travel = 1 - (1 - t) ** 2.4;
    const x = innerWidth / 2 + (rect.left + rect.width / 2 - innerWidth / 2) * travel;
    const y = innerHeight / 2 + (rect.top + rect.height / 2 - innerHeight / 2) * travel;
    const initialScale = Math.min(innerWidth * .95 / heart.offsetWidth, innerHeight * .93 / heart.offsetHeight);
    const scale = 1 + (initialScale - 1) * (1 - travel) ** 1.5;
    heart.style.transform = "translate(" + x + "px," + y + "px) translate(-50%,-50%) scale(" + scale + ")";
    heart.style.opacity = Math.min(1, t * 9) * (.8 + .2 * t);
    requestAnimationFrame(draw);
  }
  requestAnimationFrame(draw);
}

if ("IntersectionObserver" in window) {
  const targets = document.querySelectorAll(".venue-illustration, .heart");
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      const target = entry.target;
      if (target.matches(".heart")) {
        if (entry.intersectionRatio < .9) continue;
        observer.unobserve(target);
        landCalendarHeart(target);
        continue;
      }
      observer.unobserve(target);
      const reveal = () => {
        if (matchMedia("(prefers-reduced-motion: no-preference)").matches) {
          target.classList.add("illustration-arriving");
        }
      };
      if (target.complete) reveal();
      else target.addEventListener("load", reveal, { once: true });
    }
  }, { threshold: [.12, .9] });
  for (const target of targets) {
    if (target.matches(".heart")) target.classList.add("heart-waiting");
    observer.observe(target);
  }

  // Stagger text entering together without making later sections wait.
  const textObserver = new IntersectionObserver(entries => {
    const visible = entries.filter(entry => entry.isIntersecting)
      .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
    visible.forEach(({ target }, index) => {
      textObserver.unobserve(target);
      target.style.setProperty("--text-delay", Math.min(index * 115, 460) + "ms");
      target.classList.replace("text-waiting", "text-arriving");
    });
  }, { threshold: .2 });
  const copy = document.querySelectorAll([
    "main h2", ".wishes h3", ".card-copy > p", ".venue-name", ".venue address", ".timeline li > div",
    ".guest-still-life", ".couple-pair img", ".dress-code > p", ".wishes-sheet p", ".guest-intro p", ".farewell-copy > p", ".closing-note",
    ".calendar", ".full-date", ".swatches", ".guest-lineup", ".wish-note img"
  ].join(", "));
  for (const element of copy) {
    element.classList.add("text-waiting");
    textObserver.observe(element);
  }
}

const silkPanels = document.querySelectorAll(".satin-divider");
let frame = 0;
function drawSilk() {
  frame = 0;
  for (const panel of silkPanels) {
    const rect = panel.getBoundingClientRect();
    const progress = panel.classList.contains("cover-wave")
      ? window.scrollY / (innerHeight * .24)
      : (innerHeight - rect.top) / (rect.height + innerHeight * .14);
    panel.style.setProperty("--silk-progress", Math.min(1, Math.max(0, progress)).toFixed(3));
  }
}
function scheduleSilk() {
  if (!frame && !reducedMotion.matches) frame = requestAnimationFrame(drawSilk);
}
window.addEventListener("scroll", scheduleSilk, { passive: true });
window.addEventListener("resize", scheduleSilk);
window.addEventListener("pageshow", scheduleSilk);
reducedMotion.addEventListener("change", scheduleSilk);
scheduleSilk();
