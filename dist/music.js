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

  function reveal() {
    if (opened) return;
    opened = true;
    play();
    intro.close();
    updateViewport();
    window.scrollTo({top:0, behavior:"instant"});
    document.getElementById("couple-names").focus({preventScroll:true});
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
  document.addEventListener("visibilitychange", () => { if (document.hidden) music.pause(); });
  window.addEventListener("pagehide", () => music.pause());
  sync();
  updateViewport();
})();
