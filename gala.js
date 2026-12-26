(function () {
  var PROFILE = "gala-2026:perfil:";
  var ACTIVE = "gala-2026:perfil-activo";
  var voter = null;
  var siteRoot = new URL(/\/m\/[^/]*$/.test(location.pathname) ? "../" : "./", location.href);
  var sitePath = "/" + location.pathname.slice(siteRoot.pathname.length);
  var motion = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function readProfile(key) {
    if (!key) return null;
    var saved = localStorage.getItem(PROFILE + key);
    return saved ? JSON.parse(saved) : null;
  }

  function load() {
    return voter ? voter.boleta : {};
  }

  function save(ballot) {
    if (!voter || locked()) return;
    var updated = Object.assign({}, voter, { boleta: ballot });
    localStorage.setItem(PROFILE + voter.key, JSON.stringify(updated));
    voter = updated;
    paintProgress(ballot);
  }

  function locked() {
    if (!voter) return false;
    var saved = readProfile(voter.key);
    if (!saved || !saved.sellado) return false;
    voter = saved;
    toast("Este perfil ya emitió su boleta.");
    return true;
  }

  function mobile() {
    return sitePath.indexOf("/m/") === 0;
  }

  function go(desktop, mob) {
    location.href = new URL((mobile() ? mob : desktop).slice(1), siteRoot).href;
  }

  function cardUrl(filename) {
    var directory = import.meta.env ? "cartas/" : "public/cartas/";
    return new URL(directory + filename, siteRoot).href;
  }

  function text(el) {
    return (el && (el.innerText || el.textContent) || "").replace(/\s+/g, " ").trim();
  }

  function toast(message) {
    var el = document.getElementById("gala-toast");
    if (!el) return;
    el.textContent = message;
    el.classList.add("on");
    clearTimeout(toast.timer);
    toast.timer = setTimeout(function () {
      el.classList.remove("on");
    }, 2400);
  }

  function progress(ballot) {
    var n = 0;
    if (ballot.toty && ballot.toty.length) n += 1;
    if (ballot.podio && (ballot.podio[1] || ballot.podio[2] || ballot.podio[3])) n += 1;
    if (ballot.guante) n += 1;
    if (ballot.aura) n += 1;
    if (ballot.socrates) n += 1;
    return n;
  }

  function paintProgress(ballot) {
    ballot = ballot || load();
    var label = progress(ballot) + "/5";
    document.querySelectorAll("span, strong, p").forEach(function (el) {
      if (el.children.length) return;
      var value = el.textContent.trim();
      if (/^\d\/5(\s+Votos)?$/.test(value)) el.textContent = value.replace(/^\d\/5/, label);
    });
    var podio = ballot.podio || {};
    var ranks = [1, 2, 3].filter(function (rank) { return podio[rank]; });
    var values = {
      progreso: label,
      once: (ballot.toty || []).length + "/11",
      podio: ranks.length + "/3",
      puesto1: podio[1] || "Sin asignar",
      puesto2: podio[2] || "Sin asignar",
      puesto3: podio[3] || "Sin asignar",
      guante: ballot.guante || "Sin elección",
      aura: ballot.aura || "Sin elección",
      socrates: ballot.socrates ? "1/1 asignado" : "0/1 asignado"
    };
    document.querySelectorAll("[data-vote-value]").forEach(function (el) {
      el.textContent = values[el.getAttribute("data-vote-value")];
    });
  }

  function category() {
    var path = location.pathname.split("/").pop();
    if (path.indexOf("toty") !== -1) return "toty";
    if (path.indexOf("balon") !== -1) return "balon";
    if (path.indexOf("guante") !== -1) return "guante";
    if (path.indexOf("aura") !== -1) return "aura";
    if (path.indexOf("socrates") !== -1) return "socrates";
    return "";
  }

  function looksLikeName(value) {
    if (!value || value.length < 3 || value.length > 42) return false;
    if (!/[A-Za-zÁÉÍÓÚÑáéíóúñ]{3,}/.test(value)) return false;
    if (/2026|premio|bal[oó]n|guante|once|toty|galard[oó]n|resumen|resultado|l[ií]nea|escrutinio|build your|categor[ií]as|goles|asist/i.test(value)) return false;
    return true;
  }

  function playerName(el) {
    var node = el;
    var depth = 0;
    while (node && depth < 8) {
      var heads = node.querySelectorAll("h1, h2, h3, h4, .font-headline-sm, .font-headline-lg, .font-title-md, .font-label-md");
      for (var i = 0; i < heads.length; i++) {
        if (el.contains(heads[i])) continue;
        var value = text(heads[i]);
        if (looksLikeName(value)) return value;
      }
      node = node.parentElement;
      depth += 1;
    }
    return "";
  }

  function playerCards() {
    var found = [];
    document.querySelectorAll("h2, h3, h4, .font-headline-sm").forEach(function (heading) {
      if (!looksLikeName(text(heading))) return;
      var el = heading.parentElement;
      var guard = 0;
      while (el && el.parentElement && guard < 7) {
        var siblings = Array.prototype.filter.call(el.parentElement.children, function (child) {
          return child.querySelector && child.querySelector("button, img") && child.querySelector("h2, h3, h4, .font-headline-sm");
        });
        if (siblings.length >= 3 && el.querySelector("button, img")) {
          found.push(el);
          return;
        }
        el = el.parentElement;
        guard += 1;
      }
    });
    return Array.from(new Set(found));
  }

  function hashOf(ballot) {
    var source = JSON.stringify(ballot || {});
    var hash = 2166136261;
    for (var i = 0; i < source.length; i++) {
      hash ^= source.charCodeAt(i);
      hash = Math.imul(hash, 16777619);
    }
    var hex = (hash >>> 0).toString(16).padStart(8, "0");
    return "GALA-2026-" + hex + "-" + source.length.toString(16);
  }

  function download(filename, content, type) {
    var blob = new Blob([content], { type: type });
    var url = URL.createObjectURL(blob);
    var link = document.createElement("a");
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(function () {
      URL.revokeObjectURL(url);
    }, 1000);
  }

  function copyText(value) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(value).then(
        function () {
          toast("Copiado");
        },
        function () {
          toast(value);
        }
      );
      return;
    }
    toast(value);
  }

  function share(textValue) {
    var payload = {
      title: "Football Awards 2026",
      text: textValue,
      url: location.href
    };
    if (navigator.share) {
      navigator.share(payload).catch(function () {});
      return;
    }
    copyText(payload.title + " — " + payload.url);
  }

  function modal(title, body) {
    var root = document.getElementById("gala-modal");
    if (!root) return;
    root.querySelector("[data-gala-title]").textContent = title;
    root.querySelector("[data-gala-body]").textContent = body;
    root.hidden = false;
    var close = root.querySelector("[data-gala-close]");
    if (close) close.focus();
  }

  function closeModal() {
    var root = document.getElementById("gala-modal");
    if (root) root.hidden = true;
  }

  var legal = {
    "reglamento de votación 2026": "La gala es en Argentina VDR. La votación abre el 26 de diciembre de 2026 y cierra el 27 de diciembre a las 12:00 de la noche. Cada boleta incluye el once ideal, el podio del Balón de Oro, el Guante de Oro, el Premio Aura y el Premio Sócrates.",
    "ponderación de votos (prensa & fanáticos)": "Cada perfil guarda sus propias selecciones y su boleta emitida en este navegador.",
    "criterios de elegibilidad": "Entran los futbolistas nominados de la edición 2026. Las fichas mantienen las actuaciones históricas que ya figuran en cada candidatura.",
    "verificación criptográfica de balotas": "Cada perfil guarda sus propias selecciones y su boleta emitida en este navegador.",
    "aviso de privacidad y cookies": "Cada perfil guarda sus propias selecciones y su boleta emitida en este navegador.",
    "términos": "El voto es personal: un nombre, una boleta. Podés modificar cada premio hasta confirmar y emitir. Después el voto queda cerrado.",
    "privacidad": "Cada perfil guarda sus propias selecciones y su boleta emitida en este navegador.",
    "prensa oficial": "Prensa de la gala Football Awards 2026, sede Argentina VDR. El calendario oficial es del 26 al 27 de diciembre, con cierre a las 12:00."
  };

  function legalText(label) {
    var key = label.toLowerCase();
    if (legal[key]) return legal[key];
    var keys = Object.keys(legal);
    for (var i = 0; i < keys.length; i++) {
      if (key.indexOf(keys[i].slice(0, 12)) !== -1) return legal[keys[i]];
    }
    return "Football Awards 2026 se vota del 26 al 27 de diciembre, con cierre a las 12:00, en Argentina VDR.";
  }

  function routeFor(label) {
    var value = label.toLowerCase();
    if (/once|toty/.test(value)) return ["/toty.html", "/m/toty.html"];
    if (/podio|bal[oó]n/.test(value)) return ["/balon-de-oro.html", "/m/balon-de-oro.html"];
    if (/portero|guante/.test(value)) return ["/guante-de-oro.html", "/m/guante-de-oro.html"];
    if (/aura/.test(value)) return ["/premio-aura.html", "/m/premio-aura.html"];
    if (/s[oó]crates/.test(value)) return ["/premio-socrates.html", "/m/premio-socrates.html"];
    if (/campo/.test(value)) return ["/toty.html", "/m/toty.html"];
    if (/c[eé]dula|verificar/.test(value)) return ["/credencial.html", "/m/credencial.html"];
    if (/editar/.test(value)) return ["/premios.html", "/m/index.html"];
    return null;
  }

  function contextText(el) {
    var node = el;
    var depth = 0;
    while (node && depth < 7) {
      var value = text(node);
      if (/toty|bal[oó]n|guante|aura|s[oó]crates|portero|once|podio/i.test(value) && value.length < 900) return value;
      node = node.parentElement;
      depth += 1;
    }
    return text(el);
  }

  function markPicked(button) {
    var node = button;
    var best = null;
    for (var depth = 0; node && depth < 8; depth += 1) {
      var heads = node.querySelectorAll("h2, h3, h4, .font-headline-sm");
      var count = 0;
      for (var i = 0; i < heads.length; i += 1) {
        if (!button.contains(heads[i]) && looksLikeName(text(heads[i]))) count += 1;
      }
      if (count === 1) best = node;
      if (count > 1) break;
      node = node.parentElement;
    }
    if (best) best.classList.add("gala-picked");
  }

  var POS = { EI: 1, ED: 1, DC: 1, MC: 1, MCD: 1, MCO: 1, DFC: 1, LI: 1, LD: 1, DF: 1, POR: 1, GK: 1 };
  var POS_LABEL = {
    EI: "EXTREMO IZQUIERDO (EI)",
    ED: "EXTREMO DERECHO (ED)",
    DC: "DELANTERO CENTRO (DC)",
    MC: "MEDIOCENTRO (MC)",
    MCD: "MEDIO DEFENSIVO (MCD)",
    MCO: "MEDIO OFENSIVO (MCO)",
    DFC: "DEFENSA CENTRAL (DFC)",
    LI: "LATERAL IZQUIERDO (LI)",
    LD: "LATERAL DERECHO (LD)",
    POR: "PORTERO (POR)"
  };
  var chosenSlot = null;
  var pendingRank = "";
  var slotOriginals = [];

  function esc(value) {
    return String(value || "").replace(/[&<>"']/g, function (ch) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch];
    });
  }

  function surname(name) {
    var clean = String(name || "").replace(/\./g, " ").replace(/\s+/g, " ").trim();
    var end = clean.lastIndexOf(" ");
    return end === -1 ? clean : clean.slice(end + 1);
  }

  function shortClub(club) {
    if (!club) return "";
    var part = String(club).split("•")[0].trim();
    return part.length > 18 ? part.slice(0, 16) : part;
  }

  function cardOf(button) {
    var node = button;
    for (var depth = 0; node && depth < 7; depth += 1) {
      if (node !== button && node.querySelector && node.querySelector("img")) {
        var buttons = node.querySelectorAll("button");
        if (buttons.length >= 1 && buttons.length <= 4 && text(node).length < 900) return node;
      }
      node = node.parentElement;
    }
    return button ? button.parentElement : null;
  }

  function photoOf(card) {
    if (!card) return "";
    var imgs = card.querySelectorAll("img");
    for (var i = 0; i < imgs.length; i += 1) {
      var alt = ((imgs[i].getAttribute("data-alt") || "") + " " + (imgs[i].alt || "")).toLowerCase();
      if (/fondo carta|insignia|escudo|trofeo|holographic|carta oficial|carta insignia|emblema/.test(alt)) continue;
      if (imgs[i].src) return imgs[i].src;
    }
    return "";
  }

  function profileFrom(button) {
    var card = cardOf(button);
    var player = { name: playerName(button) || "", img: "", ovr: "", pos: "", club: "", line: "" };
    if (!card) return player;
    player.img = photoOf(card);
    var nodes = card.querySelectorAll("h1, h2, h3, h4, .font-headline-sm, .font-headline-lg, .font-title-md, .font-label-md, span, p");
    for (var i = 0; i < nodes.length; i += 1) {
      if (button && button.contains(nodes[i])) continue;
      if (nodes[i].children.length && !/H[1-4]/.test(nodes[i].tagName)) continue;
      var value = text(nodes[i]);
      if (!player.ovr && /^(7\d|8\d|9\d)$/.test(value)) player.ovr = value;
      var compact = value.toUpperCase().replace(/\s+/g, "");
      if (!player.pos && POS[compact]) player.pos = compact === "GK" ? "POR" : compact;
      else if (!player.pos && /^(EI|ED|DC|MC|MCD|MCO|DFC|LI|LD|POR)\//.test(compact)) player.pos = compact.split("/")[0];
      if (!player.name && looksLikeName(value) && !POS[value.toUpperCase()]) player.name = value;
      if (!player.line && /•/.test(value) && value.length > 4 && value.length < 64 && /[A-Za-zÁÉÍÓÚáéíóúñ]{3,}/.test(value)) player.line = value;
      else if (!player.club && value.length > 2 && value.length < 32 && /madrid|barcelona|liverpool|city|arsenal|bayern|villa|dortmund|psg|milan|inter|juventus|atl[eé]tico|nassr|united|chelsea|tottenham|leipzig|porto|benfica|sevilla|betis|villarreal|roma|napoli|lille|monaco/.test(value.toLowerCase())) player.club = value;
    }
    if (!player.club && player.line) player.club = shortClub(player.line);
    if (!player.pos) {
      var blob = text(card).toLowerCase();
      if (/portero|guardameta|arquero/.test(blob)) player.pos = "POR";
      else if (/extremo derecho/.test(blob)) player.pos = "ED";
      else if (/extremo izquierdo/.test(blob)) player.pos = "EI";
      else if (/delantero/.test(blob)) player.pos = "DC";
      else if (/mediocamp|volante|centrocamp/.test(blob)) player.pos = "MC";
      else if (/defensa|lateral/.test(blob)) player.pos = "DFC";
    }
    return player;
  }

  function codeFrom(el) {
    var spans = el.querySelectorAll("span");
    for (var i = 0; i < spans.length; i += 1) {
      if (spans[i].children.length) continue;
      var value = text(spans[i]).toUpperCase().replace(/\s+/g, " ");
      if (POS[value]) return value;
      var elegir = value.match(/ELEGIR\s+([A-Z]{2,3})/);
      if (elegir && POS[elegir[1]]) return elegir[1];
      var plus = value.match(/^\+\s*([A-Z]{2,3})$/);
      if (plus && POS[plus[1]]) return plus[1];
    }
    return "";
  }

  function slotList() {
    var found = [];
    document.querySelectorAll("div").forEach(function (el) {
      if (!/\bflex-col\b/.test(el.className) || !/\bitems-center\b/.test(el.className)) return;
      if (el.querySelector("button")) return;
      if (!codeFrom(el)) return;
      found.push(el);
    });
    found = found.filter(function (el) {
      return !found.some(function (other) { return other !== el && other.contains(el); });
    });
    found.forEach(function (el, index) {
      el.setAttribute("data-gala-index", String(index));
      el.setAttribute("data-gala-code", codeFrom(el));
      if (slotOriginals[index] == null) slotOriginals[index] = el.innerHTML;
    });
    return found;
  }

  function slotAt(node) {
    var el = node && node.nodeType === 1 ? node : node && node.parentElement;
    while (el) {
      if (el.hasAttribute && el.hasAttribute("data-gala-index")) return el;
      el = el.parentElement;
    }
    return null;
  }

  function labelNodes(el) {
    if (el.querySelector("[data-gala-name]")) return;
    var imgs = el.querySelectorAll("img");
    for (var i = 0; i < imgs.length; i += 1) {
      var alt = ((imgs[i].getAttribute("data-alt") || "") + " " + (imgs[i].alt || "")).toLowerCase();
      if (/insignia|escudo|trofeo|holographic|carta|emblema/.test(alt)) continue;
      imgs[i].setAttribute("data-gala-photo", "");
      break;
    }
    var ovr = null;
    var name = null;
    var club = null;
    el.querySelectorAll("span").forEach(function (span) {
      if (span.children.length || /material-symbols/.test(span.className)) return;
      var value = text(span);
      if (!ovr && /^(7\d|8\d|9\d)$/.test(value)) {
        ovr = span;
        return;
      }
      if (POS[value.toUpperCase()] || /ELEGIR/.test(value.toUpperCase())) return;
      if (!name && value.length >= 2 && value.length <= 24 && /[A-Za-zÁÉÍÓÚáéíóúñ]/.test(value)) {
        name = span;
        return;
      }
      if (name && !club && value.length >= 2 && value.length <= 28) club = span;
    });
    if (ovr) ovr.setAttribute("data-gala-ovr", "");
    if (name) name.setAttribute("data-gala-name", "");
    if (club) club.setAttribute("data-gala-club", "");
  }

  function paintSlot(el, player) {
    var code = el.getAttribute("data-gala-code") || player.pos || "";
    if (!el.querySelector("img")) {
      el.innerHTML =
        '<div class="relative w-16 h-20 sm:w-20 sm:h-24 rounded-lg bg-surface-container-high/90 overflow-hidden shadow-[0_0_20px_rgba(233,195,73,0.45)] flex flex-col justify-between p-1">' +
        '<div class="flex items-center justify-between w-full px-1"><span class="font-headline-sm text-[11px] text-primary font-bold" data-gala-ovr>' + esc(player.ovr || "–") + "</span>" +
        '<span class="font-label-sm text-[9px] text-on-surface-variant uppercase">' + esc(code) + "</span></div>" +
        '<img class="w-12 h-12 sm:w-14 sm:h-14 mx-auto object-cover rounded-full" data-gala-photo alt="" src="' + esc(player.img || "") + '">' +
        '<span class="font-label-sm text-[10px] text-on-surface text-center truncate w-full font-bold uppercase" data-gala-name>' + esc(surname(player.name).toUpperCase()) + "</span></div>" +
        '<span class="mt-1 font-label-sm text-[10px] text-tertiary bg-surface-container-lowest/80 px-2 py-0.5 rounded" data-gala-club>' + esc(shortClub(player.club).toUpperCase()) + "</span>";
      return;
    }
    labelNodes(el);
    var photo = el.querySelector("[data-gala-photo]");
    var name = el.querySelector("[data-gala-name]");
    var ovr = el.querySelector("[data-gala-ovr]");
    var club = el.querySelector("[data-gala-club]");
    if (photo && player.img) photo.src = player.img;
    if (name) {
      var shown = surname(player.name);
      name.textContent = name.textContent === name.textContent.toUpperCase() ? shown.toUpperCase() : shown;
    }
    if (ovr && player.ovr) ovr.textContent = player.ovr;
    if (club && player.club) {
      var shownClub = shortClub(player.club);
      club.textContent = club.textContent === club.textContent.toUpperCase() ? shownClub.toUpperCase() : shownClub;
    }
  }

  var LIGA = [
    { n: "Gabriel Gómez", club: "Boca Juniors", pos: "POR", rol: "Portero", img: "11" },
    { n: "Axel Bedogni", club: "River Plate", pos: "POR", rol: "Portero", img: "18" },
    { n: "Franco Bedogni", club: "Boca Juniors", pos: "POR", rol: "Portero", img: "12" },
    { n: "Mateo Liendo", club: "San Lorenzo", pos: "DF", rol: "Defensa", img: "03" },
    { n: "Tomás Liendo", club: "Boca Juniors", pos: "DF", rol: "Defensa", img: "01" },
    { n: "José Gómez", club: "Boca Juniors", pos: "DF", rol: "Defensa", img: "07" },
    { n: "Dylan Delogu", club: "Boca Juniors", pos: "DF", rol: "Defensa", img: "15" },
    { n: "Facundo Duarte", club: "River Plate", pos: "DF", rol: "Defensa", img: "14" },
    { n: "Juan Cruz", club: "Talleres", pos: "MC", rol: "Mediocampista", img: "06" },
    { n: "Cristian Windholz", club: "Boca Juniors", pos: "MC", rol: "Mediocampista", img: "16" },
    { n: "Gonzalo Liendo", club: "Racing", pos: "MC", rol: "Mediocampista", img: "09" },
    { n: "Fernando Matías", club: "Boca Juniors", pos: "MC", rol: "Mediocampista", img: "13" },
    { n: "Genaro Liendo", club: "River Plate", pos: "MC", rol: "Mediocampista", img: "10" },
    { n: "Homero Acosta", club: "River Plate", pos: "DC", rol: "Delantero", img: "08" },
    { n: "Kevin González", club: "Boca Juniors", pos: "DC", rol: "Delantero", img: "05" },
    { n: "Lautaro Molina", club: "River Plate", pos: "DC", rol: "Delantero", img: "04" },
    { n: "Ramiro Pérez", club: "River Plate", pos: "DC", rol: "Delantero", img: "02" },
    { n: "Chufi", club: "Gimnasia de Esgrima", pos: "DC", rol: "Delantero", img: "17" }
  ];

  function pitchNodes() {
    var found = [];
    document.querySelectorAll("div").forEach(function (el) {
      if (!/\bflex-col\b/.test(el.className) || !/\bitems-center\b/.test(el.className)) return;
      if (el.querySelector("button")) return;
      if (!codeFrom(el)) return;
      found.push(el);
    });
    return found.filter(function (el) {
      return !found.some(function (other) { return other !== el && other.contains(el); });
    });
  }

  function blankPitch() {
    pitchNodes().forEach(function (el) {
      if (!el.querySelector("img")) return;
      var code = codeFrom(el) || "POS";
      el.innerHTML = '<div class="relative w-16 h-20 rounded-lg bg-secondary-container/10 flex flex-col items-center justify-center p-2"><span class="material-symbols-outlined text-tertiary text-[24px]">add_circle</span><span class="font-label-sm text-[10px] text-tertiary font-bold mt-1 text-center uppercase">+ ELEGIR ' + code + '</span></div><span class="mt-1 font-label-sm text-[10px] text-primary uppercase">Vacante</span>';
    });
  }

  function voteButtons(kind) {
    var buttons = Array.prototype.filter.call(document.querySelectorAll("button"), function (button) {
      var value = text(button).toLowerCase();
      if (kind === "toty") return /agregar al once|en lista de espera|sustituir/.test(value);
      if (kind === "balon") return /asignar al podio/.test(value) || value === "cambiar";
      if (kind === "guante") return /elegir guardameta|seleccionar como guante/.test(value);
      if (kind === "aura") return /asignar voto aura/.test(value) || button.closest("#candidatesList");
      if (kind === "socrates") return /seleccionar nominado/.test(value) || button.classList.contains("select-btn");
      return false;
    });
    if (kind === "balon") {
      var assigned = buttons.filter(function (button) { return /asignar al podio/.test(text(button).toLowerCase()); });
      if (assigned.length >= 2) return assigned;
    }
    return buttons;
  }

  function cardRoot(button) {
    var card = button.closest("article, .keeper-card, .candidate-card, .nominee-card");
    if (card) return card;
    var node = button.parentElement;
    var guard = 0;
    while (node && guard < 6) {
      if (node.querySelector && node.querySelector("img") && node.querySelector("h2, h3, h4, span")) return node;
      node = node.parentElement;
      guard += 1;
    }
    return button.parentElement;
  }

  function slotFits(code, pos) {
    if (!code || !pos) return false;
    if (code === pos) return true;
    if ((pos === "DF" || pos === "DFC" || pos === "LI" || pos === "LD") && /^(DFC|LI|LD|DF)$/.test(code)) return true;
    if ((pos === "DC" || pos === "EI" || pos === "ED") && /^(DC|EI|ED)$/.test(code)) return true;
    if ((pos === "MC" || pos === "MCD" || pos === "MCO") && /^(MC|MCD|MCO)$/.test(code)) return true;
    return false;
  }

  function ligaCard(player, kind) {
    var src = cardUrl((kind === "toty" ? "totys_" : "premios_") + player.img + ".png");
    var label = kind === "toty"
      ? (mobile() ? "Sustituir" : "AGREGAR AL ONCE")
      : kind === "balon"
        ? "ASIGNAR AL PODIO"
        : kind === "guante"
          ? "ELEGIR GUARDAMETA"
          : kind === "aura"
            ? "ASIGNAR VOTO AURA"
            : "SELECCIONAR NOMINADO";
    var width = mobile() && kind === "toty" ? " w-full" : "";
    return '<article data-liga="1" class="nominee-card rounded-xl bg-surface-container-high p-3 flex flex-col gap-2' + width + '">'
      + '<img alt="Carta de ' + esc(player.n) + '" class="w-full h-44 object-contain bg-surface-container-lowest rounded-lg" src="' + src + '">'
      + '<h3 class="font-headline-sm text-on-surface font-bold uppercase leading-tight">' + esc(player.n) + "</h3>"
      + '<p class="font-body-sm text-on-surface-variant">' + esc(player.club) + " • " + esc(player.rol) + " • ARG</p>"
      + '<span class="font-label-sm uppercase tracking-wider text-primary">' + player.pos + "</span>"
      + '<button type="button" class="mt-auto py-2 rounded bg-primary text-on-primary font-label-md uppercase font-bold">' + label + "</button>"
      + "</article>";
  }

  function mountLiga() {
    var kind = category();
    if (!kind || document.querySelector("[data-liga]")) return;
    var list = LIGA.filter(function (player) { return kind !== "guante" || player.pos === "POR"; });
    var html = list.map(function (player) { return ligaCard(player, kind); }).join("");
    var known = null;
    if (kind === "guante") known = document.getElementById("nominees-container");
    if (kind === "aura") known = document.getElementById("candidatesList");
    if (kind === "socrates") {
      var named = document.getElementById("nominees-list");
      if (named) known = named.querySelector("[class*='gap-2.5']") || named;
    }
    if (known) {
      known.innerHTML = html;
      return;
    }
    var buttons = voteButtons(kind);
    if (buttons.length < 2) return;
    var cards = [];
    buttons.forEach(function (button) {
      var card = cardRoot(button);
      if (card && cards.indexOf(card) === -1) cards.push(card);
    });
    if (cards.length < 2) return;
    var parent = cards[0].parentElement;
    if (!parent || parent.tagName === "BODY") return;
    if (!cards.every(function (card) { return card.parentElement === parent; })) return;
    var kids = Array.prototype.slice.call(parent.children);
    var cardish = kids.length > 1 && kids.every(function (el) {
      return el.querySelector && (el.querySelector("img") || el.querySelector("button"));
    });
    if (cardish && parent.tagName !== "MAIN") {
      parent.innerHTML = html;
      if (mobile() && kind === "toty") parent.className = "grid grid-cols-2 gap-2";
      return;
    }
    var box = document.createElement("div");
    box.className = "grid grid-cols-1 gap-3";
    box.innerHTML = html;
    parent.insertBefore(box, cards[0]);
    cards.forEach(function (card) { if (card.parentElement) card.remove(); });
  }

  function scrubFiction() {
    var re = /vin[ií]cius|haaland|bellingham|mbapp|courtois|alisson|ederson|kobel|yamal|de bruyne|r[uü]diger|saliba|carvajal|davies|valenzuela|dibu|rodri|rashford|putellas|osimhen|kvaratskhelia|donnarumma|neuer|modri[cć]|sadio/i;
    var club = /real madrid|manchester|bayern|borussia|instituto vini|aston villa/i;
    document.querySelectorAll("h1, h2, h3, h4, h5, span, p, b, strong").forEach(function (el) {
      if (el.closest("[data-liga]")) return;
      if (el.querySelector("h1, h2, h3, h4, h5")) return;
      var value = text(el);
      if (!value || value.length > 70) return;
      var named = re.test(value);
      var branded = club.test(value);
      if (!named && !branded) return;
      if (el.children.length && !/^H[1-5]$/.test(el.tagName)) return;
      el.textContent = named ? "Sin elección" : "Sin club";
    });
    document.querySelectorAll("img").forEach(function (img) {
      if (img.closest("[data-liga]")) return;
      var blob = ((img.alt || "") + " " + (img.getAttribute("data-alt") || "")).toLowerCase();
      if (re.test(blob) || club.test(blob)) img.src = cardUrl("vacio-premio.png");
    });
  }

  function blankFocus() {
    var ballot = load();
    var kind = category();
    if (!kind || kind === "toty") return;
    var picked = kind === "balon"
      ? ballot.podio && (ballot.podio[1] || ballot.podio[2] || ballot.podio[3])
      : ballot[kind];
    if (picked) return;
    ["spotlight-name", "active-nominee-name", "active-nominee-org", "dock-selected-name"].forEach(function (id) {
      var node = document.getElementById(id);
      if (node) node.textContent = id.indexOf("org") !== -1 ? "" : "Sin elección";
    });
    var photo = document.getElementById("spotlight-image");
    if (photo) photo.src = cardUrl("vacio-premio.png");
    ["1", "2", "3"].forEach(function (rank) {
      var box = findRankBox(rank);
      if (box && box.name) box.name.textContent = "Sin elección";
      if (box && box.sub) box.sub.textContent = "Sin asignar";
      if (box && box.img) box.img.src = cardUrl("vacio-premio.png");
    });
    if (kind === "socrates") paintCausa(null);
  }

  function updateMeters() {
    var slots = slotList();
    if (!slots.length) return;
    var filled = 0;
    var groups = { POR: 0, DEF: 0, MED: 0, DEL: 0 };
    var totals = { POR: 0, DEF: 0, MED: 0, DEL: 0 };
    var vacant = 0;
    slots.forEach(function (el) {
      var code = el.getAttribute("data-gala-code") || "";
      var group = code === "POR" ? "POR" : /DFC|LI|LD|DF/.test(code) ? "DEF" : /MC|MCD|MCO/.test(code) ? "MED" : "DEL";
      totals[group] += 1;
      if (el.querySelector("img")) {
        filled += 1;
        groups[group] += 1;
      } else vacant += 1;
    });
    document.querySelectorAll("span").forEach(function (span) {
      if (span.children.length) return;
      var value = text(span);
      if (/^\d+\s*\/\s*11$/.test(value)) span.textContent = filled + " / 11";
      var pill = value.match(/^(POR|DEF|MED|DEL):\s*\d+\/\d+$/);
      if (pill && totals[pill[1]]) span.textContent = pill[1] + ": " + groups[pill[1]] + "/" + totals[pill[1]];
      if (/^\d+\s+Vacantes?$/i.test(value)) span.textContent = vacant + (vacant === 1 ? " Vacante" : " Vacantes");
      if (/ONCE TOTY:\s*\d+\s*\/\s*11/i.test(value)) span.textContent = "TU ONCE TOTY: " + filled + "/11 SELECCIONADOS";
      if (/Faltan \d+/.test(value)) span.textContent = "(Faltan " + vacant + " para cerrar la balota)";
    });
    document.querySelectorAll("div").forEach(function (el) {
      if (el.parentElement && /\bw-36\b/.test(el.parentElement.className) && /\bh-2\b/.test(el.parentElement.className)) {
        el.style.width = Math.round((filled / Math.max(slots.length, 1)) * 100) + "%";
      }
    });
  }

  function setChosen(slot) {
    chosenSlot = slot;
    document.querySelectorAll("[data-gala-index]").forEach(function (el) {
      el.classList.remove("gala-slot-on");
    });
    slot.classList.add("gala-slot-on");
    var code = slot.getAttribute("data-gala-code") || "";
    document.querySelectorAll("strong").forEach(function (el) {
      if (el.parentElement && /SELECCIONANDO/.test(text(el.parentElement))) el.textContent = POS_LABEL[code] || code;
    });
    toast("Posición " + code);
  }

  function placeToty(player) {
    var slots = slotList();
    var ballot = load();
    if (!slots.length) {
      ballot.toty = ballot.toty || [];
      if (ballot.toty.indexOf(player.name) === -1 && ballot.toty.length < 11) ballot.toty.push(player.name);
      save(ballot);
      paintPicks(ballot);
      toast(player.name + " · " + ballot.toty.length + "/11");
      return;
    }
    var target = chosenSlot && document.body.contains(chosenSlot) ? chosenSlot : null;
    if (!target && player.pos) {
      for (var i = 0; i < slots.length; i += 1) {
        if (slotFits(slots[i].getAttribute("data-gala-code"), player.pos) && !slots[i].querySelector("img")) {
          target = slots[i];
          break;
        }
      }
      if (!target) {
        for (var j = 0; j < slots.length; j += 1) {
          if (slotFits(slots[j].getAttribute("data-gala-code"), player.pos)) {
            target = slots[j];
            break;
          }
        }
      }
    }
    if (!target) {
      for (var k = 0; k < slots.length; k += 1) {
        if (!slots[k].querySelector("img")) {
          target = slots[k];
          break;
        }
      }
    }
    if (!target) target = slots[0];
    ballot.lineup = ballot.lineup || {};
    Object.keys(ballot.lineup).forEach(function (key) {
      if (!ballot.lineup[key] || ballot.lineup[key].name !== player.name) return;
      delete ballot.lineup[key];
      var old = document.querySelector('[data-gala-index="' + key + '"]');
      if (old && old !== target && slotOriginals[Number(key)] != null) old.innerHTML = slotOriginals[Number(key)];
    });
    var index = target.getAttribute("data-gala-index");
    ballot.lineup[index] = {
      name: player.name,
      ovr: player.ovr || "",
      club: player.club || player.line || "",
      img: player.img || "",
      pos: target.getAttribute("data-gala-code") || player.pos || ""
    };
    ballot.toty = slotList().map(function (el) {
      var saved = ballot.lineup[el.getAttribute("data-gala-index")];
      return saved ? saved.name : "";
    }).filter(Boolean);
    save(ballot);
    paintSlot(target, ballot.lineup[index]);
    updateMeters();
    paintPicks(ballot);
    var code = target.getAttribute("data-gala-code") || "";
    document.querySelectorAll("strong").forEach(function (el) {
      if (el.parentElement && /SELECCIONANDO/.test(text(el.parentElement))) el.textContent = POS_LABEL[code] || code;
    });
    target.classList.remove("gala-swap");
    void target.offsetWidth;
    target.classList.add("gala-swap");
    chosenSlot = null;
    document.querySelectorAll(".gala-slot-on").forEach(function (el) { el.classList.remove("gala-slot-on"); });
    toast(player.name + " entró de " + code);
    if (window.matchMedia("(max-width: 1023px)").matches && target.scrollIntoView) {
      target.scrollIntoView({ behavior: motion ? "smooth" : "auto", block: "center" });
    }
  }

  function isRankBox(el, rank) {
    if (!el || !el.querySelector || !el.querySelector("img")) return false;
    if (el.querySelector("button") && /^[123]º/.test(text(el.querySelector("button")))) return false;
    var value = text(el);
    if (value.length > 420 || value.length < 12 || value.indexOf(rank + "º") === -1) return false;
    if (el.querySelector("h3, h4")) return true;
    return /[A-Za-zÁÉÍÓÚáéíóúñ]{4,}/.test(value.replace(/pts|lugar|l[ií]der|escolta/gi, ""));
  }

  function findRankBox(rank) {
    var best = null;
    var bestLen = 9999;
    document.querySelectorAll("div").forEach(function (el) {
      if (!isRankBox(el, rank)) return;
      var value = text(el);
      if (value.length >= bestLen) return;
      var tighter = false;
      el.querySelectorAll("div").forEach(function (child) {
        if (child !== el && isRankBox(child, rank) && text(child).length < value.length) tighter = true;
      });
      if (tighter) return;
      best = el;
      bestLen = value.length;
    });
    if (!best) return null;
    var name = best.querySelector("h3[data-gala-rank-name], h4[data-gala-rank-name]");
    if (!name) {
      var heading = best.querySelector("h3, h4");
      if (heading && looksLikeName(text(heading))) name = heading;
    }
    if (!name) {
      var spans = best.querySelectorAll("span");
      for (var i = 0; i < spans.length; i += 1) {
        if (spans[i].children.length || /material-symbols/.test(spans[i].className)) continue;
        var sample = text(spans[i]);
        if (!looksLikeName(sample) || sample.indexOf("º") !== -1) continue;
        if (/PTS|LUGAR|LÍDER|ESCOLTA|LIDER/.test(sample)) continue;
        name = spans[i];
        break;
      }
    }
    if (name) name.setAttribute("data-gala-rank-name", rank);
    return { root: best, img: best.querySelector("img"), name: name, sub: best.querySelector("p") };
  }

  function paintRank(rank, player) {
    var box = findRankBox(rank);
    if (box) {
      if (box.img && player.img) box.img.src = player.img;
      if (box.name) {
        var upper = box.name.textContent === box.name.textContent.toUpperCase();
        var shown = box.name.tagName === "H4" || box.name.tagName === "H3" ? player.name : surname(player.name);
        box.name.textContent = upper ? shown.toUpperCase() : shown;
      }
      var line = player.line || player.club || "";
      if (box.sub && /[A-Za-zÁÉÍÓÚáéíóúñ]{3,}/.test(line)) box.sub.textContent = line;
    }
    document.querySelectorAll("strong").forEach(function (el) {
      var prev = el.previousSibling;
      var lead = prev && prev.textContent ? prev.textContent : "";
      if (lead.indexOf(rank + "º") !== -1) el.textContent = surname(player.name);
    });
  }

  function paintMarked(marker, player) {
    var nodes = document.querySelectorAll("h2, h3, h4, span, div, p");
    for (var i = 0; i < nodes.length; i += 1) {
      if (nodes[i].closest("button")) continue;
      var value = text(nodes[i]);
      if (value.length > 100 || value.toLowerCase().indexOf(marker.toLowerCase()) === -1) continue;
      var root = nodes[i];
      var found = false;
      for (var depth = 0; root && depth < 8; depth += 1) {
        var names = 0;
        var heads = root.querySelectorAll("h2, h3, h4");
        for (var h = 0; h < heads.length; h += 1) {
          var heading = text(heads[h]);
          if (heading.toLowerCase().indexOf(marker.toLowerCase().slice(0, 12)) !== -1) continue;
          if (looksLikeName(heading)) names += 1;
        }
        if (names === 1 && root.querySelector("img") && text(root).length < 1800) {
          found = true;
          break;
        }
        root = root.parentElement;
      }
      if (!found) continue;
      var headings = root.querySelectorAll("h2, h3, h4");
      for (var n = 0; n < headings.length; n += 1) {
        var current = text(headings[n]);
        if (current.toLowerCase().indexOf(marker.toLowerCase().slice(0, 12)) !== -1) continue;
        if (!looksLikeName(current)) continue;
        var upperName = current === current.toUpperCase();
        headings[n].textContent = upperName ? player.name.toUpperCase() : player.name;
        break;
      }
      var imgs = root.querySelectorAll("img");
      for (var p = 0; p < imgs.length; p += 1) {
        var alt = ((imgs[p].getAttribute("data-alt") || "") + " " + (imgs[p].alt || "")).toLowerCase();
        if (/trofeo|escudo|insignia|fondo|emblema/.test(alt)) continue;
        if (player.img) imgs[p].src = player.img;
        break;
      }
      if (player.ovr) {
        var wroteOvr = false;
        root.querySelectorAll("span").forEach(function (span) {
          if (wroteOvr || span.children.length) return;
          if (/^(7\d|8\d|9\d)$/.test(text(span))) {
            span.textContent = player.ovr;
            wroteOvr = true;
          }
        });
      }
      if (player.line || player.club) {
        var wroteLine = false;
        root.querySelectorAll("span, p").forEach(function (el) {
          if (wroteLine || el.children.length) return;
          var sample = text(el);
          var nextLine = player.line || player.club || "";
          if (sample.length > 70 || !/•/.test(sample) || !/[A-Za-zÁÉÍÓÚáéíóúñ]{3,}/.test(nextLine)) return;
          el.textContent = nextLine;
          wroteLine = true;
        });
      }
      return;
    }
  }

  function paintShowcase(player) {
    if (!player || !player.name) return;
    var spotlightName = document.getElementById("spotlight-name");
    var activeName = document.getElementById("active-nominee-name");
    if (spotlightName) spotlightName.textContent = player.name;
    if (activeName) activeName.textContent = player.name;
    var spotlightImage = document.getElementById("spotlight-image");
    if (spotlightImage && player.img) spotlightImage.src = player.img;
    var org = document.getElementById("active-nominee-org");
    if (org && (player.line || player.club)) org.textContent = player.line || player.club;
    var dock = document.getElementById("dock-selected-name");
    if (dock) dock.textContent = player.name.toUpperCase();
    var activeCard = document.getElementById("active-vote-card");
    if (activeCard && player.img) {
      var pic = activeCard.querySelector("img");
      if (pic) pic.src = player.img;
    }
    ["TU ELECCIÓN ACTUAL", "Tu Selección Actual", "Tu Elección Activa"].forEach(function (marker) {
      paintMarked(marker, player);
    });
    if (category() === "socrates") paintCausa(player);
  }

  var CAUSAS = {
    "gabriel gomez": {
      titulo: "El arco que no se cierra",
      historia: "Después del partido, Gabriel Gómez se queda en el arco vacío hasta que se va el último pibe. Un día vio a uno mirando desde afuera, sin botines, y le tiró los suyos por encima del alambrado. Desde entonces, los miércoles abre el predio para los que no entran en ninguna lista: les enseña a caer, a levantarse y a pedir perdón si lastimaron a alguien. Dice que el arco no es de él. Es el lugar donde el barrio puede equivocarse sin que nadie lo eche.",
      cita: "Si el arco sigue abierto, todavía hay lugar para uno más.",
      pilares: [["Los miércoles", "El predio abierto"], ["Los botines", "Para el que mira afuera"], ["El perdón", "Se pide y se sigue"]]
    },
    "axel bedogni": {
      titulo: "El que llega",
      historia: "Cuando el padre de un nene de infantiles enfermó, Axel Bedogni empezó a buscarlo a la salida del colegio para que no volviera solo. No lo publicó. Lo hizo tantas tardes que el chico le dijo: «vos sos el que llega». Hoy arma una ronda de arqueros grandes que se sientan en la tribuna con los que no tienen a nadie esperándolos. El partido puede salir mal. La puerta de la casa, no.",
      cita: "Llegar a tiempo también es atajar.",
      pilares: [["La salida", "Nadie vuelve solo"], ["La tribuna", "Un grande al lado"], ["La puerta", "Siempre hay quien llega"]]
    },
    "franco bedogni": {
      titulo: "La vianda sin nombre",
      historia: "Franco Bedogni junta lo que sobra del asado del equipo y lo deja, sin nombre, en la puerta de dos casas que él sabe que llegan justas al viernes. Si le preguntan, se ríe y dice que atajar es eso: poner el cuerpo para que al otro no le pegue tan fuerte. No quiere foto. Quiere que el viernes haya plato. El resto, dice, es vanidad.",
      cita: "El viernes tiene que haber plato. Lo demás es vanidad.",
      pilares: [["El viernes", "Hay plato"], ["Sin nombre", "No hace falta la foto"], ["El cuerpo", "Para que no pegue tan fuerte"]]
    },
    "mateo liendo": {
      titulo: "La pieza de los libros",
      historia: "En el fondo de la casa de Mateo Liendo hay una pieza con libros usados que junta en el vestuario. Los presta con una sola regla: devolverlos contando qué parte les gustó. Un pibe que no leía le trajo el primero con una hoja doblada adentro. Mateo la guarda en el bolsillo del short. Dice que un libro devuelto es un gol que no entra en el marcador y aun así cambia el partido.",
      cita: "Devolvé el libro y contame qué parte te quedó.",
      pilares: [["La pieza", "Libros del vestuario"], ["La hoja", "Guardada en el short"], ["La regla", "Contar lo que gustó"]]
    },
    "tomas liendo": {
      titulo: "Hasta verlos subir",
      historia: "Cuando termina el entrenamiento, Tomás Liendo no se va primero. Camina hasta la parada con los más chicos, espera el colectivo y se queda hasta verlos subir. Una madre le escribió que su hijo ya no tiene miedo de volver de noche. Tomás contestó con seis palabras: «entonces voy a seguir yendo». La defensa, para él, empieza cuando se apagan los reflectores.",
      cita: "Entonces voy a seguir yendo.",
      pilares: [["La parada", "Camina con los chicos"], ["El colectivo", "Hasta verlos subir"], ["La noche", "Que no dé miedo"]]
    },
    "jose gomez": {
      titulo: "El pan del domingo",
      historia: "Los domingos, antes del partido, José Gómez pasa por lo de una abuela del barrio que vive sola y le deja el pan y el diario. No es un proyecto con logo. Es una mesa. José dice que un equipo se arma igual que una casa: alguien tiene que acordarse de los que ya no pueden correr. Si el partido se suspende, el pan igual llega.",
      cita: "Si se suspende el partido, el pan igual llega.",
      pilares: [["El domingo", "Pan y diario"], ["La mesa", "Sin logo"], ["La casa", "Alguien se acuerda"]]
    },
    "dylan delogu": {
      titulo: "La cinta para el que no eligen",
      historia: "En el vestuario había un chico al que nadie elegía para los costados. Dylan Delogu se sentó al lado, le dio la cinta de capitán de mentira y dijo que en su equipo el que se burla se va a la banca. El chico hoy llega temprano. Dylan llega antes, por si alguien necesita que lo esperen. Para él, marcar no es empujar: es ponerse entre el miedo y el que tiembla.",
      cita: "El que se burla, a la banca. El que tiembla, a mi lado.",
      pilares: [["La cinta", "Para el que no eligen"], ["La banca", "El que se burla"], ["Antes", "Dylan llega primero"]]
    },
    "facundo duarte": {
      titulo: "La rampa del domingo",
      historia: "Facundo Duarte vio a un compañero de la escuelita que no podía entrar a la cancha de tierra con la silla. Al domingo siguiente apareció con tablas, dos amigos y una rampa hecha a mano. No quedó perfecta. Quedó abierta. Facundo dice que defender también es correr la barrera para que entre el que estaba afuera. Esa rampa sigue ahí, y cada tanto alguien la mejora sin firmarla.",
      cita: "Defender es correr la barrera para que entre otro.",
      pilares: [["La rampa", "Hecha a mano"], ["El domingo", "Tablas y amigos"], ["Abierta", "Nadie la firma"]]
    },
    "juan cruz": {
      titulo: "La silla de al lado",
      historia: "A Juan Cruz le dicen Chino y tiene la costumbre de escuchar hasta el final. Después de los partidos se sienta en el cordón y deja que cualquiera le cuente el día. Una vez un pibe le dijo que no quería volver a su casa. Juan Cruz no hizo un discurso: llamó, esperó y se quedó. Desde entonces su causa es una silla libre al lado de la cancha. El que necesita hablar, se sienta.",
      cita: "Hablá. Yo no me voy antes de que termines.",
      pilares: [["El cordón", "Escucha hasta el final"], ["La llamada", "Se quedó"], ["La silla", "Siempre hay una libre"]]
    },
    "cristian windholz": {
      titulo: "La caja de botines",
      historia: "Cristian Windholz junta los botines que el equipo ya no usa, los lava y los deja en una caja con un cartel: «Si te quedan, son tuyos. Si no, pasale al que sigue». Un nene se los puso dos números grandes y metió el primer gol de su vida. Cristian lo fue a abrazar como si el gol fuera de los dos. Dice que un botín limpio puede ser la primera vez que alguien se siente parte.",
      cita: "Si te quedan, son tuyos. Si no, pasale al que sigue.",
      pilares: [["La caja", "Botines lavados"], ["El cartel", "Pasale al que sigue"], ["El gol", "Fue de los dos"]]
    },
    "gonzalo liendo": {
      titulo: "Las cartas del hospital",
      historia: "Gonzalo Liendo escribe a los chicos que están internados y no pueden ir a la cancha. No habla de resultados. Les cuenta un secreto chiquito del entrenamiento y les pregunta qué canción quieren escuchar cuando salgan. Ya hay una pared del hospital con esas cartas. Gonzalo dice que un mediocampista existe para conectar lo que parece lejos, y que una carta es un pase que llega aunque la tribuna esté en otro piso.",
      cita: "Contame qué canción querés cuando salgas.",
      pilares: [["La carta", "Sin hablar del resultado"], ["La canción", "Para el día de salida"], ["La pared", "El hospital las guarda"]]
    },
    "fernando matias": {
      titulo: "Primero se come",
      historia: "Los sábados a la mañana Fernando Matías pone la pava antes de que llegue nadie. Hay chicos que vienen sin desayunar y se sientan como si esa mesa fuera la casa. Fernando no pregunta por qué. Sirve, corta el pan y recién ahí saca la pelota. «Primero se come», dice. «Después se juega». Más de un pibe volvió a entrenar porque alguien lo esperó con la taza llena.",
      cita: "Primero se come. Después se juega.",
      pilares: [["La pava", "Antes de que lleguen"], ["La mesa", "Como si fuera la casa"], ["La taza", "Alguien la dejó llena"]]
    },
    "genaro liendo": {
      titulo: "La hora de la tarea",
      historia: "Genaro Liendo se queda una hora más para hacer la tarea con los que se traban en la escuela. Les explica el offside con el cuaderno y la multiplicación con el arco. Una maestra le dijo que un alumno volvió a levantar la mano. Genaro sonrió y pidió que no le pongan su nombre: «que levante la mano le alcanza». Para él, el mejor pase es el que devuelve la voz.",
      cita: "Que levante la mano le alcanza.",
      pilares: [["La hora", "Después del entrenamiento"], ["El cuaderno", "El offside y la cuenta"], ["La mano", "Volvió a levantarla"]]
    },
    "homero acosta": {
      titulo: "El cuento del viernes",
      historia: "Homero Acosta lleva el nombre de un contador de historias y lo toma en serio. Los viernes lee en voz alta en el comedor del club, aunque sea media página, y deja que los pibes inventen el final. Uno terminó el cuento con un gol en el minuto noventa y se lo dedicó a su hermana. Homero entendió que a veces el relato es el único lugar donde alguien puede ganar, y que leer juntos es una forma de no dejar a nadie en el banco.",
      cita: "Lean conmigo. El final lo ponen ustedes.",
      pilares: [["El viernes", "Lee en el comedor"], ["El final", "Lo inventan los pibes"], ["La hermana", "El cuento fue para ella"]]
    },
    "kevin gonzalez": {
      titulo: "GTA 6, para no jugarlo solo",
      historia: "Kevin González esperó GTA 6 como se espera una vida mejor: contando los días, aguantando a los que decían que nunca iba a llegar, y aun así dejando un lugar en la mesa para cuando pasara. Cuando el juego por fin existió, no se encerró. Con la plata de los premios chicos del equipo compró una consola usada y la dejó en el salón del barrio, con un cartel que dice: «Acá se juega de a muchos». Cada sábado los pibes que no tienen play se sientan en el piso. Eligen un personaje, arrancan en esa ciudad enorme y Kevin pausa cuando alguien se rinde. Les cuenta lo que aprendió esperando GTA 6: el mundo puede tardar, puede parecer que a vos no te toca, pero si seguís y si hacés lugar para el de al lado, un día la pantalla se enciende para todos. No les promete fama ni plata. Les promete que nadie se queda mirando por la ventana. Hay un nene que llegaba último y se iba primero, seguro de que los controles eran para otros. Kevin le guardó el asiento de adelante y le dijo: «En GTA 6 podés empezar de cero en una ciudad que no te conoce. En esta cancha también. Y yo te voy a esperar en la orilla». El nene ahora llega temprano. Trae a su hermanito. La ciudad del juego es gigante. El corazón de Kevin es el mapa donde todos tienen una misión y nadie queda afuera.",
      cita: "Esperé GTA 6 toda la vida. Ahora que llegó, no quiero jugarlo solo. Si hay un control de más, hay un pibe que todavía cree que no le toca. A ese lo espero yo.",
      pilares: [["GTA 6", "La consola del barrio"], ["El sábado", "Nadie mira por la ventana"], ["De cero", "Un asiento guardado"]]
    },
    "lautaro molina": {
      titulo: "El primer pase",
      historia: "El día que Lautaro Molina metió el gol que los clasificó, no corrió hacia la tribuna. Corrió hacia un nene callado en el alambrado y le dejó la pelota en las manos. Después se enteró de que el padre del chico había muerto esa semana. Lautaro fue al velorio, se quedó atrás y a la salida le dijo: «Cuando quieras volver a la cancha, el primer pase es tuyo». El chico volvió. El pase también. Lautaro dice que un gol que no abraza a alguien se queda corto.",
      cita: "Cuando quieras volver, el primer pase es tuyo.",
      pilares: [["El alambrado", "La pelota en las manos"], ["El velorio", "Se quedó atrás"], ["El pase", "El chico volvió"]]
    },
    "ramiro perez": {
      titulo: "La cancha del baldío",
      historia: "En un baldío de la cuadra de Ramiro Pérez había vidrios y nadie. Ramiro llevó bolsas, convocó al equipo y en tres domingos quedó una cancha chica con arcos de caño. No tiene luz ni nombre oficial. Tiene un horario: después de la escuela, el que llega juega. Ramiro abre el candado y se va último. Dice que un delantero de verdad es el que deja el arco más cerca de la casa de alguien.",
      cita: "Después de la escuela, el que llega juega.",
      pilares: [["El baldío", "Ya no hay vidrios"], ["El candado", "Lo abre él"], ["El horario", "Después de la escuela"]]
    },
    "chufi": {
      titulo: "La puerta sin llave",
      historia: "De chico a Chufi lo dejaban afuera porque era bajo y porque el apodo sonaba a chiste. Se acordó de esa vergüenza y armó el banco de los que no entran: los últimos diez minutos de cada práctica son de ellos, con él adentro, errando a propósito si hace falta para que otro grite el gol. «A mí me dijeron que no llegaba», cuenta. «Llegué. Y dejé la puerta sin llave». En Gimnasia ya saben que el último en salir de la cancha es el que más entiende lo que duele mirarla desde afuera.",
      cita: "A mí me dijeron que no llegaba. Llegué. Y dejé la puerta sin llave.",
      pilares: [["Diez minutos", "Para los que no entran"], ["El gol", "Que lo grite otro"], ["La puerta", "Quedó sin llave"]]
    }
  };

  function causaDe(name) {
    var key = String(name || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/\s+/g, " ").trim();
    return CAUSAS[key] || null;
  }

  function causaTexto(selector, value) {
    document.querySelectorAll(selector).forEach(function (el) {
      el.textContent = value;
    });
  }

  function paintCausa(player) {
    if (category() !== "socrates") return;
    var causa = player && player.name ? causaDe(player.name) : null;
    if (!causa) {
      causaTexto("[data-causa='nombre']", "Sin elección");
      causaTexto("[data-causa='club']", "Sin club");
      causaTexto("[data-causa='titulo']", "Sin proyecto asignado");
      causaTexto("[data-causa='etiqueta']", "SIN CAUSA ASIGNADA");
      causaTexto("[data-causa='historia']", "Todavía no hay un nominado elegido para el Premio Sócrates.");
      causaTexto("[data-causa='cita']", "Cuando elijas un nominado, acá aparece su causa.");
      causaTexto("[data-causa='p1']", "—");
      causaTexto("[data-causa='p2']", "—");
      causaTexto("[data-causa='p3']", "—");
      causaTexto("[data-causa='l1']", "El gesto");
      causaTexto("[data-causa='l2']", "El lugar");
      causaTexto("[data-causa='l3']", "La promesa");
      document.querySelectorAll("[data-causa='foto']").forEach(function (img) {
        img.src = cardUrl("vacio-premio.png");
      });
      return;
    }
    causaTexto("[data-causa='nombre']", player.name);
    causaTexto("[data-causa='club']", (player.club || "Argentina") + " • Argentina");
    causaTexto("[data-causa='titulo']", causa.titulo);
    causaTexto("[data-causa='etiqueta']", "SU HISTORIA");
    causaTexto("[data-causa='historia']", causa.historia);
    causaTexto("[data-causa='cita']", "“" + causa.cita + "”");
    causa.pilares.forEach(function (par, index) {
      causaTexto("[data-causa='p" + (index + 1) + "']", par[0]);
      causaTexto("[data-causa='l" + (index + 1) + "']", par[1]);
    });
    document.querySelectorAll("[data-causa='foto']").forEach(function (img) {
      if (player.img) img.src = player.img;
    });
  }

  function storeFace(ballot, key, player) {
    ballot.faces = ballot.faces || {};
    ballot.faces[key] = {
      name: player.name,
      img: player.img || "",
      ovr: player.ovr || "",
      club: player.club || "",
      line: player.line || player.club || "",
      pos: player.pos || ""
    };
  }

  function restoreBoard() {
    var ballot = load();
    var slots = slotList();
    if (ballot.lineup) {
      slots.forEach(function (el) {
        var saved = ballot.lineup[el.getAttribute("data-gala-index")];
        if (saved && saved.name) paintSlot(el, saved);
      });
      updateMeters();
    }
    var faces = ballot.faces || {};
    ["1", "2", "3"].forEach(function (rank) {
      if (faces[rank] && faces[rank].name) paintRank(rank, faces[rank]);
    });
    var current = category();
    if (current && faces[current] && faces[current].name) paintShowcase(faces[current]);
  }

  function remember(kind, name, extra, source) {
    if (!voter) {
      showGate();
      return;
    }
    if (locked()) return;
    var player = source ? profileFrom(source) : { name: name || "" };
    if (name && !player.name) player.name = name;
    if (!player.name) {
      toast("Elegí un candidato");
      return;
    }
    var ballot = load();
    if (kind === "toty") {
      placeToty(player);
      return;
    }
    if (kind === "podio") {
      ballot.podio = ballot.podio || { 1: "", 2: "", 3: "" };
      var rank = extra || pendingRank;
      pendingRank = "";
      if (!rank) rank = !ballot.podio[1] ? "1" : !ballot.podio[2] ? "2" : "3";
      ["1", "2", "3"].forEach(function (slot) {
        if (ballot.podio[slot] === player.name) ballot.podio[slot] = "";
        if (ballot.faces && ballot.faces[slot] && ballot.faces[slot].name === player.name) delete ballot.faces[slot];
      });
      ballot.podio[rank] = player.name;
      storeFace(ballot, rank, player);
      save(ballot);
      paintRank(rank, player);
      paintPicks(ballot);
      toast(rank + "º " + player.name);
      var box = findRankBox(rank);
      if (box && box.root && window.matchMedia("(max-width: 1023px)").matches && box.root.scrollIntoView) {
        box.root.scrollIntoView({ behavior: motion ? "smooth" : "auto", block: "center" });
      }
      return;
    }
    if (kind === "guante" || kind === "aura" || kind === "socrates") {
      if (kind === "socrates") {
        var causa = causaDe(player.name);
        if (causa) player.line = causa.titulo;
      }
      ballot[kind] = player.name;
      storeFace(ballot, kind, player);
      save(ballot);
      paintShowcase(player);
      paintPicks(ballot);
      var title = kind === "guante" ? "Guante de Oro" : kind === "aura" ? "Premio Aura" : "Premio Sócrates";
      toast(title + " · " + player.name);
    }
  }

  function paintPicks(ballot) {
    var kind = category();
    var picked = kind === "toty" ? ballot.toty : kind === "balon" ? Object.values(ballot.podio || {}) : [ballot[kind]];
    var names = (picked || [])
      .filter(Boolean)
      .map(function (name) {
        return name.toLowerCase();
      });
    document.querySelectorAll(".gala-picked").forEach(function (el) {
      el.classList.remove("gala-picked");
    });
    document.querySelectorAll("h2, h3, h4").forEach(function (heading) {
      if (names.indexOf(text(heading).toLowerCase()) === -1) return;
      var button = heading.parentElement ? heading.parentElement.querySelector("button") : null;
      if (button) markPicked(button);
      else heading.parentElement && heading.parentElement.classList.add("gala-picked");
    });
  }

  function filterTest(label) {
    var value = label.toLowerCase();
    if (/^todos\b/.test(value) || value.indexOf("todos los premios") !== -1) return function () { return true; };
    if (/delantero/.test(value)) return function (card) { return /delantero|extremo|ariete|(^|[^a-z])(ei|ed|dc|sd|cf)([^a-z]|$)/.test(card); };
    if (/medio/.test(value)) return function (card) { return /medio|volante|enganche|(^|[^a-z])(mc|mcd|mco|mi|md|cam)([^a-z]|$)/.test(card); };
    if (/defensa/.test(value)) return function (card) { return /defensa|lateral|central|(^|[^a-z])(dfc|ld|li|df|cb|lb|rb)([^a-z]|$)/.test(card); };
    if (/portero|vallas|efectividad|guardameta/.test(value)) return function (card) { return /portero|guardameta|arquero|valla|parada|(^|[^a-z])(por|gk)([^a-z]|$)/.test(card); };
    if (/campe[oó]n|t[ií]tulo/.test(value)) return function (card) { return /campe[oó]n|t[ií]tulo|champions|liga/.test(card); };
    if (/m[ií]stica|clutch/.test(value)) return function (card) { return /clutch|m[ií]stic|carisma|aura/.test(card); };
    if (/liderazgo/.test(value)) return function (card) { return /l[ií]der|capit[aá]n/.test(card); };
    if (/[ií]cono|cultural/.test(value)) return function (card) { return /[ií]cono|cultural|hincha/.test(card); };
    if (value.indexOf("equipo del año") !== -1 || value === "toty") return function (card) { return /toty|once ideal|equipo del año/.test(card); };
    if (value.indexOf("galardones de oro") !== -1 || value.indexOf("balones") !== -1) return function (card) { return /oro|bal[oó]n|guante|aura/.test(card); };
    return null;
  }

  function applyFilter(test, button) {
    var cards = playerCards();
    if (!cards.length) {
      toast("Filtro aplicado");
      return;
    }
    positionTest = test;
    var visible = 0;
    cards.forEach(function (card) {
      var hay = text(card).toLowerCase();
      var show = (!searchQuery || hay.indexOf(searchQuery) !== -1) && test(hay);
      card.style.display = show ? "" : "none";
      if (show) visible += 1;
    });
    if (!visible) {
      cards.forEach(function (card) {
        card.style.display = "";
      });
      toast("Ese filtro no deja candidatos a la vista");
      return;
    }
    if (button && button.parentElement) {
      Array.prototype.forEach.call(button.parentElement.children, function (child) {
        if (child.tagName === "BUTTON") child.classList.remove("gala-on");
      });
      button.classList.add("gala-on");
      button.setAttribute("aria-pressed", "true");
    }
    toast(visible + " candidatos");
  }

  function myVotesFilter(button) {
    var ballot = load();
    var names = []
      .concat(ballot.toty || [])
      .concat(ballot.podio ? [ballot.podio[1], ballot.podio[2], ballot.podio[3]] : [])
      .concat([ballot.guante, ballot.aura, ballot.socrates])
      .filter(Boolean)
      .map(function (name) { return name.toLowerCase(); });
    if (!names.length) {
      toast("Todavía no hay votos guardados en este navegador");
      return;
    }
    applyFilter(function (card) {
      return names.some(function (name) { return card.indexOf(name) !== -1; });
    }, button);
  }

  var searchQuery = "";
  var positionTest = function () { return true; };

  function paintRoster() {
    playerCards().forEach(function (card) {
      var hay = text(card).toLowerCase();
      var byName = !searchQuery || hay.indexOf(searchQuery) !== -1;
      card.style.display = byName && positionTest(hay) ? "" : "none";
    });
  }

  function bindSearch() {
    document.querySelectorAll('input[type="text"]').forEach(function (input) {
      var hint = (input.getAttribute("placeholder") || "").toLowerCase();
      if (hint.indexOf("buscar") === -1) return;
      input.addEventListener("input", function () {
        searchQuery = input.value.trim().toLowerCase();
        paintRoster();
      });
    });
    document.querySelectorAll("select").forEach(function (select) {
      select.addEventListener("change", function () {
        var mode = select.value.toLowerCase();
        var groups = new Map();
        playerCards().forEach(function (card) {
          var parent = card.parentElement;
          if (!groups.has(parent)) groups.set(parent, []);
          groups.get(parent).push(card);
        });
        groups.forEach(function (list, parent) {
          list.sort(function (a, b) {
            if (/ovr|rating/.test(mode)) return ovr(b) - ovr(a);
            if (/gol|asistencia|votado/.test(mode)) return stat(b) - stat(a);
            return text(a.querySelector("h2, h3")).localeCompare(text(b.querySelector("h2, h3")), "es");
          });
          list.forEach(function (card) {
            parent.appendChild(card);
          });
        });
        toast("Lista reordenada");
      });
    });
  }

  function ovr(card) {
    var match = text(card).match(/\b(7\d|8\d|9\d)\b/);
    return match ? Number(match[1]) : 0;
  }

  function stat(card) {
    var match = text(card).match(/\b(\d{1,3})\b/);
    return match ? Number(match[1]) : 0;
  }

  function tagPanels() {
    document.querySelectorAll("main section").forEach(function (section) {
      var sample = text(section).slice(0, 500).toLowerCase();
      if (/guante de oro/.test(sample) && /premio aura/.test(sample) && section.children.length >= 2) {
        Array.prototype.forEach.call(section.children, function (child) {
          var childText = text(child).toLowerCase();
          child.setAttribute("data-gala-panel", childText.indexOf("aura") !== -1 ? "aura" : "guante");
        });
        section.setAttribute("data-gala-panel", "split");
        return;
      }
      var panel = "general";
      if (/bal[oó]n de oro/.test(sample)) panel = "balon";
      else if (/once ideal|toty/.test(sample)) panel = "toty";
      else if (/guante de oro/.test(sample)) panel = "guante";
      else if (/premio aura/.test(sample)) panel = "aura";
      else if (/s[oó]crates/.test(sample)) panel = "socrates";
      else if (/distribuci[oó]n|territorial|geogr[aá]fica|mapa/.test(sample)) panel = "mapa";
      else if (/criptogr[aá]fica|auditor/.test(sample)) panel = "auditoria";
      else if (/resultado|escrutinio/.test(sample)) panel = "hero";
      section.setAttribute("data-gala-panel", panel);
    });
    document.querySelectorAll("main section").forEach(function (section) {
      var tabs = section.querySelectorAll("button");
      for (var i = 0; i < tabs.length; i += 1) {
        if (/^(resumen|global|bal[oó]n|once ideal|toty|guante|premio|mapa)/i.test(text(tabs[i]))) {
          section.setAttribute("data-gala-panel", "chrome");
          return;
        }
      }
    });
  }

  function showPanel(name) {
    var panels = document.querySelectorAll("[data-gala-panel]");
    if (!panels.length) {
      toast("Categoría en pantalla");
      return;
    }
    panels.forEach(function (panel) {
      var id = panel.getAttribute("data-gala-panel");
      var show = name === "general" || id === "hero" || id === "split" || id === name || (name === "general");
      if (name !== "general") {
        show = id === "hero" || id === "chrome" || id === name || (id === "split" && panel.querySelector('[data-gala-panel="' + name + '"]'));
      }
      panel.hidden = !show;
      if (id === "split") {
        Array.prototype.forEach.call(panel.children, function (child) {
          var childId = child.getAttribute("data-gala-panel");
          child.hidden = name !== "general" && childId !== name;
        });
        panel.hidden = name !== "general" && name !== "guante" && name !== "aura";
      }
    });
    var target = document.querySelector('[data-gala-panel="' + name + '"]');
    if (target && target.scrollIntoView) target.scrollIntoView({ behavior: motion ? "smooth" : "auto", block: "start" });
  }

  function panelFrom(label) {
    var value = label.toLowerCase();
    if (/resumen|global/.test(value)) return "general";
    if (/bal[oó]n/.test(value)) return "balon";
    if (/toty|once/.test(value)) return "toty";
    if (/guante/.test(value)) return "guante";
    if (/aura/.test(value)) return "aura";
    if (/s[oó]crates/.test(value)) return "socrates";
    if (/mapa|geogr[aá]f/.test(value)) return "mapa";
    return "";
  }

  function rotatePodio() {
    if (locked()) return;
    var ballot = load();
    ballot.podio = ballot.podio || { 1: "", 2: "", 3: "" };
    var first = ballot.podio[1];
    ballot.podio[1] = ballot.podio[2];
    ballot.podio[2] = ballot.podio[3];
    ballot.podio[3] = first;
    ballot.faces = ballot.faces || {};
    var face = ballot.faces[1];
    ballot.faces[1] = ballot.faces[2];
    ballot.faces[2] = ballot.faces[3];
    ballot.faces[3] = face;
    save(ballot);
    var boxes = ["1", "2", "3"].map(findRankBox).filter(Boolean);
    if (boxes.length === 3) {
      var snap = boxes.map(function (box) {
        return {
          src: box.img ? box.img.src : "",
          name: box.name ? box.name.textContent : "",
          sub: box.sub ? box.sub.textContent : ""
        };
      });
      var order = [snap[1], snap[2], snap[0]];
      boxes.forEach(function (box, index) {
        if (box.img && order[index].src) box.img.src = order[index].src;
        if (box.name) box.name.textContent = order[index].name;
        if (box.sub) box.sub.textContent = order[index].sub;
      });
    }
    ["1", "2", "3"].forEach(function (rank) {
      if (ballot.faces[rank] && ballot.faces[rank].name) paintRank(rank, ballot.faces[rank]);
    });
    toast("Podio reordenado");
    fillSummary();
  }

  function clearCategory() {
    if (locked()) return;
    var ballot = load();
    var kind = category();
    ballot.faces = ballot.faces || {};
    if (kind === "toty") {
      ballot.toty = [];
      ballot.lineup = {};
    } else if (kind === "balon") {
      ballot.podio = { 1: "", 2: "", 3: "" };
      delete ballot.faces[1];
      delete ballot.faces[2];
      delete ballot.faces[3];
    } else if (kind) {
      ballot[kind] = "";
      delete ballot.faces[kind];
    } else {
      ballot = {};
    }
    save(ballot);
    location.reload();
  }

  function removePlayer(name) {
    if (locked()) return;
    var ballot = load();
    if (ballot.toty) ballot.toty = ballot.toty.filter(function (item) { return item !== name; });
    if (ballot.podio) {
      ["1", "2", "3"].forEach(function (slot) {
        if (ballot.podio[slot] === name) ballot.podio[slot] = "";
      });
    }
    save(ballot);
    toast(name ? name + " salió de la boleta" : "Lugar liberado");
  }

  function fillSummary() {
    var view = document.querySelector("[data-ballot-view]");
    if (!view) return;
    var mode = view.getAttribute("data-ballot-view");
    var emitted = voter && voter.sellado;
    var ballot = mode === "resultados" && !emitted ? {} : load();
    var podio = ballot.podio || {};
    var categories = [
      ["TOTY", "toty", ballot.toty || [], "Sin jugadores seleccionados"],
      ["Balón de Oro", "balon-de-oro", [1, 2, 3].map(function (rank) {
        return rank + "º " + (podio[rank] || "Sin asignar");
      })],
      ["Guante de Oro", "guante-de-oro", [ballot.guante], "Sin voto"],
      ["Premio Aura", "premio-aura", [ballot.aura], "Sin voto"],
      ["Premio Sócrates", "premio-socrates", [ballot.socrates], "Sin voto"]
    ];
    view.querySelector("[data-ballot-name]").textContent = voter ? voter.nombre : "";
    var status = view.querySelector("[data-ballot-status]");
    if (mode === "resultados") {
      status.textContent = emitted ? "Tu boleta emitida" : "Todavía no emitiste tu boleta.";
    } else if (mode === "credencial" && emitted) {
      status.textContent = "Boleta emitida el " + formatStamp(emitted) + " · #" + voter.id;
    } else {
      status.textContent = emitted ? "Tu boleta ya fue emitida." : progress(ballot) + "/5 categorías con selecciones";
    }

    var base = new URL(mobile() ? "m/" : "", siteRoot).pathname;
    view.querySelector("[data-ballot-choices]").innerHTML = categories.map(function (item) {
      var choices = item[2].filter(Boolean);
      var detail = choices.length
        ? '<ul class="mt-2 space-y-1">' + choices.map(function (name) { return "<li>" + esc(name) + "</li>"; }).join("") + "</ul>"
        : '<p class="mt-2 text-on-surface-variant">' + item[3] + "</p>";
      var edit = mode === "resumen" && !emitted
        ? '<a class="text-primary font-bold hover:underline shrink-0" href="' + base + item[1] + '.html">Votar</a>'
        : "";
      return '<article class="rounded-xl bg-surface-container-low p-4"><div class="flex items-start justify-between gap-3"><h2 class="font-headline-sm text-on-surface font-bold">' + item[0] + "</h2>" + edit + "</div>" + detail + "</article>";
    }).join("");

    var submit = view.querySelector("[data-ballot-submit]");
    if (submit) submit.hidden = Boolean(emitted);
    var receipt = view.querySelector("[data-ballot-receipt]");
    if (receipt) receipt.hidden = !emitted;
    var actions = view.querySelector("[data-ballot-actions]");
    if (actions) actions.hidden = !emitted;
  }

  function cleanName(raw) {
    var nombre = String(raw || "").normalize("NFC").replace(/\s+/g, " ").trim();
    if (nombre.length < 3 || nombre.length > 40) return "";
    if (!/^[\p{L}][\p{L} .'-]{1,39}$/u.test(nombre)) return "";
    return nombre;
  }

  function ballotReady(ballot) {
    var podio = ballot.podio || {};
    return Boolean(ballot.toty && ballot.toty.length === 11 && podio[1] && podio[2] && podio[3] && ballot.guante && ballot.aura && ballot.socrates);
  }

  function formatStamp(iso) {
    var date = new Date(iso);
    if (isNaN(date.getTime())) return "Pendiente de emisión";
    return date.toLocaleString("es-AR", {
      day: "2-digit",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      timeZone: "America/Argentina/Buenos_Aires"
    });
  }

  function showGate() {
    var gate = document.getElementById("gala-gate");
    if (!gate) {
      gate = document.createElement("div");
      gate.id = "gala-gate";
      gate.innerHTML = '<form aria-labelledby="gala-gate-title"><h2 id="gala-gate-title">Entrá con tu nombre</h2><p>Tu perfil y tu boleta se guardan en este navegador. Escribí el mismo nombre para retomar tus votos.</p><label for="gala-nombre">Nombre y apellido</label><input id="gala-nombre" name="nombre" maxlength="40" autocomplete="name" required placeholder="Tu nombre"><button type="submit">ENTRAR A LA GALA</button><p class="gala-note" role="alert"></p></form>';
      document.body.appendChild(gate);
      gate.querySelector("form").addEventListener("submit", onRegister);
    }
    gate.hidden = false;
    document.body.classList.add("gala-gated");
    Array.from(document.body.children).forEach(function (el) {
      if (el !== gate && !el.inert) {
        el.inert = true;
        el.setAttribute("data-gala-inert", "");
      }
    });
    gate.querySelector("input").focus();
  }

  function hideGate() {
    var gate = document.getElementById("gala-gate");
    if (gate) gate.hidden = true;
    document.body.classList.remove("gala-gated");
    document.querySelectorAll("[data-gala-inert]").forEach(function (el) {
      el.inert = false;
      el.removeAttribute("data-gala-inert");
    });
  }

  function onRegister(event) {
    event.preventDefault();
    var form = event.currentTarget;
    var nombre = cleanName(form.elements.nombre.value);
    var message = form.querySelector(".gala-note");
    if (!nombre) {
      message.textContent = "Escribí un nombre válido.";
      return;
    }

    var key = nombre.toLowerCase();
    try {
      var profile = readProfile(key);
      if (!profile) {
        var id = crypto.getRandomValues(new Uint32Array(1))[0].toString(16).padStart(8, "0");
        profile = { key: key, id: id, nombre: nombre, boleta: {}, sellado: "" };
        localStorage.setItem(PROFILE + key, JSON.stringify(profile));
      }
      sessionStorage.setItem(ACTIVE, key);
      voter = profile;
    } catch (error) {
      message.textContent = "Permití el almacenamiento del navegador para guardar tu perfil.";
      return;
    }

    hideGate();
    form.reset();
    message.textContent = "";
    paintProgress(load());
    paintPicks(load());
    restoreBoard();
    fillSummary();
  }

  function resumeVoter() {
    try {
      voter = readProfile(sessionStorage.getItem(ACTIVE));
    } catch (error) {
      voter = null;
    }
  }

  function switchVoter() {
    sessionStorage.removeItem(ACTIVE);
    go("/", "/m/index.html");
  }

  function emitVote(event) {
    event.preventDefault();
    event.stopImmediatePropagation();
    if (!voter) {
      showGate();
      return;
    }
    if (!locked()) {
      var ballot = load();
      if (!ballotReady(ballot)) {
        toast("Completá el once, el podio y los tres premios");
        return;
      }
      var emitted = Object.assign({}, voter, { sellado: new Date().toISOString() });
      try {
        localStorage.setItem(PROFILE + voter.key, JSON.stringify(emitted));
      } catch (error) {
        toast("No se pudo guardar la boleta en este navegador");
        return;
      }
      voter = emitted;
    }
    go("/credencial.html", "/m/credencial.html");
  }

  function snapshot() {
    var ballot = load();
    var lines = ["premio,eleccion"];
    (ballot.toty || []).forEach(function (name, index) {
      lines.push("TOTY " + (index + 1) + "," + name);
    });
    if (ballot.podio) {
      lines.push("Balón 1º," + (ballot.podio[1] || ""));
      lines.push("Balón 2º," + (ballot.podio[2] || ""));
      lines.push("Balón 3º," + (ballot.podio[3] || ""));
    }
    lines.push("Guante de Oro," + (ballot.guante || ""));
    lines.push("Premio Aura," + (ballot.aura || ""));
    lines.push("Premio Sócrates," + (ballot.socrates || ""));
    lines.push("Hash," + hashOf(ballot));
    return lines.join("\n");
  }

  function isCurrent(link) {
    var path = sitePath;
    if (path.length > 1 && path.charAt(path.length - 1) === "/") path = path.slice(0, -1);
    var map = {
      "/": ["inicio"],
      "/index.html": ["inicio"],
      "/premios.html": ["centro-de-premios"],
      "/toty.html": ["toty"],
      "/balon-de-oro.html": ["balon-de-oro"],
      "/guante-de-oro.html": ["guante-de-oro"],
      "/premio-aura.html": ["premio-aura"],
      "/premio-socrates.html": ["premio-socrates"],
      "/resultados.html": ["resultados"],
      "/resumen.html": ["resumen-de-votacion"],
      "/credencial.html": ["credencial-resultados", "credencial"],
      "/m/index.html": ["inicio"],
      "/m/toty.html": ["toty", "toty-xi"],
      "/m/balon-de-oro.html": ["balon-de-oro", "gala-oro"],
      "/m/guante-de-oro.html": ["guante-de-oro"],
      "/m/premio-aura.html": ["premio-aura", "votacion-premio-aura-mobile"],
      "/m/premio-socrates.html": ["premio-socrates"],
      "/m/resultados.html": ["resultados", "en-vivo"],
      "/m/resumen.html": ["resumen-de-votacion", "cedula", "mis-votos"],
      "/m/credencial.html": ["credencial", "perfil-votante", "credencial-resultados"]
    };
    var names = map[path] || [];
    return names.indexOf(link.getAttribute("data-path")) !== -1;
  }

  function markNav() {
    document.querySelectorAll("nav").forEach(function (nav) {
      var spec = (nav.getAttribute("data-active-classes") || "").split(/\s+/).filter(Boolean);
      nav.querySelectorAll("a[href]").forEach(function (link) {
        if (!isCurrent(link)) return;
        link.setAttribute("aria-current", "page");
        if (spec.length) {
          link.classList.remove("text-on-surface-variant");
          spec.forEach(function (cls) { link.classList.add(cls); });
        } else {
          link.classList.add("text-primary");
          link.classList.remove("text-on-surface-variant");
        }
      });
    });
  }

  function injectChrome() {
    var style = document.createElement("style");
    style.textContent = [
      "#gala-toast{position:fixed;z-index:90;left:50%;bottom:96px;max-width:min(92vw,420px);transform:translateX(-50%) translateY(8px);opacity:0;pointer-events:none;background:#141b30;color:#e9c349;border:1px solid rgba(233,195,73,.45);border-radius:999px;padding:10px 16px;font:600 12px/1.3 'Space Grotesk',sans-serif;letter-spacing:.04em;text-align:center;transition:opacity .25s ease,transform .25s ease}",
      "#gala-toast.on{opacity:1;transform:translateX(-50%) translateY(0)}",
      ".gala-picked{box-shadow:0 0 0 2px #e9c349,0 12px 32px rgba(233,195,73,.28) !important}",
      ".gala-slot-on{outline:2px solid #e9c349;outline-offset:4px;border-radius:16px}",
      motion ? ".gala-swap{animation:gala-pop .4s ease}" : "",
      motion ? "@keyframes gala-pop{from{transform:scale(.9)}to{transform:none}}" : "",
      ".gala-on{box-shadow:inset 0 0 0 1px #e9c349;color:#e9c349 !important}",
      "#gala-modal{position:fixed;inset:0;z-index:100;display:grid;place-items:center;background:rgba(7,13,34,.72);padding:24px}",
      "#gala-modal[hidden]{display:none}",
      "#gala-modal article{width:min(560px,100%);background:#141b30;color:#dce1ff;border:1px solid rgba(233,195,73,.35);border-radius:16px;padding:24px;box-shadow:0 24px 60px rgba(0,0,0,.45)}",
      "#gala-modal h2{margin:0 0 12px;font:700 22px/1.2 'Space Grotesk',sans-serif;color:#e9c349}",
      "#gala-modal p{margin:0;font:400 15px/1.55 'Plus Jakarta Sans',sans-serif}",
      "#gala-modal button{margin-top:18px}",
      motion ? "main > *{animation:gala-rise .55s ease both}" : "",
      motion ? "main > *:nth-child(2){animation-delay:.06s}main > *:nth-child(3){animation-delay:.12s}main > *:nth-child(4){animation-delay:.18s}" : "",
      motion ? "@keyframes gala-rise{from{opacity:0;transform:translateY(16px)}to{opacity:1;transform:none}}" : "",
      motion ? "body.gala-leave{opacity:0;transition:opacity .16s ease}" : "",
      "#gala-gate{position:fixed;inset:0;z-index:200;display:grid;place-items:center;background:rgba(7,13,34,.84);padding:24px}",
      "#gala-gate[hidden]{display:none}",
      "#gala-gate form{width:min(440px,100%);background:#141b30;color:#dce1ff;border:1px solid rgba(233,195,73,.4);border-radius:16px;padding:28px;box-shadow:0 24px 60px rgba(0,0,0,.5)}",
      "#gala-gate h2{margin:8px 0 12px;font:700 28px/1.15 'Space Grotesk',sans-serif;color:#e9c349}",
      "#gala-gate p{margin:0;font:400 15px/1.5 'Plus Jakarta Sans',sans-serif}",
      "#gala-gate label{display:block;margin:18px 0 8px;font:700 12px/1 'Space Grotesk',sans-serif;letter-spacing:.08em;text-transform:uppercase}",
      "#gala-gate input{width:100%;box-sizing:border-box;background:#0c1227;color:#fff;border:1px solid rgba(233,195,73,.35);border-radius:12px;padding:14px 16px;font:500 16px/1.2 'Plus Jakarta Sans',sans-serif}",
      "#gala-gate button{margin-top:16px;width:100%;border:0;border-radius:999px;background:#e9c349;color:#1a1403;padding:14px 16px;font:700 13px/1 'Space Grotesk',sans-serif;letter-spacing:.08em;cursor:pointer}",
      "#gala-gate .gala-note{margin-top:12px;color:#b7c3ea;font-size:13px}",
      "#gala-switch{display:inline-flex;margin-top:10px;background:transparent;color:#e9c349;border:1px solid rgba(233,195,73,.45);border-radius:999px;padding:8px 12px;font:700 11px/1 'Space Grotesk',sans-serif;letter-spacing:.06em;text-transform:uppercase;cursor:pointer}",
      "body.gala-gated{overflow:hidden}"
    ].join("");
    document.head.appendChild(style);

    var toastEl = document.createElement("div");
    toastEl.id = "gala-toast";
    toastEl.setAttribute("role", "status");
    document.body.appendChild(toastEl);

    var dialog = document.createElement("div");
    dialog.id = "gala-modal";
    dialog.hidden = true;
    dialog.innerHTML = '<article role="dialog" aria-modal="true" aria-labelledby="gala-modal-title"><h2 id="gala-modal-title" data-gala-title></h2><p data-gala-body></p><button type="button" data-gala-close class="px-4 py-2 rounded bg-primary text-on-primary font-bold tracking-wider">CERRAR</button></article>';
    document.body.appendChild(dialog);
    dialog.addEventListener("click", function (event) {
      if (event.target === dialog || event.target.closest("[data-gala-close]")) closeModal();
    });
    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape") closeModal();
    });
  }

  function onClick(event) {
    if (event.target.closest && event.target.closest("#gala-gate")) return;

    var link = event.target.closest && event.target.closest("a[href]");
    if (link) {
      var href = link.getAttribute("href") || "";
      if (href === "#") {
        event.preventDefault();
        var label = text(link);
        var route = routeFor(label + " " + contextText(link));
        if (route && /modificar|editar|volver|verificar|campo/i.test(label + contextText(link))) {
          go(route[0], route[1]);
          return;
        }
        modal(label || "Football Awards", legalText(label));
        return;
      }
      return;
    }

    var button = event.target.closest && event.target.closest("button");
    if (!button) {
      var slot = slotAt(event.target);
      if (slot) {
        if (!voter) {
          showGate();
          return;
        }
        if (locked()) return;
        setChosen(slot);
        return;
      }
      var card = event.target.closest && event.target.closest(".candidate-card, .keeper-card, .nominee-card");
      if (card) {
        var inner = card.querySelector("button");
        if (inner && inner !== event.target) {
          inner.click();
          return;
        }
      }
      var icon = event.target.closest && event.target.closest(".material-symbols-outlined");
      if (icon && text(icon) === "person" && icon.closest("header")) {
        go("/credencial.html", "/m/credencial.html");
      }
      return;
    }

    var label = text(button);
    var lower = label.toLowerCase();

    if (button.id === "gala-switch") {
      event.preventDefault();
      event.stopImmediatePropagation();
      switchVoter();
      return;
    }

    if (button.hasAttribute("data-ballot-submit")) {
      emitVote(event);
      return;
    }

    if (button.hasAttribute("data-vote-rank")) {
      if (locked()) return;
      pendingRank = button.getAttribute("data-vote-rank");
      var candidates = document.querySelector("[data-liga]");
      if (candidates) candidates.scrollIntoView({ block: "start" });
      toast("Elegí el " + pendingRank + "º puesto");
      return;
    }

    if (/guardar once|confirmar podio|confirmar portero|confirmar voto aura|confirmar premio s[oó]crates|pasar a resumen/.test(lower)) {
      if (locked()) {
        event.preventDefault();
        event.stopImmediatePropagation();
        return;
      }
      return;
    }

    if (/agregar al once|en lista de espera|sustituir|asignar|elegir guardameta|seleccionar nominado|1º|2º|3º|cambiar/.test(lower)) {
      if (!voter) {
        event.preventDefault();
        event.stopImmediatePropagation();
        showGate();
        return;
      }
      if (locked()) {
        event.preventDefault();
        event.stopImmediatePropagation();
        return;
      }
    }

    if (button.id === "filter-myvotes" || /mis votos|mi selecci[oó]n/.test(lower)) {
      myVotesFilter(button);
      return;
    }
    if (button.id === "filter-all") {
      applyFilter(function () { return true; }, button);
      return;
    }
    if (button.id === "filter-toty") {
      applyFilter(function (card) { return /toty|once|equipo del a[nñ]o/.test(card); }, button);
      return;
    }
    if (button.id === "filter-gold") {
      applyFilter(function (card) { return /oro|bal[oó]n|guante|aura|s[oó]crates/.test(card); }, button);
      return;
    }

    var test = null;
    if (/^todos\b|delanteros|medios|mediocampo|defensas|porteros|m[aá]s vallas|mayor efectividad|campeones|m[ií]stica|liderazgo|[ií]cono cultural|equipo del a[nñ]o/.test(lower) && label.length < 48) {
      test = filterTest(lower);
    }
    if (test) {
      applyFilter(test, button);
      return;
    }

    if (/reiniciar|limpiar/.test(lower) || lower.indexOf("restart_alt") !== -1) {
      clearCategory();
      return;
    }

    if (/guardar borrador|bookmark/.test(lower)) {
      save(load());
      toast("Borrador guardado en este navegador");
      return;
    }

    if (/^share$|compartir/.test(lower)) {
      share("Mi boleta Football Awards 2026 · " + hashOf(load()));
      return;
    }

    if (/download|descargar/.test(lower)) {
      download("boleta-football-awards-2026.csv", snapshot(), "text/csv");
      toast("Boleta descargada");
      return;
    }

    if (/copiar/.test(lower) || lower.indexOf("content_copy") !== -1) {
      copyText(hashOf(load()));
      fillSummary();
      return;
    }

    if (/^swap_vert$/.test(lower)) {
      rotatePodio();
      return;
    }

    if (/sustituir/.test(lower)) {
      remember("toty", "", "", button);
      markPicked(button);
      return;
    }

    if (/cambiar voto/.test(lower)) {
      var roster = document.getElementById("roster-aura") || document.querySelector(".candidate-card, .nominee-card");
      if (roster && roster.scrollIntoView) roster.scrollIntoView({ behavior: motion ? "smooth" : "auto", block: "center" });
      toast("Elegí otro candidato");
      return;
    }

    if (/^cambiar$/.test(lower)) {
      var around = contextText(button).toLowerCase();
      if (/5 punto/.test(around)) pendingRank = "1";
      else if (/3 punto/.test(around)) pendingRank = "2";
      else if (/1 punto/.test(around)) pendingRank = "3";
      toast(pendingRank ? "Elegí el nuevo " + pendingRank + "º" : "Elegí otro candidato");
      var nextCard = button.closest("article");
      if (nextCard && nextCard.nextElementSibling && nextCard.nextElementSibling.scrollIntoView) {
        nextCard.nextElementSibling.scrollIntoView({ behavior: motion ? "smooth" : "auto", block: "center" });
      }
      return;
    }

    if (/^close$/.test(lower)) {
      removePlayer(playerName(button));
      return;
    }

    if (/modificar/.test(lower)) {
      var route = routeFor(contextText(button));
      if (route) go(route[0], route[1]);
      else toast("Elegí el premio a modificar");
      return;
    }

    if (/verificar/.test(lower)) {
      go("/credencial.html", "/m/credencial.html");
      return;
    }

    if (/ver campo/.test(lower)) {
      go("/toty.html", "/m/toty.html");
      return;
    }

    if (/revisar once/.test(lower)) {
      var count = (load().toty || []).length;
      if (count < 11) toast("Llevás " + count + " de 11 jugadores");
      else go("/resumen.html", "/m/resumen.html");
      return;
    }

    if (/candidatos restantes|expand_more|filtrar/.test(lower)) {
      var grid = document.querySelector("h3");
      playerCards().forEach(function (card) { card.style.display = ""; });
      if (grid && grid.scrollIntoView) grid.scrollIntoView({ behavior: motion ? "smooth" : "auto", block: "center" });
      toast("Grilla completa");
      return;
    }

    if (/actualizado|history/.test(lower)) {
      button.lastChild && (button.lastChild.textContent = " Actualizado: ahora");
      toast("Escrutinio actualizado");
      return;
    }

    var panel = panelFrom(label);
    if (panel && /^(resumen|global|bal[oó]n|once ideal|toty|guante|premio|mapa)/.test(lower)) {
      if (button.parentElement) {
        Array.prototype.forEach.call(button.parentElement.querySelectorAll("button"), function (peer) {
          peer.classList.remove("gala-on");
        });
      }
      button.classList.add("gala-on");
      showPanel(panel);
      return;
    }

    if (category() === "toty" && /4-3-3|4-4-2|3-5-2|4-2-3-1/.test(lower)) {
      if (locked()) return;
      var ballot = load();
      ballot.formation = label;
      save(ballot);
      if (button.parentElement) {
        Array.prototype.forEach.call(button.parentElement.querySelectorAll("button"), function (peer) {
          peer.classList.remove("gala-picked");
        });
      }
      button.classList.add("gala-picked");
      toast("Formación " + label);
      return;
    }

    var rank = label.match(/^([123])º/);
    var name = playerName(button);
    if (rank) {
      remember("podio", name, rank[1], button);
      markPicked(button);
      return;
    }

    if (/asignar al podio|asignar a mi podio|\+ asignar/.test(lower)) {
      remember("podio", name, "", button);
      markPicked(button);
      return;
    }

    if (/agregar al once|en lista de espera/.test(lower)) {
      remember("toty", name, "", button);
      markPicked(button);
      return;
    }

    if (/seleccionar como guante|elegir guardameta|guardameta asignado|voto asignado/.test(lower)) {
      remember("guante", name || ballotName(), "", button);
      markPicked(button);
      return;
    }

    if (/asignar voto aura|seleccionado/.test(lower) && category() === "aura") {
      remember("aura", name, "", button);
      markPicked(button);
      return;
    }

    if (/seleccionar nominado|voto seleccionado|cambiar elecci[oó]n/.test(lower) || (category() === "socrates" && /add_circle|seleccionar/.test(lower))) {
      if (/cambiar/.test(lower)) {
        clearCategory();
        return;
      }
      remember("socrates", name, "", button);
      markPicked(button);
      return;
    }

    if (/add_circle/.test(lower)) {
      var kind = category();
      if (kind === "balon") remember("podio", name, "", button);
      else if (kind === "toty") remember("toty", name, "", button);
      else if (kind === "aura") remember("aura", name, "", button);
      else if (kind === "socrates") remember("socrates", name, "", button);
      else if (kind === "guante") remember("guante", name, "", button);
      if (kind) markPicked(button);
    }
  }

  function ballotName() {
    var spotlight = document.getElementById("spotlight-name");
    return spotlight ? text(spotlight) : "";
  }

  function wrapNative() {
    if (typeof window.selectKeeper === "function" && !window.selectKeeper.gala) {
      var keeper = window.selectKeeper;
      var wrapped = function (name, ovr, country, club, trophies, cleanSheets, penalties, xg, btn) {
        if (!voter) {
          showGate();
          return;
        }
        if (locked()) return;
        var player = btn ? profileFrom(btn) : { name: name, ovr: String(ovr || ""), club: club || "", line: (club || "") + (country ? " • " + country : "") };
        if (!player.name) player.name = name;
        var ballot = load();
        ballot.guante = player.name;
        storeFace(ballot, "guante", player);
        save(ballot);
        paintShowcase(player);
        paintPicks(ballot);
        return keeper.apply(this, arguments);
      };
      wrapped.gala = true;
      window.selectKeeper = wrapped;
    }
    if (typeof window.selectCandidate === "function" && !window.selectCandidate.gala) {
      var candidate = window.selectCandidate;
      var wrappedCandidate = function (id, name, org) {
        if (!voter) {
          showGate();
          return;
        }
        if (locked()) return;
        var card = document.querySelector('[data-nominee="' + id + '"]');
        var player = card ? profileFrom(card.querySelector("button") || card) : { name: name, line: org || "" };
        if (!player.name) player.name = name;
        if (org && !player.line) player.line = org;
        var ballot = load();
        ballot.socrates = player.name;
        storeFace(ballot, "socrates", player);
        save(ballot);
        paintShowcase(player);
        paintPicks(ballot);
        return candidate.apply(this, arguments);
      };
      wrappedCandidate.gala = true;
      window.selectCandidate = wrappedCandidate;
    }
  }

  injectChrome();
  resumeVoter();
  markNav();
  tagPanels();
  bindSearch();
  blankPitch();
  mountLiga();
  blankFocus();
  scrubFiction();
  paintProgress(load());
  paintPicks(load());
  restoreBoard();
  updateMeters();
  fillSummary();
  wrapNative();
  if (!voter) showGate();

  document.addEventListener("click", onClick, true);
  window.addEventListener("pageshow", function (event) {
    if (event.persisted) location.reload();
  });
  window.addEventListener("storage", function (event) {
    if (voter && (event.key === PROFILE + voter.key || event.key === null)) location.reload();
  });

  if (motion) {
    document.addEventListener("click", function (event) {
      var link = event.target.closest && event.target.closest("a[href]");
      if (!link) return;
      var href = link.getAttribute("href") || "";
      if (!href || href.charAt(0) === "#" || /^https?:/i.test(href)) return;
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
      if (link.target && link.target !== "_self") return;
      event.preventDefault();
      document.body.classList.add("gala-leave");
      setTimeout(function () {
        location.href = link.href;
      }, 160);
    }, true);
  }
})();
