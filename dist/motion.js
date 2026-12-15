const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");

function revealCopy(element, letters) {
  const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
  const nodes = [];
  for (let node = walker.nextNode(); node; node = walker.nextNode()) nodes.push(node);
  const chunks = nodes.map(node => letters ? Array.from(node.data) : node.data.split(/(\s+)/u));
  const count = chunks.flat().filter(chunk => chunk.trim()).length;
  const step = Math.min(letters ? 58 : 115, 1600 / Math.max(1, count - 1));
  let index = 0;
  nodes.forEach((node, i) => {
    const fragment = document.createDocumentFragment();
    for (const chunk of chunks[i]) {
      if (!chunk.trim()) { fragment.append(chunk); continue; }
      const piece = document.createElement("reveal-piece");
      piece.style.setProperty("--piece-delay", Math.round(index++ * step) + "ms");
      piece.textContent = chunk;
      fragment.append(piece);
    }
    node.replaceWith(fragment);
  });
  element.classList.remove("text-waiting");
  // Restore ordinary text after the reveal, including native kerning and selection.
  const pieces = element.querySelectorAll("reveal-piece");
  const finish = () => {
    for (const piece of pieces) piece.replaceWith(piece.textContent);
    element.normalize();
  };
  const last = pieces[pieces.length - 1];
  if (last) {
    last.addEventListener("animationend", finish, {once:true});
    last.addEventListener("animationcancel", finish, {once:true});
  }
}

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

  const byLetter = "main h2, .wishes h3, .venue-name, .record-heading p, .desktop-names";
  const byWord = ".card-copy > p, .venue address, .dress-code > p, .wishes-sheet p, .guest-intro p, .farewell-copy > p, #desktop-message";
  const textObserver = new IntersectionObserver(entries => {
    const visible = entries.filter(entry => entry.isIntersecting)
      .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
    visible.forEach(({ target }, index) => {
      textObserver.unobserve(target);
      if (!reducedMotion.matches && target.matches(byLetter + ", " + byWord)) {
        revealCopy(target, target.matches(byLetter));
      } else {
        target.style.setProperty("--text-delay", Math.min(index * 120, 360) + "ms");
        target.classList.replace("text-waiting", "text-arriving");
      }
    });
  }, { rootMargin: "0px 0px -24px 0px", threshold: .1 });
  const copy = document.querySelectorAll([
    byLetter, byWord, ".map-link", ".timeline li", ".couple-pair img", ".guest-candles",
    ".calendar th", ".full-date", ".swatches", ".wish-note img", ".guest-disclosure summary", ".countdown"
  ].join(", "));
  for (const element of copy) {
    element.classList.add("text-waiting");
    textObserver.observe(element);
  }
}
