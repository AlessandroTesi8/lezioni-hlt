// Pagina ripasso: ripasso spaziato, simulazione d'esame, esercizi infiniti, formulario, laboratori.
import { loadCourseConfig } from "./config.js";
import { applyTheme, getSavedTheme, loadProgress, mountThemeSwitcher, setCourseNamespace } from "./theme.js";
import { registerMathMacros, renderSlideMath } from "./math.js";
import { isDue, loadSrs, renderQuestion, setQuizNamespace, shuffle } from "./quiz.js";
import { EXERCISES } from "./exercises.js";

const $ = (s, r = document) => r.querySelector(s);
const cfg = await loadCourseConfig(".");
setCourseNamespace(cfg.slug);
setQuizNamespace(cfg.slug);
registerMathMacros(cfg.math_macros);
mountThemeSwitcher($("#rp-theme"), cfg.default_theme);
applyTheme(getSavedTheme(cfg.default_theme));
document.title = `Ripasso · ${cfg.title}`;

const [bank, manifest, sheet, labs] = await Promise.all(
  ["lessons/quiz-bank.json", "lessons/manifest.json", "labs/formulario.json", "labs/laboratori.json"].map((u) => fetch(u).then((r) => r.json()))
);
const view = $("#rp-view");
const el = (html) => {
  const t = document.createElement("template");
  t.innerHTML = html.trim();
  return t.content.firstElementChild;
};
const button = (text, fn, ghost) => {
  const b = el(`<button type="button" class="qz-btn ${ghost ? "qz-ghost" : ""}"></button>`);
  b.textContent = text;
  b.addEventListener("click", fn);
  return b;
};
const srcLink = (q) => el(`<p class="rp-src"><a href="lesson.html?id=${q.lesson}&scena=${q.scene + 1}">Capitolo ${q.chapter}, ${q.sceneTitle}</a></p>`);

/** Una domanda alla volta. */
function runSession(items, onEnd) {
  let i = 0;
  let points = 0;
  const step = () => {
    view.innerHTML = "";
    if (i >= items.length) return onEnd(points, items.length);
    const q = items[i++];
    view.append(el(`<p class="rp-note">Domanda ${i} di ${items.length}</p>`));
    const next = el(`<div class="rp-row"></div>`);
    view.append(renderQuestion(q, { onDone: (g) => {
      points += g / 2;
      if (q.lesson) next.before(srcLink(q));
      const b = button(i === items.length ? "Fine" : "Avanti", step);
      next.append(b);
      b.focus({ preventScroll: true });
    } }), next);
    view.querySelector(".qz-form input")?.focus();
  };
  step();
}

function ended(points, n, again) {
  view.append(el(`<h2>${points} su ${n}</h2>`), el(`<p class="rp-note">${points / n >= 0.8 ? "Ottimo. Queste domande torneranno fra qualche giorno." : "Quelle sbagliate restano in coda per oggi: riprovale dopo aver rivisto la scena."}</p>`));
  const row = el(`<div class="rp-row"></div>`);
  row.append(button("Torna al ripasso", again));
  view.append(row);
}

