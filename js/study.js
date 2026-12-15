// Estensione del player: pannello "Esperimento" (missione guidata + laboratorio) e "Verifica" a fine scena.
// Si aggancia solo a due eventi emessi da player.js: lectio:scene e lectio:scene-ended.
import { loadCourseConfig } from "./config.js";
import { renderSlideMath } from "./math.js";
import { esc, renderQuestion, setQuizNamespace } from "./quiz.js";

const lessonId = new URLSearchParams(location.search).get("id") || location.pathname.split("/").filter(Boolean).at(-1);
const assetRoot = document.documentElement.dataset.assetRoot || (document.querySelector('script[src$="js/study.js"]')?.getAttribute("src") || "js/study.js").replace(/\/?js\/study\.js$/, "") || ".";
const ICON = {
  lab: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 3h6"/><path d="M10 3v6.5L4.8 18a2 2 0 0 0 1.7 3h11a2 2 0 0 0 1.7-3L14 9.5V3"/><path d="M7.5 15h9"/></svg>',
  quiz: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 11l3 3 8-8"/><path d="M20 12v6a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h9"/></svg>'
};

let scene = null;
let sceneIndex = 0;
let proceed = null;
let lastFocus = null;

const bar = document.createElement("div");
bar.className = "study-actions";
bar.innerHTML = `
  <button id="study-lab" class="study-btn" type="button" title="Esperimento (E)" hidden>${ICON.lab}<span>Esperimento</span></button>
  <button id="study-quiz" class="study-btn" type="button" title="Verifica (Q)" hidden>${ICON.quiz}<span>Verifica</span></button>`;
document.querySelector(".spotify-right")?.prepend(bar);
const btnLab = bar.querySelector("#study-lab");
const btnQuiz = bar.querySelector("#study-quiz");

const panel = document.createElement("div");
panel.className = "study-panel";
panel.hidden = true;
panel.setAttribute("role", "dialog");
panel.setAttribute("aria-modal", "true");
panel.setAttribute("aria-labelledby", "study-title");
panel.innerHTML = `
  <header class="study-head"><span class="study-kind"></span><h2 id="study-title"></h2>
    <a class="study-full" target="_blank" rel="noopener" hidden>Pagina intera</a>
    <button class="study-close" type="button" aria-label="Chiudi">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M18 6L6 18M6 6l12 12"/></svg>
    </button></header>
  <div class="study-body"></div>`;
document.body.append(panel);
const body = panel.querySelector(".study-body");

const autoQuiz = {
  get: () => localStorage.getItem("lectio_autoquiz") !== "off",
  set: (v) => localStorage.setItem("lectio_autoquiz", v ? "on" : "off")
};

function open(kind, title) {
  window.__LESSON_PLAYER__?.pause();
  if (panel.hidden) lastFocus = document.activeElement;
  panel.hidden = false;
  panel.dataset.kind = kind;
  panel.querySelector(".study-kind").textContent = kind === "lab" ? "Esperimento" : "Verifica";
  panel.querySelector("#study-title").textContent = title;
  panel.querySelector(".study-full").hidden = kind !== "lab";
  panel.querySelector(".study-close").focus();
}

function close() {
  panel.hidden = true;
  body.innerHTML = "";
  proceed = null;
  lastFocus?.focus?.();
}

function goOn() {
  const p = proceed;
  close();
  p?.();
}

