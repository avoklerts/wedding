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
      envelope.classList.add("is-unfolding");
      const animate = (selector, frames, options) =>
        envelope.querySelector(selector).animate(frames, { fill: "both", ...options });
      animate(".envelope-prompt", [{ opacity: 1 }, { opacity: 0 }], { duration: 150 });
      animate(".envelope-signature", [{ opacity: 1 }, { opacity: 0 }], { duration: 320 });
      animate(".envelope-flap", [
        { transform: "rotateX(0deg)", filter: "brightness(1)" },
        { transform: "rotateX(7deg)", filter: "brightness(1.05)", offset: .18 },
        { transform: "rotateX(95deg)", filter: "brightness(.78)", offset: .83 },
        { transform: "rotateX(126deg)", filter: "brightness(.74)" }
      ], { duration: 880, easing: "ease-in-out" });
      await animate(".envelope-pocket", [
        { transform: "translateY(0)" },
        { transform: "translateY(68%)" }
      ], { delay: 370, duration: 680, easing: "cubic-bezier(.45,0,.7,1)" }).finished;
    }
    if (envelope.open) envelope.close();
    if (!desktop.matches && !location.hash) {
      document.getElementById("couple-names").focus({ preventScroll: true });
    }
  }

  if (typeof envelope.showModal !== "function") return;
  envelope.querySelector(".envelope-stage").addEventListener("click", () => openInvitation(true));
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
