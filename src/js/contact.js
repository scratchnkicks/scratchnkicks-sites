function clean(value) {
  return String(value || "").trim();
}

export function initContactForm(form) {
  const status = form.querySelector("[data-status]");
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const data = new FormData(form);
    const name = clean(data.get("name"));
    const email = clean(data.get("email"));
    const message = clean(data.get("message"));
    const errors = [];
    if (!name) errors.push("Add your name.");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) errors.push("Add a real email so Lou can reply.");
    if (message.length < 10) errors.push("Write a message of at least a sentence.");
    if (errors.length) {
      status.textContent = errors.join(" ");
      status.className = "form-status is-error";
      return;
    }
    status.className = "form-status";
    if (form.dataset.provider === "formspree") {
      status.textContent = "Sending…";
      try {
        const response = await fetch(form.action, {
          method: "POST",
          body: data,
          headers: { Accept: "application/json" },
        });
        if (!response.ok) throw new Error("rejected");
        form.reset();
        status.textContent = "Sent. Lou will reply at the email you entered.";
        status.className = "form-status is-ok";
      } catch {
        status.textContent = "The form did not send. Email luis@scratchnkicks.com directly.";
        status.className = "form-status is-error";
      }
      return;
    }
    const subject = encodeURIComponent(`Scratch N Kicks — ${name.slice(0, 80)}`);
    const body = encodeURIComponent(`${message.slice(0, 2000)}\n\n— ${name.slice(0, 80)}\n${email.slice(0, 120)}`);
    window.location.href = `mailto:luis@scratchnkicks.com?subject=${subject}&body=${body}`;
    status.textContent = "Your email app should open with this message addressed to luis@scratchnkicks.com. If nothing opens, copy that address and send it yourself.";
    status.className = "form-status is-ok";
  });
}