function openLab() {
  const lab = scene?.lab;
  if (!lab) return;
  const p = proceed;
  open("lab", lab.title);
  proceed = p;
  const [page, sez] = lab.src.split("#");
  const theme = document.documentElement.dataset.theme || "studio";
  const full = `${assetRoot}/labs/${page}?theme=${theme}`;
  panel.querySelector(".study-full").href = `${full}#sez-${sez || 1}`;
  body.innerHTML = `
    <aside class="study-mission">
      ${lab.predict.map((q) => `<div class="study-predict"><h3>Prima prova a prevedere</h3><p>${esc(q.q)}</p>
        <button class="qz-btn" type="button">Ho la mia risposta, mostra</button><p class="study-answer" hidden>${esc(q.a)}</p></div>`).join("")}
      <h3>Poi provaci</h3><ol class="study-steps">${lab.steps.map((s) => `<li>${esc(s)}</li>`).join("")}</ol>
      <div class="study-foot"></div>
    </aside>
    <iframe class="study-frame" title="${esc(lab.title)}" src="${full}&embed=1&sez=${sez || 1}"></iframe>`;
  body.querySelectorAll(".study-predict").forEach((d) => {
    d.querySelector("button").addEventListener("click", (e) => {
      d.querySelector(".study-answer").hidden = false;
      e.currentTarget.remove();
    });
  });
  foot(scene.quiz?.length ? ["Vai alla verifica", openQuiz] : null);
  renderSlideMath(body);
}

function openQuiz() {
  const items = scene?.quiz;
  if (!items?.length) return;
  const p = proceed;
  open("quiz", scene.title);
  proceed = p;
  const sid = scene.id;
  body.innerHTML = `<div class="study-quiz"><div class="study-list"></div>
    <div class="study-foot"></div>
    <label class="study-auto"><input type="checkbox" ${autoQuiz.get() ? "checked" : ""}/> Apri la verifica da sola a fine scena</label></div>`;
  items.forEach((it, i) => body.querySelector(".study-list").append(renderQuestion({ ...it, key: `${lessonId}/${sid}/${i}` })));
  body.querySelector(".study-auto input").addEventListener("change", (e) => autoQuiz.set(e.target.checked));
  foot(scene.lab ? ["Apri l'esperimento", openLab] : null);
  body.scrollTop = 0;
}

function foot(extra) {
  const f = body.querySelector(".study-foot");
  if (extra) {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "qz-btn qz-ghost";
    b.textContent = extra[0];
    b.addEventListener("click", extra[1]);
    f.append(b);
  }
  const c = document.createElement("button");
  c.type = "button";
  c.className = "qz-btn";
  c.textContent = proceed ? "Continua la lezione" : "Torna alla lezione";
  c.addEventListener("click", goOn);
  f.append(c);
}

document.addEventListener("lectio:scene", (e) => {
  if (!panel.hidden) close();
  ({ scene, index: sceneIndex } = e.detail);
  btnLab.hidden = !scene.lab;
  btnQuiz.hidden = !scene.quiz?.length;
});

document.addEventListener("lectio:scene-ended", (e) => {
  if (!scene?.quiz?.length || !autoQuiz.get() || !panel.hidden) return;
  e.preventDefault();
  proceed = e.detail.proceed;
  openQuiz();
});

btnLab.addEventListener("click", () => openLab());
btnQuiz.addEventListener("click", () => openQuiz());
panel.querySelector(".study-close").addEventListener("click", close);

// Con il pannello aperto i tasti non devono comandare il player sotto.
window.addEventListener("keydown", (e) => {
  const typing = /^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName);
  if (!panel.hidden) {
    if (e.code === "Escape") {
      e.preventDefault();
      close();
    }
    if (e.code === "Tab") {
      const f = [...panel.querySelectorAll("button:not(:disabled),a[href],input:not(:disabled),iframe")].filter((x) => x.offsetParent);
      const i = f.indexOf(document.activeElement);
      if (e.shiftKey ? i <= 0 : i === f.length - 1) {
        e.preventDefault();
        f.at(e.shiftKey ? -1 : 0)?.focus();
      }
    }
    e.stopPropagation();
  } else if (!typing && !e.ctrlKey && !e.metaKey && !e.altKey) {
    if (e.key.toLowerCase() === "e" && scene?.lab) openLab();
    if (e.key.toLowerCase() === "q" && scene?.quiz?.length) openQuiz();
  }
}, true);

loadCourseConfig(assetRoot).then((cfg) => setQuizNamespace(cfg.slug));
