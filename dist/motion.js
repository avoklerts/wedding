if ("IntersectionObserver" in window) {
  const targets = document.querySelectorAll(".venue-illustration, .heart");
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      const target = entry.target;
      if (target.matches(".heart")) {
        if (entry.intersectionRatio < .9) continue;
        observer.unobserve(target);
        target.classList.replace("heart-waiting", "heart-arriving");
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
    ".calendar", ".full-date", ".swatches", ".guest-lineup", ".wish-note img", ".farewell-ribbon"
  ].join(", "));
  for (const element of copy) {
    element.classList.add("text-waiting");
    textObserver.observe(element);
  }
}

const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
const scrollHint = document.querySelector(".scroll-invitation");
scrollHint.addEventListener("click", event => {
  event.preventDefault();
  const welcome = document.getElementById("welcome");
  welcome.focus({ preventScroll: true });
  welcome.scrollIntoView({ behavior: reducedMotion.matches ? "instant" : "smooth", block: "start" });
});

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
