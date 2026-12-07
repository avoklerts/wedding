if ("IntersectionObserver" in window) {
  const targets = document.querySelectorAll(".venue-illustration, .shelter-mark, .child-mark, .heart");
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

  // Stagger rows that enter together; a row reached later starts immediately.
  const planObserver = new IntersectionObserver(entries => {
    const visible = entries.filter(entry => entry.isIntersecting)
      .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
    visible.forEach(({ target }, index) => {
      planObserver.unobserve(target);
      target.style.setProperty("--row-delay", (index * 115) + "ms");
      target.classList.replace("plan-waiting", "plan-arriving");
    });
  }, { threshold: .55 });
  for (const copy of document.querySelectorAll("#plan-heading, .timeline li > div")) {
    copy.classList.add("plan-waiting");
    planObserver.observe(copy);
  }
}
