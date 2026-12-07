(() => {
  const music = document.getElementById("invitation-music");
  const toggle = document.querySelector(".sound-switch");
  const desktop = matchMedia("(min-width: 900px) and (hover: hover) and (pointer: fine)");
  const intro = document.querySelector(".photo-intro");
  const openButton = intro.querySelector(".photo-open");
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

  function reveal() {
    if (opened) return;
    opened = true;
    play();
    window.scrollTo({top:0, behavior:"instant"});
    document.documentElement.classList.add("invitation-opened");
    const finish = () => {
      if (intro.open) intro.close();
      updateViewport();
      if (!desktop.matches) {
        window.scrollTo({top:0, behavior:"instant"});
        document.getElementById("couple-names").focus({preventScroll:true});
      }
    };
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) finish();
    else setTimeout(finish, 1000);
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
