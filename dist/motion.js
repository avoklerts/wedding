if ("IntersectionObserver" in window) {
  const illustrations = document.querySelectorAll(".venue-illustration, .chandelier, .shelter-mark, .child-mark");
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      const image = entry.target;
      observer.unobserve(image);
      const reveal = () => {
        if (matchMedia("(prefers-reduced-motion: no-preference)").matches) {
          image.classList.add("illustration-arriving");
        }
      };
      if (image.complete) reveal();
      else image.addEventListener("load", reveal, { once: true });
    }
  }, { threshold: .12 });
  for (const image of illustrations) observer.observe(image);
}
