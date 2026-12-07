(() => {
  const music = document.getElementById("invitation-music");
  const toggle = document.querySelector(".sound-switch");
  const desktop = matchMedia("(min-width: 900px) and (hover: hover) and (pointer: fine)");
  const intro = document.querySelector(".record-intro");
  const openButton = intro.querySelector(".record-open");
  let opened = false;

  function sync() {
    const playing = !music.paused && !music.ended;
    toggle.setAttribute("aria-pressed", String(playing));
    toggle.setAttribute("aria-label", playing ? "Приостановить Iris" : "Включить Iris");
    toggle.title = toggle.getAttribute("aria-label");
  }
  function play() {
    if (!document.hidden && !desktop.matches) music.play().catch(sync);
  }
  function updateViewport() {
    toggle.hidden = desktop.matches || !opened || intro.open;
    if (desktop.matches) {
      music.pause();
      if (intro.open) intro.close();
    } else if (!opened && !intro.open) {
      intro.showModal();
      keepCoverAtTop();
    }
  }

  function keepCoverAtTop() {
    if (intro.open && window.scrollY) window.scrollTo({top:0, behavior:"instant"});
  }

  function expandCover() {
    const portrait = intro.querySelector(".record-portrait");
    const cover = document.querySelector("main .cover");
    const from = portrait.getBoundingClientRect();
    const to = cover.getBoundingClientRect();
    const preview = cover.cloneNode(true);
    preview.classList.add("expanding-cover");
    preview.inert = true;
    preview.removeAttribute("aria-labelledby");
    preview.setAttribute("aria-hidden", "true");
    preview.querySelector("h1").removeAttribute("id");
    // Scale the real cover's typography with the expanding label, including its mobile font limits.
    const relativeSize = value => (parseFloat(value) / to.width * 100) + "cqw";
    const dateStyle = getComputedStyle(cover.querySelector("time"));
    preview.querySelector("h1").style.fontSize = relativeSize(getComputedStyle(cover.querySelector("h1")).fontSize);
    const date = preview.querySelector("time");
    date.style.fontSize = relativeSize(dateStyle.fontSize);
    date.style.marginTop = relativeSize(dateStyle.marginTop);
    const frame = rect => ({
      top:rect.top + "px", left:rect.left + "px", width:rect.width + "px", height:rect.height + "px"
    });
    const start = {...frame(from), borderRadius:"50%"};
    const end = {...frame(to), borderRadius:"0%"};
    intro.append(preview);
    Object.assign(preview.style, end);
    const timing = {duration:980, delay:130, easing:"cubic-bezier(.42,0,.2,1)", fill:"both"};
    preview.animate([start, end], timing);
    const heading = preview.querySelector(".cover-heading");
    heading.animate([{top:"16%"}, {top:getComputedStyle(cover.querySelector(".cover-heading")).top}], timing);
    const labelStyle = getComputedStyle(portrait.querySelector("img"));
    preview.querySelector(".cover-photo").animate([
      {transform:labelStyle.transform, objectPosition:labelStyle.objectPosition, transformOrigin:labelStyle.transformOrigin},
      {transform:"scale(1)", objectPosition:getComputedStyle(cover.querySelector(".cover-photo")).objectPosition, transformOrigin:"50% 50%"}
    ], timing);
    return intro.animate([{opacity:1}, {opacity:0}], {
      delay:timing.delay + timing.duration, duration:220, easing:"ease-out", fill:"both"
    }).finished;
  }

  async function reveal() {
    if (opened) return;
    opened = true;
    play();
    window.scrollTo({top:0, behavior:"instant"});
    intro.classList.add("is-playing");
    try {
      if (!matchMedia("(prefers-reduced-motion: reduce)").matches && intro.animate) {
        await expandCover();
      }
    } finally {
      if (intro.open) intro.close();
      intro.querySelector(".expanding-cover")?.remove();
      updateViewport();
      if (!desktop.matches) {
        window.scrollTo({top:0, behavior:"instant"});
        document.getElementById("couple-names").focus({preventScroll:true});
      }
    }
  }
  openButton.addEventListener("click", reveal);
  intro.addEventListener("cancel", event => { event.preventDefault(); reveal(); });
  toggle.addEventListener("click", () => {
    if (music.paused) play();
    else music.pause();
  });
  for (const event of ["playing", "pause", "ended"]) music.addEventListener(event, sync);
  desktop.addEventListener("change", updateViewport);
  window.addEventListener("pageshow", keepCoverAtTop);
  window.addEventListener("scroll", keepCoverAtTop, {passive:true});
  document.addEventListener("visibilitychange", () => { if (document.hidden) music.pause(); });
  window.addEventListener("pagehide", () => music.pause());
  sync();
  updateViewport();
})();
