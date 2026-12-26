import fs from "fs";
import path from "path";

const sourceRoot =
  "C:/Users/mateo/OneDrive/Desktop/stitch_premios_liga_football_awards/stitch_premios_liga_football_awards";
const projectRoot = path.resolve(import.meta.dirname, "..");

const desktopLinks = {
  inicio: "/",
  "centro-de-premios": "/premios.html",
  toty: "/toty.html",
  "balon-de-oro": "/balon-de-oro.html",
  "guante-de-oro": "/guante-de-oro.html",
  "premio-aura": "/premio-aura.html",
  "premio-socrates": "/premio-socrates.html",
  resultados: "/resultados.html",
  "resumen-de-votacion": "/resumen.html",
  "credencial-resultados": "/credencial.html",
};

const mobileLinks = {
  inicio: "/m/index.html",
  premios: "/m/index.html",
  cedula: "/m/resumen.html",
  credencial: "/m/credencial.html",
  "en-vivo": "/m/resultados.html",
  "toty-xi": "/m/toty.html",
  "gala-oro": "/m/balon-de-oro.html",
  "mis-votos": "/m/resumen.html",
  "premios-especiales": "/m/premio-aura.html",
  "perfil-votante": "/m/credencial.html",
  "votacion-premio-aura-mobile": "/m/premio-aura.html",
  "votacion-guante-de-oro-mobile": "/m/guante-de-oro.html",
  "premio-socrates": "/m/premio-socrates.html",
  toty: "/m/toty.html",
  "balon-de-oro": "/m/balon-de-oro.html",
  "guante-de-oro": "/m/guante-de-oro.html",
  "premio-aura": "/m/premio-aura.html",
  "centro-de-premios": "/m/index.html",
  resultados: "/m/resultados.html",
  "resumen-de-votacion": "/m/resumen.html",
  "credencial-resultados": "/m/credencial.html",
};

const desktopJumps = [
  ["CONFIRMAR Y EMITIR MI VOTO DEFINITIVO", "/credencial.html"],
  ["CONFIRMAR PREMIO SÓCRATES Y CONTINUAR", "/resumen.html"],
  ["CONFIRMAR VOTO AURA", "/resumen.html"],
];

const mobileJumps = [
  ["Armar Once Ideal", "/m/toty.html"],
  ["Votar Balón de Oro", "/m/balon-de-oro.html"],
  ["Elegir Portero", "/m/guante-de-oro.html"],
  ["Votar Aura", "/m/premio-aura.html"],
  ["Votar Sócrates", "/m/premio-socrates.html"],
  ["Comenzar Votación Oficial", "/m/toty.html"],
  ["GUARDAR ONCE TOTY Y CONTINUAR", "/m/balon-de-oro.html"],
  ["Confirmar Podio y Continuar", "/m/guante-de-oro.html"],
  ["CONFIRMAR PORTERO Y CONTINUAR", "/m/premio-aura.html"],
  ["PASAR A RESUMEN", "/m/resumen.html"],
  ["CONFIRMAR PREMIO SÓCRATES", "/m/resumen.html"],
  ["CONFIRMAR Y EMITIR", "/m/credencial.html"],
];

