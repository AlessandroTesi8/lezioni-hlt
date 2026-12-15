// Piccoli attrezzi comuni ai laboratori di HLT.
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = (s) => String(s).replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" })[c]);
const f2 = (v, d = 2) => (Number.isFinite(v) ? v.toFixed(d) : v > 0 ? "∞" : "—");
const softmax = (z, t = 1) => {
  const m = Math.max(...z);
  const e = z.map((x) => Math.exp((x - m) / t));
  const s = e.reduce((a, b) => a + b, 0);
  return e.map((x) => x / s);
};
const on = (ids, fn) => {
  ids.split(" ").forEach((i) => document.getElementById(i).addEventListener("input", fn));
  fn();
};
const val = (id) => {
  const e = document.getElementById(id);
  const o = document.getElementById(id + "o");
  if (o) o.value = e.value;
  return e.type === "checkbox" ? e.checked : e.type === "range" || e.type === "number" ? Number(e.value) : e.value;
};
/** Barre orizzontali: righe [etichetta, valore fra 0 e 1, colore facoltativo, testo facoltativo]. */
const bars = (el, rows, max = 1) => {
  el.innerHTML = rows.map(([l, v, c, t]) => `<div class="hb"><span>${esc(l)}</span><i><b style="width:${Math.min(100, (100 * v) / max)}%;background:${c || "var(--blue)"}"></b></i><em>${t ?? f2(v, 3)}</em></div>`).join("");
};
/** Tabella numerica: celle come stringhe HTML. */
const table = (el, head, rows) => {
  el.innerHTML = `<table class="t"><tr>${head.map((h) => `<th>${h}</th>`).join("")}</tr>${rows.map((r) => `<tr>${r.map((c, i) => (i ? `<td>${c}</td>` : `<th>${c}</th>`)).join("")}</tr>`).join("")}</table>`;
};
/** Grafico a linee su canvas: series = [{f|pts, color}], range = [x0, x1, y0, y1]. */
const plot = (cv, series, [x0, x1, y0, y1], { marks = [], xl = "", yl = "" } = {}) => {
  const c = cv.getContext("2d"), W = cv.width, H = cv.height, P = 34;
  const X = (x) => P + ((x - x0) / (x1 - x0)) * (W - P - 10), Y = (y) => H - P + 8 - ((y - y0) / (y1 - y0)) * (H - P - 12);
  c.clearRect(0, 0, W, H);
  c.fillStyle = "#fff"; c.fillRect(0, 0, W, H);
  c.strokeStyle = "#c9ccd1"; c.fillStyle = "#5c6168"; c.font = "12px sans-serif"; c.lineWidth = 1;
  c.beginPath(); c.moveTo(P, 8); c.lineTo(P, H - P + 8); c.lineTo(W - 8, H - P + 8); c.stroke();
  for (let i = 0; i <= 4; i++) {
    const x = x0 + ((x1 - x0) * i) / 4, y = y0 + ((y1 - y0) * i) / 4;
    c.fillText(+x.toFixed(2), X(x) - 8, H - P + 22); c.fillText(+y.toFixed(2), 2, Y(y) + 4);
  }
  c.fillText(xl, W - 10 - c.measureText(xl).width, H - P + 2); c.fillText(yl, P + 6, 16);
  c.save(); c.beginPath(); c.rect(P, 4, W - P, H - P + 5); c.clip();
  series.forEach((s) => {
    c.strokeStyle = s.color; c.lineWidth = s.w || 2; c.beginPath();
    const pts = s.pts || Array.from({ length: 240 }, (_, i) => { const x = x0 + ((x1 - x0) * i) / 239; return [x, s.f(x)]; });
    pts.forEach(([x, y], i) => (i ? c.lineTo(X(x), Y(y)) : c.moveTo(X(x), Y(y))));
    c.stroke();
  });
  marks.forEach(([x, y, color, t]) => { c.fillStyle = color; c.beginPath(); c.arc(X(x), Y(y), 5, 0, 7); c.fill(); if (t) c.fillText(t, X(x) + 8, Y(y) - 6); });
  c.restore();
  return { X, Y, inv: (px, py) => [x0 + ((px - P) / (W - P - 10)) * (x1 - x0), y0 + ((H - P + 8 - py) / (H - P - 12)) * (y1 - y0)] };
};
document.head.insertAdjacentHTML("beforeend", `<style>
.hb{display:grid;grid-template-columns:minmax(70px,130px) 1fr 74px;gap:8px;align-items:center;margin:4px 0;font-size:14px}
.hb span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.hb i{height:14px;background:var(--soft);border-radius:4px;overflow:hidden}.hb b{display:block;height:100%}.hb em{font:13px ui-monospace,Consolas,monospace;text-align:right}
.tok{display:inline-block;padding:2px 7px;margin:2px;border-radius:5px;border:1px solid var(--line);background:var(--soft);font-family:ui-monospace,Consolas,monospace}
.tok.n{background:var(--acc);color:#fff;border-color:var(--acc)}:root[data-theme=carbon] .tok.n,:root[data-theme=arcade] .tok.n{color:#111}
textarea{font:14px/1.5 ui-monospace,Consolas,monospace;width:100%;min-height:74px;border:1px solid var(--line);border-radius:6px;padding:8px;background:var(--card);color:var(--ink)}
table.t td.p,table.t td.hit{background:color-mix(in srgb,var(--acc) 30%,transparent);font-weight:700}table.t td.g{color:var(--mute)}
.scroll{overflow-x:auto}mark{background:color-mix(in srgb,var(--acc) 35%,transparent);color:inherit;border-radius:3px}
input[type=number]{font:inherit;width:84px;padding:4px 6px;border:1px solid var(--line);border-radius:6px;background:var(--card);color:var(--ink)}
</style>`);
