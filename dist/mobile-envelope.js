(() => {
  const envelope = document.querySelector(".mobile-envelope");
  const desktop = matchMedia("(min-width: 900px) and (hover: hover) and (pointer: fine), (min-width: 1200px)");
  let opened = false;
  let opening = false;

  function syncEnvelope() {
    if (desktop.matches || location.hash || opened) {
      if (envelope.open) envelope.close();
    } else if (!envelope.open) {
      envelope.showModal();
    }
  }

  async function openInvitation() {
    if (opening) return;
    opening = true;
    opened = true;
    if (envelope.animate && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
      await envelope.animate(
        [{ opacity: 1 }, { opacity: 0, transform: "translateY(-2%)" }],
        { duration: 390, easing: "ease-in-out" }
      ).finished;
    }
    if (envelope.open) envelope.close();
    if (!desktop.matches && !location.hash) {
      window.scrollTo(0, 0);
      document.getElementById("couple-names").focus({ preventScroll: true });
    }
  }

  if (typeof envelope.showModal !== "function") return;
  envelope.querySelector("button").addEventListener("click", openInvitation);
  envelope.addEventListener("cancel", event => {
    event.preventDefault();
    openInvitation();
  });
  desktop.addEventListener("change", syncEnvelope);
  window.addEventListener("hashchange", syncEnvelope);
  syncEnvelope();
})();