const pages = [
  ["index.html", "inicio_football_awards", "/", "/m/index.html", "Football Awards", false],
  ["premios.html", "centro_de_premios_football_awards", "/premios.html", "/m/index.html", "Centro de Premios · Football Awards", false],
  ["toty.html", "votaci_n_toty_build_your_team_of_the_year", "/toty.html", "/m/toty.html", "TOTY · Football Awards", false],
  ["balon-de-oro.html", "votaci_n_bal_n_de_oro_the_golden_ball", "/balon-de-oro.html", "/m/balon-de-oro.html", "Balón de Oro · Football Awards", false],
  ["guante-de-oro.html", "votaci_n_guante_de_oro_golden_glove", "/guante-de-oro.html", "/m/guante-de-oro.html", "Guante de Oro · Football Awards", false],
  ["premio-aura.html", "votaci_n_premio_aura_the_aura_award", "/premio-aura.html", "/m/premio-aura.html", "Premio Aura · Football Awards", false],
  ["premio-socrates.html", "votaci_n_premio_s_crates_the_s_crates_award", "/premio-socrates.html", "/m/premio-socrates.html", "Premio Sócrates · Football Awards", false],
  ["resultados.html", "resultados_y_escrutinio_en_vivo_con_part_culas_y_microinteracciones", "/resultados.html", "/m/resultados.html", "Resultados · Football Awards", false],
  ["resumen.html", "resumen_de_votaci_n_football_awards", "/resumen.html", "/m/resumen.html", "Resumen de votación · Football Awards", false],
  ["credencial.html", "voto_confirmado_y_celebraci_n_football_awards", "/credencial.html", "/m/credencial.html", "Voto confirmado · Football Awards", false],
  ["m/index.html", "inicio_y_centro_de_premios_mobile", "/", "/m/index.html", "Football Awards", true],
  ["m/toty.html", "cancha_t_ctica_toty_mobile", "/toty.html", "/m/toty.html", "TOTY · Football Awards", true],
  ["m/balon-de-oro.html", "votaci_n_bal_n_de_oro_mobile", "/balon-de-oro.html", "/m/balon-de-oro.html", "Balón de Oro · Football Awards", true],
  ["m/guante-de-oro.html", "votaci_n_guante_de_oro_mobile", "/guante-de-oro.html", "/m/guante-de-oro.html", "Guante de Oro · Football Awards", true],
  ["m/premio-aura.html", "votaci_n_premio_aura_mobile", "/premio-aura.html", "/m/premio-aura.html", "Premio Aura · Football Awards", true],
  ["m/premio-socrates.html", "votaci_n_premio_s_crates_mobile", "/premio-socrates.html", "/m/premio-socrates.html", "Premio Sócrates · Football Awards", true],
  ["m/resultados.html", "resultados_y_escrutinio_en_vivo_mobile", "/resultados.html", "/m/resultados.html", "Resultados · Football Awards", true],
  ["m/resumen.html", "resumen_de_votaci_n_mobile", "/resumen.html", "/m/resumen.html", "Resumen de votación · Football Awards", true],
  ["m/credencial.html", "voto_confirmado_y_credencial_mobile", "/credencial.html", "/m/credencial.html", "Voto confirmado · Football Awards", true],
];

function rewriteAnchors(html, map) {
  return html.replace(/<a\b[^>]*>/g, (tag) => {
    const match = tag.match(/data-path="([^"]+)"/);
    if (!match || !map[match[1]]) return tag;
    const href = map[match[1]];
    if (tag.includes("href=")) return tag.replace(/href="[^"]*"/, `href="${href}"`);
    return tag.replace("<a", `<a href="${href}"`);
  });
}

function viewportScript(desktop, mobile) {
  return `<script>(function(){var desktop=${JSON.stringify(desktop)};var mobile=${JSON.stringify(mobile)};function same(url){var path=location.pathname;if(url==="/")return path==="/"||path==="/index.html";return path===url;}function go(){var narrow=window.matchMedia("(max-width: 1023px)").matches;if(narrow&&!same(mobile))location.replace(mobile);else if(!narrow&&!same(desktop))location.replace(desktop);}go();window.matchMedia("(max-width: 1023px)").addEventListener("change",go);})();</script>`;
}

function jumpScript(jumps) {
  return `<script>(function(){var routes=${JSON.stringify(jumps)};document.addEventListener("click",function(e){var el=e.target&&e.target.closest?e.target.closest("button"):null;if(!el)return;var text=(el.textContent||"").replace(/\\s+/g," ").trim();for(var i=0;i<routes.length;i++){if(text.indexOf(routes[i][0])!==-1){location.href=routes[i][1];return;}}});})();</script>`;
}

for (const [out, folder, desktop, mobile, title, isMobile] of pages) {
  const source = path.join(sourceRoot, folder, "code.html");
  let html = fs.readFileSync(source, "utf8");
  html = rewriteAnchors(html, isMobile ? mobileLinks : desktopLinks);
  const head = `<head>${viewportScript(desktop, mobile)}<title>${title}</title>`;
  html = html.replace("<head>", head);
  html = html.replace("</body>", `${jumpScript(isMobile ? mobileJumps : desktopJumps)}</body>`);
  const destination = path.join(projectRoot, out);
  fs.mkdirSync(path.dirname(destination), { recursive: true });
  fs.writeFileSync(destination, html);
  console.log("wrote", out);
}
