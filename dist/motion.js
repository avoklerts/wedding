const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");

function landCalendarHeart(day) {
  day.classList.remove("heart-waiting");
  if (reducedMotion.matches) return;
  const rect = day.getBoundingClientRect();
  const marker = getComputedStyle(day, "::before");
  day.style.setProperty("--heart-x", (innerWidth / 2 - rect.left - rect.width / 2) + "px");
  day.style.setProperty("--heart-y", (innerHeight / 2 - rect.top - parseFloat(marker.top)) + "px");
  day.style.setProperty("--heart-scale", Math.min(innerWidth * .95 / parseFloat(marker.width), innerHeight * .93 / parseFloat(marker.height)));
  day.classList.add("heart-landing");
  const finish = () => {
    day.classList.remove("heart-landing");
    day.removeEventListener("animationend", finish);
    day.removeEventListener("animationcancel", finish);
  };
  day.addEventListener("animationend", finish);
  day.addEventListener("animationcancel", finish);
}

if ("IntersectionObserver" in window) {
  const targets = document.querySelectorAll(".venue-illustration, .heart, .guest-lineup");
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
      if (entry.intersectionRatio < .2) continue;
      observer.unobserve(target);
      if (target.matches(".guest-lineup")) {
        target.classList.replace("lineup-waiting", "lineup-arriving");
        continue;
      }
      target.classList.remove("illustration-waiting");
      if (!reducedMotion.matches) {
        const drawing = target.parentElement;
        drawing.classList.add("drawing-pavilion");
        const showShading = () => drawing.classList.add("pavilion-loaded");
        if (target.naturalWidth && target.complete) showShading();
        else target.addEventListener("load", showShading, { once:true });
      }
    }
  }, { threshold: [.2, .9] });
  for (const target of targets) {
    if (target.matches(".heart")) target.classList.add("heart-waiting");
    else if (target.matches(".guest-lineup")) target.classList.add("lineup-waiting");
    else target.classList.add("illustration-waiting");
    observer.observe(target);
  }

  // Stagger text entering together without making later sections wait.
  const textObserver = new IntersectionObserver(entries => {
    const visible = entries.filter(entry => entry.isIntersecting)
      .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
    visible.forEach(({ target }, index) => {
      textObserver.unobserve(target);
      target.style.setProperty("--text-delay", Math.min(index * 85, 340) + "ms");
      target.classList.replace("text-waiting", "text-arriving");
    });
  }, { rootMargin: "0px 0px -24px 0px", threshold: .1 });
  const copy = document.querySelectorAll([
    "main h2", ".wishes h3", ".card-copy > p", ".venue-name", ".venue address", ".map-link", ".timeline li",
    ".couple-pair img", ".dress-code > p", ".wishes-sheet p", ".guest-intro p", ".farewell-copy > p", ".closing-note",
    ".calendar th", ".full-date", ".swatches", ".wish-note img", ".guest-disclosure summary", ".countdown"
  ].join(", "));
  for (const element of copy) {
    element.classList.add("text-waiting");
    textObserver.observe(element);
  }
}
