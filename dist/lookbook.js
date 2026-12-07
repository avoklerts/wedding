const track = document.querySelector(".looks-track");
const looks = [...track.querySelectorAll("img")];
const navigation = document.querySelector(".looks-nav");
const buttons = [...navigation.querySelectorAll("button")];
let current = 1;

function offsetFromCenter(look) {
  const image = look.getBoundingClientRect();
  const gallery = track.getBoundingClientRect();
  return image.left + image.width / 2 - gallery.left - gallery.width / 2;
}

function selectLook(index, behavior = "instant") {
  const next = Math.max(0, Math.min(looks.length - 1, index));
  track.scrollBy({ left: offsetFromCenter(looks[next]), behavior });
}

function updateSelection() {
  current = looks.reduce((best, look, index) =>
    Math.abs(offsetFromCenter(look)) < Math.abs(offsetFromCenter(looks[best])) ? index : best, 0);
  buttons.forEach((button, index) => button.setAttribute("aria-pressed", String(current === index)));
}

function navigateTo(index) {
  selectLook(index, matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth");
}

navigation.hidden = false;
buttons.forEach((button, index) => button.addEventListener("click", () => navigateTo(index)));
track.addEventListener("scroll", updateSelection, { passive: true });
track.addEventListener("keydown", event => {
  if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
    event.preventDefault();
    navigateTo(current + (event.key === "ArrowRight" ? 1 : -1));
  }
});
selectLook(current);
updateSelection();

const lookDetails = track.closest("details");
lookDetails.addEventListener("toggle", () => {
  if (lookDetails.open) {
    selectLook(current);
    updateSelection();
  }
});