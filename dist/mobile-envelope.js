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
