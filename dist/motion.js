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
  const targets = document.querySelectorAll(".venue-illustration, .heart, .guest-lineup, .swatches");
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
      if (target.matches(".guest-lineup, .swatches")) {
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
    else if (target.matches(".guest-lineup, .swatches")) {
      if (target.matches(".swatches")) {
        Array.from(target.children).forEach((swatch, index) => swatch.style.setProperty("--index", index));
      }
      target.classList.add("lineup-waiting");
    }
    else target.classList.add("illustration-waiting");
    observer.observe(target);
  }

  const copySelector = "main h2, .wishes h3, .venue-name, .desktop-names, .card-copy > p, .venue address, .dress-code > p, .wishes-sheet p, .guest-intro p, .farewell-copy > p, #desktop-message";
  function revealCopy(entries, observer) {
    const visible = entries.filter(entry => entry.isIntersecting && entry.intersectionRatio >= observer.thresholds[0])
      .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
    visible.forEach(({ target }, index) => {
      observer.unobserve(target);
      target.style.setProperty("--text-delay", Math.min(index * 180, 420) + "ms");
      target.classList.replace("text-waiting", "text-arriving");
    });
  }
  const textObserver = new IntersectionObserver(revealCopy, { rootMargin: "0px 0px -24px 0px", threshold: .1 });
  const copy = document.querySelectorAll([
    copySelector, ".map-link", ".couple-pair img", ".guest-candles",
    ".calendar thead", ".full-date", ".wish-note img", ".guest-disclosure summary", ".countdown"
  ].join(", "));
  for (const element of copy) {
    if (element.closest(".day-plan")) continue;
    element.classList.add("text-waiting");
    textObserver.observe(element);
  }

  // Observe the transfer text separately from its much taller map.
  const planItems = document.querySelectorAll("#plan-heading, .timeline li > div, .pickup-map");
  for (const item of planItems) item.classList.add("text-waiting");
  let planObserver;
  function observePlan() {
    planObserver?.disconnect();
    const bottomInset = Math.round(document.documentElement.clientHeight * .28);
    planObserver = new IntersectionObserver(revealCopy, {
      rootMargin: `0px 0px -${bottomInset}px 0px`, threshold: .25
    });
    for (const item of planItems) {
      if (item.classList.contains("text-waiting")) planObserver.observe(item);
    }
  }
  observePlan();
  window.addEventListener("resize", observePlan);
}