const TABS = {
  oggi: ["Oggi", () => {
    const srs = loadSrs();
    const watched = loadProgress().watched;
    const due = bank.filter((q) => isDue(srs[q.key]));
    const fresh = bank.filter((q) => !srs[q.key] && watched[q.lesson]?.includes(q.scene));
    const items = [...shuffle(due), ...shuffle(fresh).slice(0, Math.max(0, 12 - due.length))].slice(0, 20);
    view.append(el(`<p class="rp-note">Le domande sbagliate tornano subito, quelle giuste dopo 1, 3, 7, 16 e 35 giorni.</p>`));
    const row = el(`<div class="rp-row"></div>`);
    if (items.length) row.append(button(`Inizia: ${items.length} domande`, () => runSession(items, (p, n) => ended(p, n, show))));
    else row.append(el(`<p class="rp-note">${Object.keys(srs).length ? "Per oggi hai finito." : "Guarda una scena, e qui troverai le sue domande."} Oppure scegli un capitolo qui sotto.</p>`));
    view.append(row, el("<h2>Per capitolo</h2>"));
    const rows = manifest.lessons.map((l) => {
      const qs = bank.filter((q) => q.lesson === l.id);
      const seen = qs.filter((q) => srs[q.key]);
      const solid = seen.filter((q) => srs[q.key].box >= 2).length;
      return `<tr><td>${l.chapter}. ${l.title}</td><td>${seen.length}/${qs.length}</td><td><span class="rp-bar" title="${solid} consolidate"><i style="width:${(100 * solid) / qs.length}%"></i></span></td><td><button type="button" class="rp-chip" data-l="${l.id}">Ripassa</button></td></tr>`;
    });
    const t = el(`<div class="rp-scroll"><table class="rp-table"><thead><tr><th>Capitolo</th><th>Viste</th><th>Consolidate</th><th></th></tr></thead><tbody>${rows.join("")}</tbody></table></div>`);
    t.addEventListener("click", (e) => {
      const id = e.target.dataset?.l;
      if (id) runSession(shuffle(bank.filter((q) => q.lesson === id)), (p, n) => ended(p, n, show));
    });
    view.append(t);
  }],

  esame: ["Simulazione", () => {
    const nMc = cfg.exam?.mc ?? 5;
    const nNum = cfg.exam?.num ?? 0;
    view.append(el(`<p class="rp-note">${cfg.exam?.note || "L'esame è orale, forse con un piccolo test a scelta multipla prima. Qui trovi 5 domande a crocette senza correzione immediata, poi 2 domande da orale."}</p>`));
    view.append(button("Inizia la simulazione", () => {
      view.innerHTML = "";
      const mc = shuffle(bank.filter((q) => q.type === "mc")).slice(0, nMc);
      const log = new Map();
      const box = el("<div></div>");
      const row = el(`<div class="rp-row"></div>`);
      mc.forEach((q) => box.append(renderQuestion(q, { silent: true, onDone: (g, a) => {
        log.set(q, [g, a]);
        if (log.size === mc.length) row.append(button("Consegna", () => {
          box.innerHTML = "";
          row.innerHTML = "";
          box.append(el(`<h2>Test: ${[...log.values()].filter((x) => x[0] === 2).length} su ${mc.length}</h2>`));
          mc.forEach((m) => {
            const [gr, ans] = log.get(m);
            const good = m.options.find((o) => o.ok);
            const d = el(`<section class="qz"><p class="qz-q"></p><div class="qz-why ${gr ? "is-ok" : "is-no"}"></div></section>`);
            $(".qz-q", d).textContent = m.q;
            $(".qz-why", d).textContent = `${gr ? "✓" : "✗"} La tua: ${ans}${gr ? "" : ` · Giusta: ${good.t}`} · ${good.why}`;
            box.append(d, srcLink(m));
            renderSlideMath(d);
          });
          row.append(button(nNum ? "Passa a esercizi e domande aperte" : "Passa all'orale", () => runSession([...shuffle(bank.filter((q) => q.type === "num")).slice(0, nNum), ...shuffle(bank.filter((q) => q.type === "oral")).slice(0, 2)], (p, n) => ended(p, n, show))));
          window.scrollTo(0, 0);
        }));
      } })));
      view.append(box, row);
    }));
    view.append(el(`<h2>${nNum ? "Solo domande aperte" : "Solo orale"}</h2>`), button("Una domanda a caso", () => runSession(shuffle(bank.filter((q) => q.type === "oral")).slice(0, 1), (p, n) => ended(p, n, show)), true));
  }],

  esercizi: ["Esercizi", () => {
    view.append(el(`<p class="rp-note">Numeri nuovi ogni volta, con lo svolgimento. Puoi scrivere decimali con punto o virgola, e frazioni come 1/3.</p>`));
    const chips = el(`<div class="rp-chips"></div>`);
    const box = el("<div></div>");
    let current = null;
    let streak = 0;
    const next = () => {
      const gen = current || EXERCISES[Math.floor(Math.random() * EXERCISES.length)];
      const row = el(`<div class="rp-row"></div>`);
      box.replaceChildren(el(`<p class="rp-note">Capitolo ${gen.ch}, ${gen.name}. Giuste di fila: ${streak}</p>`), renderQuestion(gen.make(), { onDone: (g) => {
        streak = g === 2 ? streak + 1 : 0;
        const b = button("Un altro", next);
        row.append(b);
        b.focus();
      } }), row);
      $("input", box)?.focus({ preventScroll: true });
    };
    [null, ...EXERCISES].forEach((g) => {
      const c = el(`<button type="button" class="rp-chip" aria-pressed="${!g}"></button>`);
      c.textContent = g ? g.name : "Misti";
      c.addEventListener("click", () => {
        chips.querySelectorAll("button").forEach((x) => x.setAttribute("aria-pressed", String(x === c)));
        current = g;
        next();
      });
      chips.append(c);
    });
    view.append(chips, box);
    next();
  }],

  formulario: ["Formulario", () => {
    const t = el(`<div class="rp-scroll"><table class="rp-table"><thead><tr><th>Concetto</th><th>Formula</th><th>Da ricordare</th></tr></thead><tbody></tbody></table></div>`);
    $("tbody", t).innerHTML = sheet.map((x) => `<tr><td>${x[0]}</td><td class="rp-f"><span>${x[1]}</span></td><td>${x[2]}</td></tr>`).join("");
    t.addEventListener("click", (e) => e.target.closest(".rp-f")?.classList.toggle("is-open"));
    const b = button("Copri le formule", () => {
      const on = t.classList.toggle("is-covered");
      t.querySelectorAll(".is-open").forEach((x) => x.classList.remove("is-open"));
      b.textContent = on ? "Scopri le formule" : "Copri le formule";
    });
    const row = el(`<div class="rp-row"></div>`);
    row.append(b, el(`<span class="rp-note" style="margin:0">Coperte, prova a scriverle su carta, poi clicca per controllare.</span>`));
    view.append(row, t);
    renderSlideMath(t);
  }],

  laboratori: ["Laboratori", () => {
    const theme = document.documentElement.dataset.theme;
    view.append(el(`<div class="rp-labs">${labs.map(([p, t, d]) => `<a href="labs/${p}.html?theme=${theme}"><strong>${t}</strong><span>${d}</span></a>`).join("")}</div>`));
  }]
};

const tabs = $("#rp-tabs");
Object.entries(TABS).forEach(([id, [name]]) => {
  const b = el(`<button type="button" class="rp-tab" role="tab" data-id="${id}">${name}</button>`);
  b.addEventListener("click", () => (location.hash === `#${id}` ? show() : (location.hash = id)));
  tabs.append(b);
});

function show() {
  const id = TABS[location.hash.slice(1)] ? location.hash.slice(1) : "oggi";
  tabs.querySelectorAll(".rp-tab").forEach((b) => b.setAttribute("aria-selected", String(b.dataset.id === id)));
  view.innerHTML = "";
  TABS[id][1]();
}
window.addEventListener("hashchange", show);
show();
