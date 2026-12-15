// Tema del corso e, con ?embed=1&sez=n, una sola sezione: così il laboratorio entra nel player.
(() => {
  const p = new URLSearchParams(location.search);
  const root = document.documentElement;
  root.dataset.theme = p.get("theme") || "studio";
  root.classList.toggle("embed", p.get("embed") === "1");
  document.addEventListener("DOMContentLoaded", () => {
    const cards = [...document.querySelectorAll("main > section.card")];
    cards.forEach((c, i) => (c.id ||= `sez-${i + 1}`));
    if (root.classList.contains("embed")) cards.forEach((c, i) => (c.hidden = i + 1 !== Number(p.get("sez") || 1)));
    else if (location.hash) document.querySelector(location.hash)?.scrollIntoView();
  });
  // Esc dentro l'iframe deve chiudere il pannello del player.
  addEventListener("keydown", (e) => {
    if (e.key === "Escape" && parent !== window) parent.dispatchEvent(new KeyboardEvent("keydown", { code: "Escape", key: "Escape" }));
  });
})();
