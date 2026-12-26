import fs from "fs";
import path from "path";

const root = path.resolve(import.meta.dirname, "..");
const files = [];

function walk(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === "node_modules" || entry.name === "dist" || entry.name === ".cursor") continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full);
    else if (entry.name.endsWith(".html")) files.push(full);
  }
}
walk(root);

const phrases = [
  [
    "Transmisión en directo para 190 países desde el Kongresshaus de Zúrich el próximo 15 de diciembre de 2024.",
    "La gala es en Argentina VDR, del 26 al 27 de diciembre de 2026, con cierre a las 12:00 de la noche.",
  ],
  [
    "Con tu boleta certificada entras automáticamente en la tómbola oficial por <strong class=\"text-primary font-semibold\">2 entradas VIP All-Access</strong> a la gala en el Théâtre du Châtelet de París, con vuelos transatlánticos en clase business y hospedaje 5 estrellas.",
    "Con tu boleta certificada entras automáticamente en la tómbola oficial por <strong class=\"text-primary font-semibold\">2 entradas VIP All-Access</strong> a la gala en Argentina VDR, del 26 al 27 de diciembre de 2026.",
  ],
  [
    "Votaciones oficiales abiertas a nivel mundial — Cierre improrrogable",
    "Del 26 al 27 de diciembre de 2026 — Cierre el 27 a las 12:00",
  ],
  [
    "GALA INTERNACIONAL DE SUFRAGIO • 2025",
    "26 Y 27 DE DICIEMBRE DE 2026 • ARGENTINA VDR",
  ],
  [
    "¿Querés asistir a la Gala en París?",
    "¿Querés asistir a la Gala en Argentina VDR?",
  ],
  [
    "Cédula completa sellada (5 categorías) criptográficamente para la gala del Théâtre du Châtelet, París.",
    "Cédula completa sellada (5 categorías) criptográficamente para la gala en Argentina VDR, del 26 al 27 de diciembre de 2026.",
  ],
  [
    "del Théâtre du Châtelet de París",
    "de Argentina VDR",
  ],
  [
    "en el Théâtre du Châtelet de París",
    "en Argentina VDR",
  ],
  [
    "Théâtre du Châtelet de París",
    "Argentina VDR",
  ],
  [
    "Théâtre du Châtelet, París",
    "Argentina VDR",
  ],
  [
    "Théâtre du Châtelet",
    "Argentina VDR",
  ],
  [
    "Kongresshaus de Zúrich",
    "Argentina VDR",
  ],
  [
    "gala de Zúrich",
    "gala en Argentina VDR",
  ],
  [
    "Gala Théâtre du Châtelet, París",
    "Gala en Argentina VDR",
  ],
  [
    "París-Zúrich",
    "Argentina VDR",
  ],
  [
    "Nodo Zurich Online Certificado",
    "Nodo Argentina VDR Certificado",
  ],
  [
    "Sorteo Presencial París",
    "Sorteo Presencial Argentina VDR",
  ],
  [
    "Sorteo VIP de París",
    "Sorteo VIP de Argentina VDR",
  ],
  [
    "Gala Oficial del Balón de Oro en París",
    "Gala Oficial del Balón de Oro en Argentina VDR",
  ],
  [
    "Gala Oficial 2024-25 • París",
    "Gala Oficial 2026 • Argentina VDR",
  ],
  [
    "París • 2024",
    "Argentina VDR • 2026",
  ],
  [
    "PARÍS 2024",
    "ARGENTINA VDR",
  ],
  [
    "ESCRUTINIO EN VIVO • PARÍS 2024",
    "ESCRUTINIO EN VIVO • ARGENTINA VDR",
  ],
  [
    "#884-PARIS2024",
    "#884-ARVDR2026",
  ],
  [
    "VOTE-2024-PAR",
    "VOTE-2026-AR",
  ],
  [
    "in Paris ceremony",
    "en la gala de Argentina VDR",
  ],
  [
    "at the Ballon d'Or ceremony in Paris",
    "en la gala de Argentina VDR",
  ],
  [
    "Cierre de votación: <span class=\"text-primary font-bold\">4d 18h 22m</span>",
    "Cierre de votación: <span class=\"text-primary font-bold\" data-countdown=\"chip\">26–27 dic</span>",
  ],
  [
    ">04:18:22<",
    " data-countdown=\"clock\">--:--:--<",
  ],
];

const countdownScript = `<script>
(function () {
  var end = new Date("2026-12-28T03:00:00.000Z");
  function parts() {
    var diff = Math.max(0, end.getTime() - Date.now());
    return {
      days: Math.floor(diff / 86400000),
      hours: Math.floor((diff % 86400000) / 3600000),
      minutes: Math.floor((diff % 3600000) / 60000),
      seconds: Math.floor((diff % 60000) / 1000)
    };
  }
  function pad(n) { return String(n).padStart(2, "0"); }
  function tick() {
    var t = parts();
    var days = document.getElementById("countdown-days");
    var hours = document.getElementById("countdown-hours");
    var minutes = document.getElementById("countdown-minutes");
    var seconds = document.getElementById("countdown-seconds");
    if (days) days.textContent = pad(t.days);
    if (hours) hours.textContent = pad(t.hours);
    if (minutes) minutes.textContent = pad(t.minutes);
    if (seconds) seconds.textContent = pad(t.seconds);
    document.querySelectorAll("[data-countdown='chip']").forEach(function (el) {
      el.textContent = t.days + "d " + pad(t.hours) + "h " + pad(t.minutes) + "m";
    });
    document.querySelectorAll("[data-countdown='clock']").forEach(function (el) {
      el.textContent = t.days + "d " + pad(t.hours) + "h";
    });
  }
  tick();
  setInterval(tick, 1000);
})();
</script>`;

function protect(html) {
  const saved = [];
  const guarded = html.replace(/Euro 2024|Eurocopa 2024|Copa América 2024|Champions League 2024|UEFA Champions League 2024/g, (match) => {
    const token = `@@KEEP${saved.length}@@`;
    saved.push(match);
    return token;
  });
  return { guarded, saved };
}

function restore(html, saved) {
  return html.replace(/@@KEEP(\d+)@@/g, (_, index) => saved[Number(index)]);
}

for (const file of files) {
  let html = fs.readFileSync(file, "utf8");
  const original = html;
  for (const [from, to] of phrases) html = html.split(from).join(to);

  const { guarded, saved } = protect(html);
  html = guarded;
  html = html.replaceAll("2024-25", "2026");
  html = html.replaceAll("2024–25", "2026");
  html = html.replaceAll("© 2025", "© 2026");
  html = html.replaceAll(" 2024", " 2026");
  html = html.replaceAll("2024", "2026");
  html = html.replaceAll("AURA 2025", "AURA 2026");
  html = html.replaceAll("SUFRAGIO • 2025", "SUFRAGIO • 2026");
  html = restore(html, saved);

  if (html.includes("initCountdown")) {
    html = html.replace(
      /<script>\s*\/\/ Cuenta regresiva dinámica[\s\S]*?<\/script>/,
      countdownScript,
    );
  } else if (html.includes("data-countdown") && !html.includes("2026-12-28T03:00:00.000Z")) {
    html = html.replace("</body>", `${countdownScript}</body>`);
  }

  if (html !== original) {
    fs.writeFileSync(file, html);
    console.log("updated", path.relative(root, file));
  }
}
