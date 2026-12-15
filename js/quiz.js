// Domande (scelta multipla, numeriche, orali) + ripasso spaziato Leitner in localStorage.
import { renderSlideMath } from "./math.js";

const DAYS = [0, 1, 3, 7, 16, 35];
const today = () => Math.floor((Date.now() - new Date().getTimezoneOffset() * 60000) / 864e5);
let ns = "lectio";

export function setQuizNamespace(slug) {
  if (slug) ns = slug.replace(/[^a-z0-9_-]+/gi, "_").toLowerCase();
}

export function loadSrs() {
  try {
    return JSON.parse(localStorage.getItem(`${ns}_srs_v1`)) || {};
  } catch {
    return {};
  }
}

/** grade: 0 sbagliata, 1 a metà, 2 giusta */
export function recordAnswer(key, grade) {
  if (!key) return;
  const srs = loadSrs();
  const c = srs[key] || { box: 0, seen: 0, ok: 0 };
  c.box = grade === 2 ? Math.min(DAYS.length - 1, c.box + 1) : grade === 1 ? Math.max(1, c.box) : 0;
  c.seen += 1;
  c.ok += grade / 2;
  c.due = today() + DAYS[c.box];
  srs[key] = c;
  try {
    localStorage.setItem(`${ns}_srs_v1`, JSON.stringify(srs));
  } catch {}
}

export const isDue = (c) => Boolean(c) && c.due <= today();

export const esc = (s) => String(s).replace(/&(?![a-z#0-9]+;)/gi, "&amp;").replace(/</g, "&lt;");

export function shuffle(a) {
  const r = [...a];
  for (let i = r.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [r[i], r[j]] = [r[j], r[i]];
  }
  return r;
}

export function parseNumber(s) {
  const t = String(s).trim().replace(/\s+/g, "").replace(",", ".").replace("−", "-");
  const f = t.match(/^(-?\d+(?:\.\d+)?)\/(\d+(?:\.\d+)?)$/);
  return f ? Number(f[1]) / Number(f[2]) : t === "" ? NaN : Number(t);
}

/**
 * Disegna una domanda. opts: { silent: niente correzione subito (simulazione), onDone(grade, risposta) }
 */
export function renderQuestion(item, opts = {}) {
  const el = document.createElement("section");
  el.className = `qz qz-${item.type}`;
  el.innerHTML = `<p class="qz-q">${esc(item.q)}</p><div class="qz-body"></div><div class="qz-why" role="status" hidden></div>`;
  const body = el.querySelector(".qz-body");
  const why = el.querySelector(".qz-why");
  let done = false;

  const finish = (grade, answer, html) => {
    if (done) return;
    done = true;
    el.dataset.grade = grade;
    if (!opts.silent) {
      why.innerHTML = html;
      why.hidden = false;
      why.className = `qz-why ${grade === 2 ? "is-ok" : grade === 0 ? "is-no" : ""}`;
      renderSlideMath(why);
    }
    recordAnswer(item.key, grade);
    opts.onDone?.(grade, answer);
  };

  if (item.type === "mc") {
    const options = shuffle(item.options);
    const good = options.find((o) => o.ok);
    options.forEach((o) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "qz-opt";
      b.innerHTML = esc(o.t);
      b.addEventListener("click", () => {
        if (done) return;
        body.querySelectorAll(".qz-opt").forEach((x, i) => {
          x.disabled = true;
          if (!opts.silent && options[i].ok) x.classList.add("is-ok");
        });
        b.classList.add(opts.silent ? "is-picked" : o.ok ? "is-ok" : "is-no");
        finish(o.ok ? 2 : 0, o.t, `<strong>${o.ok ? "Giusto." : "Non è questa."}</strong> ${esc(o.why)}${o.ok ? "" : `<br>${esc(good.why)}`}${item.why ? `<br>${esc(item.why)}` : ""}`);
      });
      body.append(b);
    });
  } else if (item.type === "num") {
    const f = document.createElement("form");
    f.className = "qz-form";
    f.innerHTML = `<input type="text" inputmode="text" autocomplete="off" aria-label="La tua risposta" placeholder="numero" /><span>${esc(item.unit || "")}</span><button class="qz-btn" type="submit">Controlla</button>`;
    const inp = f.querySelector("input");
    f.addEventListener("submit", (e) => {
      e.preventDefault();
      if (done) return;
      const v = parseNumber(inp.value);
      if (!Number.isFinite(v)) {
        inp.focus();
        inp.classList.add("is-no");
        return;
      }
      const ok = Math.abs(v - item.value) <= item.tol + 1e-9;
      inp.classList.remove("is-no");
      inp.classList.add(opts.silent ? "is-picked" : ok ? "is-ok" : "is-no");
      inp.disabled = true;
      f.querySelector("button").disabled = true;
      finish(ok ? 2 : 0, inp.value, `<strong>${ok ? "Giusto." : `Risposta: ${item.value}${item.unit ? ` ${esc(item.unit)}` : ""}.`}</strong> ${item.html || esc(item.why)}`);
    });
    body.append(f);
  } else {
    body.innerHTML = `<p class="qz-hint">Rispondi ad alta voce, come all'orale. Poi confronta.</p><button class="qz-btn" type="button">Mostra la risposta modello</button>`;
    body.querySelector("button").addEventListener("click", () => {
      body.innerHTML = `<div class="qz-model">${esc(item.why)}</div><p class="qz-hint">Com'è andata?</p><div class="qz-grades"></div>`;
      [["Da rifare", 0], ["A metà", 1], ["Bene", 2]].forEach(([t, g]) => {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "qz-btn qz-ghost";
        b.textContent = t;
        b.addEventListener("click", () => {
          if (done) return;
          body.querySelectorAll(".qz-grades button").forEach((x) => (x.disabled = true));
          b.classList.add("is-picked");
          finish(g, t, ["La rivedrai oggi stesso.", "La rivedrai domani.", "Torna fra qualche giorno."][g]);
        });
        body.querySelector(".qz-grades").append(b);
      });
      renderSlideMath(body);
    });
  }
  renderSlideMath(el);
  return el;
}
