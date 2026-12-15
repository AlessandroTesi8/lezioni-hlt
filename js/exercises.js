// Esercizi numerici infiniti: ogni generatore estrae dati nuovi e restituisce domanda, valore e svolgimento.
const ri = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
const pick = (a) => a[Math.floor(Math.random() * a.length)];
const r = (v, d = 3) => Number(v.toFixed(d));
const num = (q, value, why, unit = "", tol) => ({ type: "num", q, value: r(value, 4), tol: tol ?? Math.max(0.011, Math.abs(value) * 0.006), unit, why });
const sg = (v) => (v < 0 ? `(${v})` : `${v}`);
const sig = (z) => 1 / (1 + Math.exp(-z));
const soft = (z) => { const e = z.map(Math.exp), s = e.reduce((a, b) => a + b, 0); return e.map((x) => x / s); };

export const EXERCISES = [
  { id: "utf8", ch: 3, name: "Byte in UTF-8", make() {
    const [w, n, t] = pick([["perché", 7, "cinque lettere ASCII e una è da 2 byte"], ["città", 6, "quattro ASCII e una à da 2 byte"], ["naïve", 6, "quattro ASCII e una ï da 2 byte"], ["caffè", 6, "quattro ASCII e una è da 2 byte"], ["ciao", 4, "tutte ASCII"], ["ok👍", 6, "due ASCII e un'emoji da 4 byte"]]);
    return num(`Quanti byte occupa «${w}» in UTF-8?`, n, `${t}: \\(${n}\\) byte.`, "byte", 0);
  } },
  { id: "edit", ch: 6, name: "Distanza di edit", make() {
    const [a, b] = pick([["casa", "cosa"], ["gatto", "ratti"], ["mare", "amare"], ["leda", "deal"], ["drive", "brief"], ["sole", "suola"], ["porta", "torta"], ["treno", "terno"]]);
    const D = Array.from({ length: a.length + 1 }, (_, i) => Array.from({ length: b.length + 1 }, (_, j) => (i === 0 ? j : j === 0 ? i : 0)));
    for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) D[i][j] = Math.min(D[i - 1][j] + 1, D[i][j - 1] + 1, D[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 2));
    const v = D[a.length][b.length];
    return num(`Distanza minima di edit fra «${a}» e «${b}» (inserire 1, cancellare 1, sostituire 2)?`, v, `Ultima riga della tabella: \\(${D[a.length].join(",\\;")}\\). Il risultato è \\(${v}\\).`, "", 0);
  } },
  { id: "bigram", ch: 7, name: "Bigrammi con add-k", make() {
    const c = ri(0, 8), n = ri(10, 40), V = pick([10, 20, 50, 100]), k = pick([0, 1, 0.5]), v = (c + k) / (n + k * V);
    return num(`\\(C(w_{n-1}w_n)=${c}\\), \\(C(w_{n-1})=${n}\\), \\(|V|=${V}\\), \\(k=${k}\\). Probabilità del bigramma?`, v, `\\(\\frac{${c}+${k}}{${n}+${k}\\cdot${V}}=${r(v, 4)}\\).`, "", 0.002);
  } },
  { id: "perplexity", ch: 8, name: "Perplexity", make() {
    const p = Array.from({ length: pick([2, 3, 4]) }, () => pick([0.5, 0.25, 0.2, 0.1, 0.125, 0.8])), P = p.reduce((a, b) => a * b, 1), v = P ** (-1 / p.length);
    return num(`Una sequenza ha probabilità condizionate \\(${p.join(",\\;")}\\). Quanto vale la perplexity?`, v, `Prodotto \\(${r(P, 6)}\\), elevato a \\(-1/${p.length}\\): \\(${r(v)}\\).`);
  } },
  { id: "interp", ch: 9, name: "Interpolazione", make() {
    const [a, b, c] = pick([[0.5, 0.3, 0.2], [0.6, 0.3, 0.1], [0.4, 0.4, 0.2]]), p = [pick([0, 0.5, 0.2]), pick([0.1, 0.3]), pick([0.01, 0.05])], v = a * p[0] + b * p[1] + c * p[2];
    return num(`\\(\\lambda=(${a},${b},${c})\\) per trigramma, bigramma, unigramma, con probabilità \\(${p.join(",\\;")}\\). Probabilità interpolata?`, v, `\\(${a}\\cdot${p[0]}+${b}\\cdot${p[1]}+${c}\\cdot${p[2]}=${r(v, 4)}\\).`, "", 0.002);
  } },
  { id: "entropia", ch: 10, name: "Entropia in bit", make() {
    const p = pick([[0.5, 0.5], [0.5, 0.25, 0.25], [0.25, 0.25, 0.25, 0.25], [0.8, 0.2], [0.9, 0.1], [0.5, 0.25, 0.125, 0.125]]), v = -p.reduce((a, x) => a + x * Math.log2(x), 0);
    return num(`Entropia in bit di \\([${p}]\\)?`, v, `\\(-\\sum p\\log_2p=${r(v)}\\). Perplexity \\(2^H=${r(2 ** v, 2)}\\).`, "bit");
  } },
  { id: "logistica", ch: 12, name: "Loss e gradiente logistico", make() {
    const w = [ri(-2, 2), ri(-2, 2)], x = [ri(0, 3), ri(0, 3)], b = pick([-1, 0, 0.5, 1]), y = ri(0, 1), z = w[0] * x[0] + w[1] * x[1] + b, p = sig(z);
    if (Math.random() < 0.5) { const v = -Math.log(y ? p : 1 - p); return num(`\\(w=[${w}]\\), \\(x=[${x}]\\), \\(b=${b}\\), \\(y=${y}\\). Cross-entropy (ln)?`, v, `\\(z=${z}\\), \\(\\hat y=${r(p)}\\), loss \\(=${r(v)}\\).`); }
    const v = (p - y) * x[0]; return num(`\\(w=[${w}]\\), \\(x=[${x}]\\), \\(b=${b}\\), \\(y=${y}\\). Gradiente rispetto a \\(w_1\\)?`, v, `\\(z=${z}\\), \\(\\hat y=${r(p)}\\), \\((\\hat y-y)x_1=${r(p - y)}\\cdot${x[0]}=${r(v)}\\).`);
  } },
  { id: "softmax", ch: 13, name: "Softmax", make() {
    const z = Array.from({ length: 3 }, () => ri(-2, 3)), v = soft(z)[0];
    return num(`Softmax di \\([${z}]\\): prima componente?`, v, `\\(e^{${z[0]}}/(${z.map((x) => `e^{${x}}`).join("+")})=${r(v)}\\).`, "", 0.004);
  } },
  { id: "f1", ch: 13, name: "Precision, recall, F1", make() {
    const tp = ri(5, 60), fp = ri(0, 40), fn = ri(0, 40), p = tp / (tp + fp), q = tp / (tp + fn), [n, v] = pick([["la precision", p], ["la recall", q], ["la F1", (2 * p * q) / (p + q)]]);
    return num(`TP \\(${tp}\\), FP \\(${fp}\\), FN \\(${fn}\\). Quanto vale ${n}?`, v, `\\(P=${r(p)}\\), \\(R=${r(q)}\\), \\(F_1=${r((2 * p * q) / (p + q))}\\).`, "", 0.004);
  } },
  { id: "coseno", ch: 17, name: "Coseno", make() {
    const a = [ri(1, 5), ri(0, 5), ri(0, 3)], b = [ri(0, 5), ri(1, 5), ri(0, 3)], d = a.reduce((s, x, i) => s + x * b[i], 0), v = d / (Math.hypot(...a) * Math.hypot(...b));
    return num(`Coseno fra \\([${a}]\\) e \\([${b}]\\)?`, v, `Prodotto \\(${d}\\), norme \\(${r(Math.hypot(...a))}\\) e \\(${r(Math.hypot(...b))}\\): \\(${r(v)}\\).`, "", 0.004);
  } },
  { id: "tfidf", ch: 18, name: "tf-idf", make() {
    const c = pick([1, 2, 5, 10, 20, 100]), N = pick([100, 1000, 37]), df = pick([1, 5, 10, 37]), v = (1 + Math.log10(c)) * Math.log10(N / df);
    return num(`Conteggio \\(${c}\\), \\(N=${N}\\) documenti, \\(df=${df}\\). Peso tf-idf (log in base 10)?`, v, `\\((1+\\log_{10}${c})\\cdot\\log_{10}(${N}/${df})=${r(1 + Math.log10(c))}\\cdot${r(Math.log10(N / df))}=${r(v)}\\).`);
  } },
  { id: "ppmi", ch: 18, name: "PPMI", make() {
    const pw = pick([0.1, 0.2, 0.25]), pc = pick([0.1, 0.2, 0.4]), j = pick([0.01, 0.04, 0.05, 0.08]), v = Math.max(0, Math.log2(j / (pw * pc)));
    return num(`\\(P(w)=${pw}\\), \\(P(c)=${pc}\\), \\(P(w,c)=${j}\\). PPMI?`, v, `\\(\\log_2(${j}/${r(pw * pc, 4)})=${r(Math.log2(j / (pw * pc)))}\\), tagliato a zero se negativo: \\(${r(v)}\\).`);
  } },
  { id: "parametri", ch: 21, name: "Parametri di una rete", make() {
    const a = pick([10, 50, 100, 300]), h = pick([20, 64, 100]), o = pick([2, 3, 10]), v = a * h + h + h * o + o;
    return num(`Rete con ${a} ingressi, ${h} unità nascoste, ${o} uscite, bias compresi. Quanti parametri?`, v, `\\((${a}\\cdot${h}+${h})+(${h}\\cdot${o}+${o})=${v}\\).`, "", 0);
  } },
  { id: "attention", ch: 23, name: "Peso di attention", make() {
    const s = [ri(0, 4), ri(0, 4), ri(0, 4)], d = pick([1, 4, 16]), v = soft(s.map((x) => x / Math.sqrt(d)))[0];
    return num(`Prodotti \\(q\\cdot k=[${s}]\\), \\(d_k=${d}\\). Peso del primo token?`, v, `Dividi per \\(\\sqrt{${d}}=${Math.sqrt(d)}\\), poi softmax: \\(${r(v)}\\).`, "", 0.004);
  } },
  { id: "temperatura", ch: 26, name: "Temperatura", make() {
    const u = [ri(1, 4), ri(0, 3), 0], t = pick([0.5, 1, 2]), v = soft(u.map((x) => x / t))[0];
    return num(`Logit \\([${u}]\\), temperatura \\(\\tau=${t}\\). Probabilità del primo token?`, v, `\\(\\text{softmax}([${u.map((x) => x / t)}])_1=${r(v)}\\).`, "", 0.004);
  } },
  { id: "kv", ch: 28, name: "Cache KV", make() {
    const L = pick([12, 32, 80]), d = pick([768, 4096, 5120]), N = pick([1024, 2048, 4096]), v = (2 * L * N * d * 2) / 1e9;
    return num(`${L} strati, \\(d=${d}\\), ${N} token, 2 byte per numero, chiavi e valori di dimensione totale \\(d\\). Cache in GB (\\(10^9\\))?`, v, `\\(2\\cdot${L}\\cdot${N}\\cdot${d}\\cdot2=${r(v)}\\) GB.`, "GB");
  } },
  { id: "lora", ch: 30, name: "Parametri di LoRA", make() {
    const k = pick([768, 1024, 4096]), d = pick([768, 1024, 4096]), q = pick([4, 8, 16, 64]), v = q * (k + d);
    return num(`Matrice \\(${k}\\times${d}\\), rango \\(${q}\\). Quanti parametri allena LoRA?`, v, `\\(${q}(${k}+${d})=${v}\\), il \\(${r((100 * v) / (k * d), 2)}\\%\\).`, "", 0);
  } },
  { id: "bt", ch: 31, name: "Bradley-Terry", make() {
    const a = ri(-4, 6) / 2, b = ri(-4, 6) / 2, s = sig(a - b), L = Math.random() < 0.5, v = L ? -Math.log(s) : s;
    return num(`\\(r(o_w)=${a}\\), \\(r(o_l)=${b}\\). ${L ? "Loss del reward model" : "Probabilità che vinca \\(o_w\\)"}?`, v, `\\(\\sigma(${a}-${sg(b)})=${r(s)}\\), loss \\(${r(-Math.log(s))}\\).`);
  } },
  { id: "grpo", ch: 32, name: "Vantaggio GRPO", make() {
    const n = pick([4, 5, 8, 10]), c = ri(1, n - 1), m = c / n, s = Math.sqrt(m * (1 - m)), v = (1 - m) / s;
    return num(`${n} risposte, ${c} corrette (reward 1 o 0). Vantaggio di una corretta, con std di popolazione?`, v, `Media \\(${r(m)}\\), std \\(${r(s)}\\): \\((1-${r(m)})/${r(s)}=${r(v)}\\).`);
  } },
  { id: "ap", ch: 36, name: "Average precision", make() {
    let s; do s = Array.from({ length: 6 }, () => (Math.random() < 0.45 ? "R" : "N")); while (!s.includes("R"));
    let h = 0; const t = []; s.forEach((c, i) => { if (c === "R") t.push(`${++h}/${i + 1}`); }); const v = t.reduce((a, x) => { const [p, q] = x.split("/"); return a + p / q; }, 0) / h;
    return num(`Lista: ${s.join(" ")}. Tutti i pertinenti sono qui. Quanto vale AP?`, v, `\\((${t.join("+")})/${h}=${r(v)}\\).`, "", 0.004);
  } },
  { id: "lstm", ch: 39, name: "Contesto della LSTM", make() {
    const c = ri(-4, 6) / 2, f = pick([0, 0.2, 0.5, 0.9, 1]), i = pick([0, 0.5, 1]), g = pick([-0.8, -0.5, 0.5, 0.8]), v = f * c + i * g;
    return num(`\\(c_{t-1}=${c}\\), \\(f=${f}\\), \\(i=${i}\\), \\(g=${g}\\). Quanto vale \\(c_t\\)?`, v, `\\(${f}\\cdot${sg(c)}+${i}\\cdot${sg(g)}=${r(v)}\\).`, "", 0.006);
  } },
  { id: "kernel", ch: 42, name: "Uscita di un SSM", make() {
    const A = pick([0.5, 0.2, 0.8]), B = pick([1, 0.5]), C = pick([1, 2]), x = [ri(0, 3), ri(0, 3), ri(0, 3)], v = C * B * (x[2] + A * x[1] + A * A * x[0]);
    return num(`\\(\\bar A=${A}\\), \\(\\bar B=${B}\\), \\(C=${C}\\), \\(h_{-1}=0\\), \\(x=[${x}]\\). Quanto vale \\(y_2\\)?`, v, `Filtro \\([${[0, 1, 2].map((k) => r(C * B * A ** k))}]\\): \\(y_2=K_0x_2+K_1x_1+K_2x_0=${r(v)}\\).`);
  } },
];
