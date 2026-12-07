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
}
