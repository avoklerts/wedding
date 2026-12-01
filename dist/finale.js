const timer = document.querySelector(".countdown");
const eventTime = Date.parse(timer.dataset.event);
const parts = [...timer.children];
const labels = [
  ["день", "дня", "дней"], ["час", "часа", "часов"],
  ["минута", "минуты", "минут"], ["секунда", "секунды", "секунд"]
];
const plurals = new Intl.PluralRules("ru");
function tick() {
  const remaining = Math.ceil((eventTime - Date.now()) / 1000);
  if (remaining <= 0) {
    document.getElementById("farewell-heading").textContent = "17 сентября 2027";
    timer.hidden = true;
    return;
  }
  const values = [Math.floor(remaining / 86400), Math.floor(remaining / 3600) % 24,
    Math.floor(remaining / 60) % 60, remaining % 60];
  parts.forEach((part, index) => {
    const value = values[index];
    const plural = plurals.select(value);
    part.firstElementChild.textContent = String(value).padStart(index === 0 ? 1 : 2, "0");
    part.lastElementChild.textContent = labels[index][plural === "one" ? 0 : plural === "few" ? 1 : 2];
  });
  setTimeout(tick, 1000 - Date.now() % 1000 + 5);
}
tick();

const form = document.querySelector(".guest-form");
const submitButton = form.querySelector("button");
const statusMessage = form.querySelector(".form-message");
const nameField = document.getElementById("guest-name");
let pending;
try { pending = JSON.parse(sessionStorage.getItem("wedding-rsvp-pending")); } catch {}
nameField.addEventListener("input", () => nameField.setCustomValidity(""));
form.addEventListener("submit", async event => {
  event.preventDefault();
  if (submitButton.disabled) return;
  const name = nameField.value.trim();
  if (!name) {
    nameField.setCustomValidity("Пожалуйста, введите ваше имя.");
    nameField.reportValidity();
    return;
  }
  const attendance = new FormData(form).get("attendance");
  if (pending?.name !== name || pending?.attendance !== attendance || !pending.id) {
    pending = { id: crypto.randomUUID(), name, attendance };
    try { sessionStorage.setItem("wedding-rsvp-pending", JSON.stringify(pending)); } catch {}
  }
  submitButton.disabled = true;
  nameField.readOnly = true;
  form.querySelector("fieldset").disabled = true;
  statusMessage.textContent = "Отправляем ответ…";
  try {
    const response = await fetch(form.action, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(pending)
    });
    const body = await response.json();
    if (!response.ok || body.saved !== true) throw new Error("RSVP failed");
    statusMessage.textContent = "Спасибо! Ваш ответ сохранён.";
    submitButton.textContent = "Ответ отправлен";
    try { sessionStorage.removeItem("wedding-rsvp-pending"); } catch {}
    pending = null;
  } catch {
    statusMessage.textContent = "Не удалось отправить ответ. Проверьте соединение и попробуйте ещё раз.";
    submitButton.disabled = false;
    nameField.readOnly = false;
    form.querySelector("fieldset").disabled = false;
  }
});
