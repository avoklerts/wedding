(() => {
  const envelope = document.querySelector(".mobile-envelope");
  const music = document.getElementById("invitation-music");
  const musicControl = document.querySelector(".music-control");
  const desktop = matchMedia("(min-width: 900px) and (hover: hover) and (pointer: fine), (min-width: 1200px)");
  let opened = false;
  let opening = false;

  function syncEnvelope() {
    if (desktop.matches) music.pause();
    if (desktop.matches || location.hash || opened) {
      if (envelope.open) envelope.close();
    } else if (!envelope.open) {
      envelope.showModal();
    }
  }

  function updateMusicControl() {
    const playing = !music.paused && !music.ended;
    musicControl.classList.toggle("is-playing", playing);
    musicControl.setAttribute("aria-label", playing ? "Приостановить музыку" : "Включить музыку");
  }

  function playMusic() {
    if (document.hidden) return;
    music.play().catch(updateMusicControl);
  }

  async function openInvitation(withMusic) {
    if (opening) return;
    opening = true;
    opened = true;
    // Settle the underlying page while the closed envelope still covers it.
    window.scrollTo({ top: 0, behavior: "instant" });
    document.querySelector(".cover").classList.add("cover-unsealed");
    if (withMusic && music.hasAttribute("src")) {
      musicControl.hidden = false;
      playMusic();
    }
    if (envelope.animate && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
      await envelope.animate(
        [{ opacity: 1 }, { opacity: 0 }],
        { duration: 650, easing: "ease-in-out", fill: "forwards" }
      ).finished;
    }
    if (envelope.open) envelope.close();
    if (!desktop.matches && !location.hash) {
      document.getElementById("couple-names").focus({ preventScroll: true });
    }
  }

  if (typeof envelope.showModal !== "function") return;
  envelope.querySelector(".pearl-button").addEventListener("click", () => openInvitation(true));
  musicControl.addEventListener("click", () => {
    if (music.paused) playMusic();
    else music.pause();
  });
  for (const event of ["playing", "pause", "ended"]) music.addEventListener(event, updateMusicControl);
  envelope.addEventListener("cancel", event => {
    event.preventDefault();
    openInvitation(false);
  });
  desktop.addEventListener("change", syncEnvelope);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) music.pause();
  });
  window.addEventListener("pagehide", () => music.pause());
  window.addEventListener("hashchange", syncEnvelope);
  syncEnvelope();
})();
