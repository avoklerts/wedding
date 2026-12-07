(() => {
  const audio = document.getElementById("invitation-music");
  const toggle = document.querySelector(".music-toggle");
  const desktop = matchMedia("(min-width: 900px) and (hover: hover) and (pointer: fine), (min-width: 1200px)");
  function sync() {
    const playing = !audio.paused && !audio.ended;
    toggle.textContent = playing ? "Приостановить Iris" : "Включить Iris";
    toggle.setAttribute("aria-pressed", String(playing));
  }
  function play() {
    if (!document.hidden) audio.play().catch(sync);
  }
  toggle.addEventListener("click", () => {
    if (audio.paused) play();
    else audio.pause();
  });
  document.querySelector(".cover-pearl").addEventListener("click", () => {
    play();
    document.getElementById("greeting-title").scrollIntoView({
      block: "start", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth"
    });
  });
  for (const event of ["playing", "pause", "ended"]) audio.addEventListener(event, sync);
  document.addEventListener("visibilitychange", () => { if (document.hidden) audio.pause(); });
  desktop.addEventListener("change", () => { if (desktop.matches) audio.pause(); });
  window.addEventListener("pagehide", () => audio.pause());
})();
