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
    document.getElementById("farewell-heading").textContent = "14 августа 2027";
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
const companionField = document.getElementById("companions");
const preferences = form.querySelector(".guest-preferences");
const wines = form.querySelectorAll('input[name="drinks"][aria-controls]');
const fieldMessages = {
  name: "Подскажите, пожалуйста, ваши фамилию и имя.",
  attendance: "Отметьте, пожалуйста, сможете ли вы прийти.",
  party: "Уточните, придёте вы одни или с гостями.",
  companions: "Впишите имена тех, кто придёт вместе с вами.",
  lodging: "Подскажите, понадобится ли вам ночлег.",
  transfer: "Отметьте, поедете ли вы на нашем автобусе."
};
form.noValidate = true;

function validateFields(showNew) {
  let firstMissing;
  for (const [name, message] of Object.entries(fieldMessages)) {
    const controls = [...form.querySelectorAll('input[name="' + name + '"]')];
    const first = controls[0];
    const radio = first.type === "radio";
    const id = "guest-hint-" + name;
    let hint = document.getElementById(id);
    const missing = first.required && !first.matches(":disabled") &&
      (radio ? !controls.some(control => control.checked) : !first.value.trim());
    if (missing && (showNew || hint)) {
      firstMissing ??= first;
      if (hint) continue;
      hint = document.createElement("p");
      hint.className = "guest-field-error";
      hint.id = id;
      hint.textContent = message;
      const anchor = radio ? first.closest("fieldset").querySelector("legend") : first;
      anchor.after(hint);
      for (const control of controls) {
        control.setAttribute("aria-invalid", "true");
        control.setAttribute("aria-describedby", id);
      }
    } else if (hint) {
      hint.remove();
      for (const control of controls) {
        control.removeAttribute("aria-invalid");
        control.removeAttribute("aria-describedby");
      }
    }
  }
  return firstMissing;
}
function updateQuestions() {
  const attending = form.elements.attendance.value === "yes";
  const together = attending && form.elements.party.value === "together";
  companionField.parentElement.hidden = !together;
  companionField.disabled = !together;
  companionField.required = together;
  preferences.hidden = !attending;
  for (const group of preferences.querySelectorAll(":scope > fieldset")) group.disabled = !attending;
  for (const wine of wines) {
    const group = document.getElementById(wine.getAttribute("aria-controls"));
    group.hidden = !attending || !wine.checked;
    group.disabled = group.hidden;
  }
}
form.addEventListener("change", () => {
  updateQuestions();
  validateFields(false);
});
form.addEventListener("input", () => validateFields(false));
updateQuestions();
let pending;
try { pending = JSON.parse(sessionStorage.getItem("wedding-rsvp-pending")); } catch {}
form.addEventListener("submit", async event => {
  event.preventDefault();
  if (submitButton.disabled) return;
  const missing = validateFields(true);
  if (missing) {
    statusMessage.textContent = "";
    missing.focus();
    return;
  }
  const name = nameField.value.trim();
  const values = new FormData(form);
  const party = values.get("attendance") === "no" ? "no" : values.get("party");
  const companions = party === "together" ? companionField.value.trim() : "";
  const answers = { version: 2, name, party, companions, drinks: values.getAll("drinks"),
    lodging: values.get("lodging"), transfer: values.get("transfer") };
  for (const wine of wines) {
    const styles = values.getAll(wine.getAttribute("aria-controls"));
    if (styles.length) {
      answers.wineStyles ??= {};
      answers.wineStyles[wine.value] = styles;
    }
  }
  if (!pending?.id || JSON.stringify(pending.answers) !== JSON.stringify(answers)) {
    pending = { id: crypto.randomUUID(), answers };
    try { sessionStorage.setItem("wedding-rsvp-pending", JSON.stringify(pending)); } catch {}
  }
  submitButton.disabled = true;
  for (const control of form.elements) control.disabled = true;
  statusMessage.textContent = "Отправляем ответ…";
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 20000);
  try {
    const response = await fetch(form.action, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...answers, id: pending.id }),
      signal: controller.signal
    });
    const body = await response.json();
    if (!response.ok || body.saved !== true) throw new Error("RSVP failed");
    try { sessionStorage.removeItem("wedding-rsvp-pending"); } catch {}
    pending = null;
    const thanks = document.querySelector(".guest-thanks");
    document.getElementById("thanks-note").textContent = party === "no"
      ? "Жаль, что в этот день мы не увидимся. Мы очень ценим, что вы дали нам знать."
      : "Как здорово, что вы будете с нами! До встречи 14 августа!";
    document.querySelector(".guest-intro").hidden = true;
    form.closest(".guest-disclosure").hidden = true;
    thanks.hidden = false;
    thanks.focus({ preventScroll: true });
    thanks.scrollIntoView({ block: "center", behavior: "instant" });
  } catch {
    statusMessage.textContent = "Не удалось отправить ответ. Проверьте соединение и попробуйте ещё раз.";
    for (const control of form.elements) control.disabled = false;
    updateQuestions();
  } finally {
    clearTimeout(timeout);
  }
});
