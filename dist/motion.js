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
    ".guest-still-life", ".couple-pair img", ".dress-code > p", ".wishes-sheet p", ".guest-intro p", ".farewell-copy > p", ".closing-note"
  ].join(", "));
  for (const element of copy) {
    element.classList.add("text-waiting");
    textObserver.observe(element);
  }
}
