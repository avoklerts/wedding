(() => {
  const music = document.getElementById("invitation-music");
  const toggle = document.querySelector(".sound-switch");
  const desktop = matchMedia("(min-width: 900px) and (hover: hover) and (pointer: fine), (min-width: 1200px)");
  let waitingForGesture = true;

  function sync() {
    const playing = !music.paused && !music.ended;
    toggle.setAttribute("aria-pressed", String(playing));
    toggle.setAttribute("aria-label", playing ? "Приостановить Iris" : "Включить Iris");
    toggle.title = toggle.getAttribute("aria-label");
    if (playing) waitingForGesture = false;
  }
  function play() {
    if (!document.hidden && !desktop.matches) music.play().catch(sync);
  }
  function updateViewport() {
    toggle.hidden = desktop.matches;
    if (desktop.matches) music.pause();
    else if (waitingForGesture) play();
  }

  toggle.addEventListener("click", () => {
    waitingForGesture = false;
    if (music.paused) play();
    else music.pause();
  });
  const invitation = document.querySelector("main");
  for (const event of ["click", "touchend"]) {
    invitation.addEventListener(event, () => { if (waitingForGesture) play(); }, { passive: true });
  }
  for (const event of ["playing", "pause", "ended"]) music.addEventListener(event, sync);
  desktop.addEventListener("change", updateViewport);
  document.addEventListener("visibilitychange", () => { if (document.hidden) music.pause(); });
  window.addEventListener("pagehide", () => music.pause());
  sync();
  updateViewport();
})();
