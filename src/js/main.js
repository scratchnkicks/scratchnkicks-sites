import { initContactForm } from "./contact.js";
import { renderPicks } from "./render-picks.js";

const toggle = document.querySelector(".nav-toggle");
const nav = document.querySelector("#site-nav");
const header = document.querySelector(".site-header");
const label = toggle?.querySelector(".sr-only");

function setOpen(open) {
  if (!toggle || !nav) return;
  toggle.setAttribute("aria-expanded", String(open));
  nav.classList.toggle("is-open", open);
  header?.classList.toggle("is-open", open);
  document.body.classList.toggle("nav-open", open);
  if (label) label.textContent = open ? "Close menu" : "Open menu";
}

toggle?.addEventListener("click", () => {
  setOpen(toggle.getAttribute("aria-expanded") !== "true");
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && toggle?.getAttribute("aria-expanded") === "true") {
    setOpen(false);
    toggle.focus();
  }
});

document.addEventListener("click", (event) => {
  if (!nav?.classList.contains("is-open")) return;
  if (nav.contains(event.target) || toggle?.contains(event.target)) return;
  setOpen(false);
});

nav?.querySelectorAll("a").forEach((link) => {
  link.addEventListener("click", () => setOpen(false));
});

const desktop = window.matchMedia("(min-width: 960px)");
desktop.addEventListener("change", (event) => {
  if (event.matches) setOpen(false);
});

const picks = document.querySelector("[data-picks]");
if (picks) renderPicks(picks);

const form = document.querySelector("#contact-form");
if (form) initContactForm(form);
