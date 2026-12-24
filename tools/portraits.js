// Atelier des portraits en papier découpé. Chaque personnage est une recette de pièces (tête, coiffure, moustache…).
// tools/portraits.py transforme ces recettes en images (images-sources/*.png), puis lance tools/images.py.
// Repère : carré de 200 × 200, visage centré vers (100, 100).

const INK = "#2A2230", CREAM = "#F4EBD9", WHITE = "#FBF7EF", LENS = "#E9EFF2", LIP = "#C8362B", PINK = "#E58C8C";
export const SKIN = [["#F3CDAE", "#DDA27F"], ["#E8AD84", "#C9875F"], ["#C98B5E", "#A66C43"], ["#9C6440", "#7A4A2C"], ["#6E4428", "#52301B"]];
export const HAIR = { noir: "#2A2230", brun: "#6B3E26", roux: "#C4622D", blond: "#E2B04A", gris: "#A9A39B", blanc: "#ECE7DE", bleu: "#3E7CC4" };

const mirror = (s) => `<g transform="matrix(-1 0 0 1 200 0)">${s}</g>`;
const both = (s) => s + mirror(s);
const g = (s, f = "p") => (s ? `<g filter="url(#${f})">${s}</g>` : "");
const path = (d, fill, more = "") => `<path d="${d}" fill="${fill}" ${more}/>`;
const line = (d, color, w = 3.5) => `<path d="${d}" fill="none" stroke="${color}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;

// ---------- têtes ----------
const HEADS = {
  oval: { hw: 44, top: 48, bot: 152, d: "M56 100a44 52 0 1 0 88 0a44 52 0 1 0-88 0z" },
  rond: { hw: 48, top: 54, bot: 150, d: "M52 102a48 47 0 1 0 96 0a48 47 0 1 0-96 0z" },
  long: { hw: 39, top: 42, bot: 154, d: "M61 98a39 56 0 1 0 78 0a39 56 0 1 0-78 0z" },
  carre: { hw: 43, top: 47, bot: 154, d: "M57 72Q57 47 100 47T143 72V118Q141 154 100 154T57 118Z" },
  poire: { hw: 46, top: 48, bot: 156, d: "M68 64Q100 40 132 64Q150 98 146 128Q138 156 100 156T54 128Q50 98 68 64Z" },
};

// ---------- coiffures : [derrière la tête, devant] ----------
function hair(style, c, h) {
  const { hw, top } = h, L = 100 - hw, R = 100 + hw;
  switch (style) {
    case "brosse": return ["", path(`M${L - 2} 90Q${L - 6} ${top - 8} 100 ${top - 10}Q${R + 6} ${top - 8} ${R + 2} 90L${R - 6} 72Q100 ${top + 10} ${L + 6} 72Z`, c)];
    case "raie": return ["", path(`M${L - 2} 94Q${L - 6} ${top - 6} 108 ${top - 9}Q${R + 8} ${top - 2} ${R + 2} 92L${R - 4} 74Q122 ${top + 6} 92 ${top + 18}Q${L + 10} ${top + 26} ${L + 4} 94Z`, c)];
    case "chauve": return ["", both(path(`M${L - 4} 108Q${L - 10} 78 ${L + 8} 70Q${L + 2} 90 ${L + 6} 108Z`, c)) + `<ellipse cx="86" cy="${top + 12}" rx="10" ry="5" fill="#fff" opacity=".45"/>`];
    case "couronne": return ["", both(path(`M${L - 4} 108Q${L - 10} 78 ${L + 8} 70Q${L + 2} 90 ${L + 6} 108Z`, c)) + line(`M94 ${top + 2}q-4-12 2-16M102 ${top + 1}q2-12 10-12`, c, 3)];
    case "afro": return [`<circle cx="100" cy="${top + 26}" r="${hw + 27}" fill="${c}"/>`, path(`M${L - 2} 86Q${L} ${top} 100 ${top - 2}Q${R} ${top} ${R + 2} 86Q${R - 10} ${top + 22} 100 ${top + 20}Q${L + 10} ${top + 22} ${L - 2} 86Z`, c)];
    case "bob": return [path(`M${L - 12} 132Q${L - 18} ${top - 12} 100 ${top - 14}Q${R + 18} ${top - 12} ${R + 12} 132Q${R + 2} 140 ${R - 6} 130V90H${L + 6}V130Q${L - 2} 140 ${L - 12} 132Z`, c), path(`M${L + 2} 88V${top + 12}Q100 ${top - 10} ${R - 2} ${top + 12}V88Q100 80 ${L + 2} 88Z`, c)];
    case "chignon": return [`<circle cx="100" cy="${top - 12}" r="17" fill="${c}"/>`, path(`M${L - 2} 104Q${L - 4} ${top - 4} 100 ${top - 3}Q${R + 4} ${top - 4} ${R + 2} 104Q${R - 2} ${top + 26} 105 ${top + 15}L100 ${top + 7}L95 ${top + 15}Q${L + 2} ${top + 26} ${L - 2} 104Z`, c)];
    case "queue": return [path(`M${R - 4} ${top + 16}Q${R + 30} ${top + 20} ${R + 22} 140Q${R + 14} 160 ${R + 2} 150Q${R + 14} 120 ${R - 6} ${top + 30}Z`, c), path(`M${L - 2} 98Q${L - 3} ${top - 4} 100 ${top - 4}Q${R + 3} ${top - 4} ${R + 2} 98Q${R - 6} ${top + 20} 100 ${top + 16}Q${L + 6} ${top + 20} ${L - 2} 98Z`, c)];
    case "boucles": {
      let s = ""; for (let i = 0; i <= 8; i++) { const a = Math.PI * (1.05 + (0.9 * i) / 8); s += `<circle cx="${100 + Math.cos(a) * (hw + 4)}" cy="${top + 34 + Math.sin(a) * 40}" r="13" fill="${c}"/>`; }
      return [path(`M${L - 10} 120Q${L - 12} ${top} 100 ${top - 6}Q${R + 12} ${top} ${R + 10} 120Z`, c), s];
    }
    case "banane": return ["", path(`M${L} 90Q${L - 5} ${top - 2} 92 ${top - 14}Q128 ${top - 32} ${R + 10} ${top - 4}Q${R + 6} ${top + 22} ${R + 1} 90L${R - 6} 74Q100 ${top + 12} ${L + 6} 74Z`, c)];
    case "mulet": return [path(`M${L - 4} 92L${L - 8} 158Q100 168 ${R + 8} 158L${R + 4} 92Z`, c), path(`M${L - 2} 90Q${L - 4} ${top - 6} 100 ${top - 8}Q${R + 4} ${top - 6} ${R + 2} 90L${R - 6} 74Q100 ${top + 12} ${L + 6} 74Z`, c)];
    case "longs": return [path(`M${L - 8} 104Q${L - 10} ${top - 8} 100 ${top - 10}Q${R + 10} ${top - 8} ${R + 8} 104L${R + 12} 178H${L - 12}Z`, c), path(`M${L - 2} 108Q${L - 3} ${top - 6} 100 ${top - 6}Q${R + 3} ${top - 6} ${R + 2} 108Q${R - 6} ${top + 16} 100 ${top + 12}Q${L + 6} ${top + 16} ${L - 2} 108Z`, c)];
    default: return ["", ""];
  }
}

// ---------- traits du visage ----------
const ex = (h) => Math.round(h.hw * 0.39);
function brows(style, c, h) {
  const x = 100 - ex(h);
  const one = {
    droit: path(`M${x - 11} 82h22v5h-22z`, c, 'rx="2"'),
    epais: path(`M${x - 12} 79h24l-1 9h-23z`, c),
    fronce: path(`M${x - 12} 77L${x + 11} 84V89L${x - 12} 83Z`, c),
    haut: path(`M${x - 11} 81Q${x} 69 ${x + 11} 81V85Q${x} 74 ${x - 11} 85Z`, c),
    triste: path(`M${x - 12} 85L${x + 11} 78V83L${x - 12} 90Z`, c),
  }[style];
  return one ? both(one) : "";
}
function eyes(style, h, look = 1.5) {
  const x = 100 - ex(h), y = 100;
  const pup = (dx, r = 4.2) => `<circle cx="${x + dx}" cy="${y + 1}" r="${r}" fill="${INK}"/>`;
  switch (style) {
    case "ronds": return both(`<circle cx="${x}" cy="${y}" r="9" fill="${WHITE}"/>`) + `<circle cx="${x + look}" cy="${y + 1}" r="4.2" fill="${INK}"/><circle cx="${200 - x + look}" cy="${y + 1}" r="4.2" fill="${INK}"/>`;
    case "grands": return both(`<circle cx="${x}" cy="${y}" r="11.5" fill="${WHITE}"/>`) + `<circle cx="${x + look}" cy="${y + 1}" r="5.2" fill="${INK}"/><circle cx="${200 - x + look}" cy="${y + 1}" r="5.2" fill="${INK}"/>`;
    case "points": return both(`<circle cx="${x}" cy="${y}" r="4.6" fill="${INK}"/>`);
    case "louche": return both(`<circle cx="${x}" cy="${y}" r="9" fill="${WHITE}"/>` + pup(4));
    case "miclos": return both(`<circle cx="${x}" cy="${y}" r="9" fill="${WHITE}"/>${pup(1)}<path d="M${x - 10} ${y + 1}A10 10 0 0 1 ${x + 10} ${y + 1}Z" fill="var(--lid)"/>`);
    case "mechant": return both(`<clipPath id="ey${look}"><circle cx="${x}" cy="${y}" r="9"/></clipPath><circle cx="${x}" cy="${y}" r="9" fill="${WHITE}"/>${pup(2.5, 3.6)}<path clip-path="url(#ey${look})" d="M${x - 12} ${y - 13}H${x + 12}V${y - 1}L${x - 12} ${y - 8}Z" fill="var(--lid)"/>`);
    case "dort": return both(line(`M${x - 8} ${y - 1}Q${x} ${y + 8} ${x + 8} ${y - 1}`, INK, 3.6));
    case "joie": return both(line(`M${x - 8} ${y + 3}Q${x} ${y - 7} ${x + 8} ${y + 3}`, INK, 3.6));
    case "vise": return line(`M${x - 9} ${y - 2}Q${x} ${y + 5} ${x + 9} ${y - 2}`, INK, 4) + `<circle cx="${200 - x}" cy="${y}" r="11.5" fill="${WHITE}"/><circle cx="${200 - x - 2}" cy="${y + 2}" r="4.6" fill="${INK}"/>`;
    case "unoeil": return line(`M${x - 8} ${y - 1}Q${x} ${y + 8} ${x + 8} ${y - 1}`, INK, 3.6) + `<circle cx="${200 - x}" cy="${y}" r="9" fill="${WHITE}"/><circle cx="${200 - x - 3}" cy="${y + 2}" r="4.2" fill="${INK}"/><path d="M${200 - x - 10} ${y - 1}A10 10 0 0 1 ${200 - x + 10} ${y - 1}Z" fill="var(--lid)"/>`;
    case "clin": return line(`M${x - 8} ${y + 2}h16`, INK, 3.6) + `<circle cx="${200 - x}" cy="${y}" r="9" fill="${WHITE}"/><circle cx="${200 - x + 1}" cy="${y + 1}" r="4.2" fill="${INK}"/>`;
    default: return "";
  }
}
function nose(style, c) {
  return {
    triangle: path("M100 92L114 121Q101 128 88 121Z", c),
    boule: `<circle cx="100" cy="117" r="10" fill="${c}"/>`,
    crochet: path("M97 88Q124 108 113 122Q102 129 91 121Q103 116 97 88Z", c),
    petit: line("M95 117Q100 123 105 117", c, 4),
    retrousse: path("M99 98Q104 112 113 118Q105 127 91 120Z", c),
  }[style] || "";
}
function mouth(style, y = 137) {
  return {
    sourire: line(`M88 ${y}Q100 ${y + 9} 112 ${y}`, INK),
    dents: path(`M84 ${y - 2}Q100 ${y + 18} 116 ${y - 2}Z`, WHITE) + line(`M84 ${y - 2}Q100 ${y + 18} 116 ${y - 2}Z`, INK, 3),
    o: `<ellipse cx="100" cy="${y + 3}" rx="6" ry="8" fill="#5B1F25"/>`,
    pince: line(`M90 ${y + 2}Q100 ${y - 4} 110 ${y + 2}`, LIP, 4.5),
    grimace: line(`M86 ${y + 2}l5-4 5 4 5-4 5 4 5-4 4 3`, INK, 3.2),
    langue: path(`M84 ${y - 2}Q100 ${y + 18} 116 ${y - 2}Z`, "#5B1F25") + path(`M93 ${y + 4}Q100 ${y + 18} 107 ${y + 4}Z`, "#E0707A"),
    rouge: path(`M85 ${y}Q92 ${y - 7} 100 ${y - 3}Q108 ${y - 7} 115 ${y}Q108 ${y + 10} 100 ${y + 10}Q92 ${y + 10} 85 ${y}Z`, LIP),
    rougepince: path(`M88 ${y + 2}Q94 ${y - 4} 100 ${y - 1}Q106 ${y - 4} 112 ${y + 2}Q106 ${y + 6} 100 ${y + 5}Q94 ${y + 6} 88 ${y + 2}Z`, LIP),
    narquois: line(`M90 ${y + 1}Q104 ${y + 6} 113 ${y - 4}`, INK),
  }[style] || "";
}
function moustache(style, c, h) {
  const { hw } = h;
  return {
    guidon: path("M100 124C82 112 62 120 48 106C44 124 60 138 80 134C90 132 96 130 100 128C104 130 110 132 120 134C140 138 156 124 152 106C138 120 118 112 100 124Z", c),
    gauloise: path("M100 117Q76 113 65 128Q63 146 72 151Q78 134 100 132Q122 134 128 151Q137 146 135 128Q124 113 100 117Z", c),
    brosse: path("M75 121Q100 112 125 121L123 134Q100 128 77 134Z", c),
    fine: path("M78 128Q100 119 122 128L122 132Q100 125 78 132Z", c),
    pointes: path("M100 123Q84 119 74 123Q63 126 57 106Q61 128 76 132Q90 132 100 128Q110 132 124 132Q139 128 143 106Q137 126 126 123Q116 119 100 123Z", c),
    cheval: path("M74 120Q100 111 126 120L133 160H122L118 131Q100 125 82 131L78 160H67Z", c),
    balai: path("M69 127Q100 106 131 127V132L125 137 119 131 113 138 107 132 100 139 93 132 87 138 81 131 75 137 69 132Z", c),
    barbe: path(`M${100 - hw + 1} 104Q${100 - hw - 2} 152 100 166Q${100 + hw + 2} 152 ${100 + hw - 1} 104Q${100 + hw - 8} 134 100 142Q${100 - hw + 8} 134 ${100 - hw + 1} 104Z`, c) + path("M75 121Q100 112 125 121L123 133Q100 127 77 133Z", c),
  }[style] || "";
}
function glasses(style, c, h) {
  const x = 100 - ex(h), y = 100;
  switch (style) {
    case "rondes": return both(`<circle cx="${x}" cy="${y}" r="14" fill="${c}"/><circle cx="${x}" cy="${y}" r="10.5" fill="${LENS}"/>`) + path(`M${x + 12} ${y - 3}h${2 * (100 - x) - 24}v5h-${2 * (100 - x) - 24}z`, c);
    case "epaisses": return both(`<circle cx="${x}" cy="${y}" r="16" fill="${c}"/><circle cx="${x}" cy="${y}" r="10.5" fill="${LENS}"/>`) + path(`M${x + 13} ${y - 4}h${2 * (100 - x) - 26}v7h-${2 * (100 - x) - 26}z`, c);
    case "carrees": return both(`<rect x="${x - 15}" y="${y - 11}" width="30" height="23" rx="4" fill="${c}"/><rect x="${x - 11}" y="${y - 7}" width="22" height="15" rx="2" fill="${LENS}"/>`) + path(`M${x + 14} ${y - 3}h${2 * (100 - x) - 28}v5h-${2 * (100 - x) - 28}z`, c);
    case "papillon": return both(path(`M${x - 18} ${y - 6}Q${x - 14} ${y - 17} ${x + 8} ${y - 13}Q${x + 18} ${y - 10} ${x + 17} ${y + 2}Q${x + 14} ${y + 13} ${x} ${y + 13}Q${x - 14} ${y + 11} ${x - 18} ${y - 6}Z`, c) + path(`M${x - 11} ${y - 4}Q${x - 8} ${y - 10} ${x + 6} ${y - 8}Q${x + 12} ${y - 6} ${x + 11} ${y + 1}Q${x + 9} ${y + 8} ${x} ${y + 8}Q${x - 9} ${y + 7} ${x - 11} ${y - 4}Z`, LENS)) + path(`M${x + 15} ${y - 4}h${2 * (100 - x) - 30}v5h-${2 * (100 - x) - 30}z`, c);
    case "loupe": return both(`<circle cx="${x}" cy="${y}" r="17" fill="${c}"/><circle cx="${x}" cy="${y}" r="13" fill="${LENS}"/>`) + path(`M${x + 15} ${y - 3}h${2 * (100 - x) - 30}v6h-${2 * (100 - x) - 30}z`, c);
    case "aviateur": return both(path(`M${x - 16} ${y - 9}H${x + 15}Q${x + 17} ${y + 15} ${x} ${y + 14}Q${x - 18} ${y + 12} ${x - 16} ${y - 9}Z`, c) + path(`M${x - 13} ${y - 6}H${x + 12}Q${x + 13} ${y + 11} ${x} ${y + 10}Q${x - 14} ${y + 9} ${x - 13} ${y - 6}Z`, "#3B4350")) + path(`M${x + 14} ${y - 8}h${2 * (100 - x) - 28}v4h-${2 * (100 - x) - 28}z`, c);
    case "monocle": return `<circle cx="${200 - x}" cy="${y}" r="14" fill="${c}"/><circle cx="${200 - x}" cy="${y}" r="11" fill="${LENS}"/>` + line(`M${214 - x} ${y + 6}Q${224 - x} 140 ${200 - x} 170`, c, 2.2);
    case "demilune": return both(path(`M${x - 14} ${y + 8}H${x + 14}Q${x + 13} ${y + 22} ${x} ${y + 22}Q${x - 13} ${y + 22} ${x - 14} ${y + 8}Z`, c) + path(`M${x - 10} ${y + 11}H${x + 10}Q${x + 9} ${y + 18} ${x} ${y + 18}Q${x - 9} ${y + 18} ${x - 10} ${y + 11}Z`, LENS)) + path(`M${x + 12} ${y + 9}h${2 * (100 - x) - 24}v4h-${2 * (100 - x) - 24}z`, c);
    case "etoiles": {
      const star = (cx, r1, r2) => { let d = ""; for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, r = i % 2 ? r2 : r1; d += `${i ? "L" : "M"}${(cx + Math.cos(a) * r).toFixed(1)} ${(y + Math.sin(a) * r).toFixed(1)}`; } return d + "Z"; };
      return both(path(star(x, 21, 11), c) + `<circle cx="${x}" cy="${y}" r="8.5" fill="${LENS}"/>`) + path(`M${x + 10} ${y - 2}h${2 * (100 - x) - 20}v4h-${2 * (100 - x) - 20}z`, c);
    }
    default: return "";
  }
}

// ---------- chapeaux ----------
function hat(style, c, h, c2 = INK) {
  const { hw, top } = h, L = 100 - hw, R = 100 + hw;
  return {
    beret: path(`M${L - 6} ${top + 22}Q${L - 4} ${top - 14} 104 ${top - 14}Q${R + 14} ${top - 10} ${R + 6} ${top + 16}Q100 ${top + 2} ${L - 6} ${top + 22}Z`, c) + path(`M104 ${top - 13}l3-9 4 1-3 9z`, c),
    bob: path(`M${L - 2} ${top + 26}Q${L + 2} ${top - 18} 100 ${top - 20}Q${R - 2} ${top - 18} ${R + 2} ${top + 26}Q${R + 22} ${top + 30} ${R + 24} ${top + 40}Q100 ${top + 22} ${L - 24} ${top + 40}Q${L - 22} ${top + 30} ${L - 2} ${top + 26}Z`, c) + path(`M${L + 1} ${top + 16}Q100 ${top + 4} ${R - 1} ${top + 16}L${R} ${top + 24}Q100 ${top + 12} ${L} ${top + 24}Z`, c2),
    paille: path(`M${L + 4} ${top + 18}Q${L + 6} ${top - 16} 100 ${top - 16}Q${R - 6} ${top - 16} ${R - 4} ${top + 18}Z`, c) + `<ellipse cx="100" cy="${top + 19}" rx="${hw + 34}" ry="12" fill="${c}"/>` + path(`M${L + 4} ${top + 8}H${R - 4}V${top + 17}H${L + 4}Z`, c2),
    casquette: path(`M${L - 2} ${top + 30}Q${L} ${top - 14} 100 ${top - 14}Q${R} ${top - 14} ${R + 2} ${top + 30}Z`, c) + path(`M${L - 2} ${top + 28}Q${L - 28} ${top + 30} ${L - 34} ${top + 40}Q${L - 6} ${top + 42} ${L + 30} ${top + 34}Z`, c2) + `<circle cx="100" cy="${top - 12}" r="4" fill="${c2}"/>`,
    visiere: path(`M${L - 2} ${top + 24}Q100 ${top + 12} ${R + 2} ${top + 24}V${top + 32}Q100 ${top + 20} ${L - 2} ${top + 32}Z`, c) + path(`M${L + 8} ${top + 30}Q100 ${top + 54} ${R - 8} ${top + 30}Q100 ${top + 36} ${L + 8} ${top + 30}Z`, c2),
    bonnet: path(`M${L - 3} ${top + 30}Q${L} ${top - 16} 100 ${top - 16}Q${R} ${top - 16} ${R + 3} ${top + 30}Z`, c) + path(`M${L - 5} ${top + 18}H${R + 5}V${top + 34}H${L - 5}Z`, c2) + `<circle cx="100" cy="${top - 18}" r="11" fill="${c2}"/>`,
    bandeau: path(`M${L - 2} ${top + 22}Q100 ${top + 8} ${R + 2} ${top + 22}V${top + 32}Q100 ${top + 18} ${L - 2} ${top + 32}Z`, c) + path(`M${R} ${top + 24}l14 6-4 8-12-4z`, c),
    toque: path(`M${L + 2} ${top + 22}V${top - 4}Q${L - 14} ${top - 18} ${L + 4} ${top - 34}Q${L + 16} ${top - 52} 100 ${top - 46}Q${R - 16} ${top - 52} ${R - 4} ${top - 34}Q${R + 14} ${top - 18} ${R - 2} ${top - 4}V${top + 22}Z`, WHITE) + path(`M${L + 2} ${top + 8}H${R - 2}V${top + 22}H${L + 2}Z`, CREAM),
    lunettestete: both(path(`M${100 - ex(h) - 15} ${top + 12}H${100 - ex(h) + 14}Q${100 - ex(h) + 15} ${top + 30} ${100 - ex(h)} ${top + 30}Q${100 - ex(h) - 16} ${top + 28} ${100 - ex(h) - 15} ${top + 12}Z`, "#3B4350")) + path(`M${100 - ex(h) + 12} ${top + 13}h${2 * ex(h) - 24}v4h-${2 * ex(h) - 24}z`, c),
    casque: path(`M${L - 6} 104Q${L - 10} ${top - 18} 100 ${top - 20}Q${R + 10} ${top - 18} ${R + 6} 104H${R - 2}Q${R + 2} ${top - 8} 100 ${top - 10}Q${L - 2} ${top - 8} ${L + 2} 104Z`, c) + both(`<rect x="${L - 14}" y="88" width="18" height="30" rx="8" fill="${c2}"/>`),
    fleur: (() => { let s = ""; for (let i = 0; i < 5; i++) { const a = (i * 2 * Math.PI) / 5; s += `<circle cx="${L + 10 + Math.cos(a) * 8}" cy="${top + 14 + Math.sin(a) * 8}" r="7" fill="${c}"/>`; } return s + `<circle cx="${L + 10}" cy="${top + 14}" r="5" fill="${c2}"/>`; })(),
  }[style] || "";
}

// ---------- corps ----------
function body(b, skin2, id) {
  const shape = "M22 200Q24 156 100 150Q176 156 178 200Z";
  const clip = `<clipPath id="c${id}"><path d="${shape}"/></clipPath>`;
  let deco = "";
  const a = b.accent || CREAM;
  switch (b.style) {
    case "marin": deco = `<g clip-path="url(#c${id})">${[168, 182, 196].map((y) => `<rect x="0" y="${y}" width="200" height="6" fill="${a}"/>`).join("")}</g>`; break;
    case "pois": case "hawaii": {
      const pts = [[44, 176, 7], [70, 192, 6], [132, 172, 7], [158, 186, 6], [112, 196, 5], [56, 160, 5], [146, 160, 5]];
      deco = `<g clip-path="url(#c${id})">${pts.map(([x, y, r]) => b.style === "pois" ? `<circle cx="${x}" cy="${y}" r="${r * 0.7}" fill="${a}"/>` : [0, 1, 2, 3, 4].map((i) => `<circle cx="${x + Math.cos(i * 1.257) * r * 0.9}" cy="${y + Math.sin(i * 1.257) * r * 0.9}" r="${r * 0.6}" fill="${a}"/>`).join("") + `<circle cx="${x}" cy="${y}" r="${r * 0.4}" fill="${CREAM}"/>`).join("")}</g>`;
      break;
    }
    case "cardigan": deco = line("M100 152V200", "rgba(0,0,0,.25)", 2.5) + [166, 180, 194].map((y) => `<circle cx="106" cy="${y}" r="3" fill="${a}"/>`).join(""); break;
    case "costume": deco = path("M100 150L72 158 92 200H108L128 158Z", WHITE) + path("M100 158L94 166 100 200 106 166Z", a) + path("M72 157L92 200H70L60 166Z", "rgba(0,0,0,.18)") + path("M128 157L108 200H130L140 166Z", "rgba(0,0,0,.18)"); break;
    case "col": deco = path("M100 152L80 150 86 166Z", a) + path("M100 152L120 150 114 166Z", a); break;
    case "roule": deco = `<rect x="78" y="141" width="44" height="20" rx="8" fill="${a}"/>`; break;
  }
  const neck = path(`M85 126H115V152Q100 160 85 152Z`, skin2);
  const v = b.style === "v" ? path("M80 152L100 176 120 152Z", skin2) : b.style === "tshirt" ? `<ellipse cx="100" cy="153" rx="17" ry="7" fill="${skin2}"/>` : "";
  return `<defs>${clip}</defs>` + g(neck) + g(path(shape, b.color) + deco + v);
}

// ---------- accessoires ----------
function extra(name, r, h) {
  const x = 100 - ex(h);
  return {
    joues: both(`<ellipse cx="${x - 2}" cy="120" rx="10" ry="6" fill="${PINK}" opacity=".75"/>`),
    rousseur: both([[x - 6, 114], [x + 2, 117], [x - 1, 110], [x + 7, 112]].map(([a, b]) => `<circle cx="${a}" cy="${b}" r="1.6" fill="#B5673E"/>`).join("")),
    coupdesoleil: both(`<ellipse cx="${x - 2}" cy="119" rx="12" ry="7" fill="#E8665A" opacity=".8"/>`),
    creme: path("M92 108H108V114H92Z", WHITE),
    grain: `<circle cx="${200 - x + 10}" cy="128" r="2.6" fill="${INK}"/>`,
    oreilles: both(`<circle cx="${100 - h.hw + 1}" cy="126" r="4.5" fill="#E9D27A"/>`),
    perles: `<path d="M66 154Q100 182 134 154" fill="none" stroke="${WHITE}" stroke-width="8" stroke-dasharray="0.1 10" stroke-linecap="round"/>`,
    noeud: path("M100 160L84 151V169ZM100 160L116 151V169Z", r.accent2 || LIP) + `<circle cx="100" cy="160" r="4.5" fill="${r.accent2 || LIP}"/>`,
    appareil: line("M74 150L100 170 126 150", INK, 3.5) + `<rect x="82" y="164" width="38" height="26" rx="5" fill="${INK}"/><circle cx="101" cy="177" r="8" fill="#9AA3AD"/><circle cx="101" cy="177" r="4" fill="${INK}"/><rect x="88" y="160" width="10" height="6" fill="${INK}"/>`,
    goutte: path(`M${200 - x + 22} 82Q${200 - x + 30} 92 ${200 - x + 26} 97Q${200 - x + 20} 100 ${200 - x + 18} 94Q${200 - x + 18} 90 ${200 - x + 22} 82Z`, "#8EC9E8"),
    chaine: `<path d="M80 156Q100 176 120 156" fill="none" stroke="#E2B04A" stroke-width="4" stroke-dasharray="3 3"/>`,
    // le tromblon pointé vers nous : crosse, canon d'acier évasé, gueule cerclée de laiton, puis les deux mains
    tromblon: `<g transform="translate(0 13)">` + path("M128 126L166 127Q182 134 184 152Q183 166 171 165L122 158Z", "#8A4F2A") + line("M136 140Q156 138 175 151", "#5E3720", 3)
      + path("M74 170Q96 158 132 156L128 142Q96 142 74 158Z", "#8A4F2A")
      + path("M60 104Q92 126 118 124L152 122Q157 132 152 144L116 148Q96 152 78 186Z", "#7C7590") + path("M72 172Q92 148 116 142L153 139Q153 142 152 144L116 148Q96 152 78 186Z", "#554E66") + path("M112 123L119 122.500V148L112 149Z", "#E8B64C") + path("M127 123L133 122.500V146L127 147Z", "#E8B64C")
      + path("M142 124Q136 108 148 102L156 107Q149 113 154 125Z", INK) + `<circle cx="149" cy="133" r="5" fill="#E8B64C"/></g>`,
    gueule: `<g transform="translate(0 13)"><ellipse cx="58" cy="146" rx="39" ry="44" fill="#E8B64C"/><ellipse cx="58" cy="146" rx="32" ry="37" fill="#554E66"/><ellipse cx="57" cy="146" rx="28" ry="33" fill="${INK}"/><ellipse cx="64" cy="146" rx="15" ry="19" fill="#120D18"/><path d="M27 128Q33 109 50 104" fill="none" stroke="#FFE9B5" stroke-width="4.500" stroke-linecap="round"/><path d="M36 162Q41 174 52 178" fill="none" stroke="#7C7590" stroke-width="3" stroke-linecap="round"/></g>`,
    mains: path("M96 210Q92 186 104 176L130 178Q137 192 134 210Z", r.body.color) + path("M93 171Q91 157 103 155L121 153Q131 155 130 167Q129 183 113 184Q96 185 93 171Z", r.skin[0]) + line("M103 157q-3 10 1 18M111 155q-3 11 1 20M120 154q-2 11 1 18", r.skin[1], 2.6)
      + path("M148 210Q146 182 158 174L186 180Q193 194 192 210Z", r.body.color) + path("M142 163Q142 149 156 149Q174 149 175 165Q175 181 158 182Q143 181 142 163Z", r.skin[0]) + line("M146 159q8-5 17-2M145 167q9-4 18-1M148 175q8-3 15 0", r.skin[1], 2.6),
    bigoudis: [70, 92, 114, 134].map((x2, i) => `<rect x="${x2 - 7}" y="${h.top - 6 + (i % 2) * 4}" width="16" height="11" rx="5" fill="${["#E58C8C", "#8EC9E8"][i % 2]}"/>`).join(""),
  }[name] || "";
}

const ARME = ["tromblon", "gueule", "mains"];
// ---------- assemblage ----------
export function portrait(r, id = "x") {
  const h = HEADS[r.head], [skin, skin2] = r.skin, hc = HAIR[r.hairColor] || r.hairColor || INK;
  const [back, front] = hair(r.hair, hc, h);
  const ears = both(`<ellipse cx="${100 - h.hw + 1}" cy="106" rx="8" ry="12" fill="${skin}"/>`);
  const below = (r.extras || []).filter((e) => ["perles", "noeud", "appareil", "chaine"].includes(e));
  const above = (r.extras || []).filter((e) => !below.includes(e) && !ARME.includes(e));
  const parts = [
    g(back),
    body(r.body, skin2, id),
    g(below.map((e) => extra(e, r, h)).join(""), "q"),
    g(ears + path(h.d, skin)),
    g(above.filter((e) => ["joues", "rousseur", "coupdesoleil", "grain"].includes(e)).map((e) => extra(e, r, h)).join(""), "q"),
    g(front),
    g(r.mous && r.mous.style === "barbe" ? moustache("barbe", HAIR[r.mous.color] || r.mous.color, h) : "", "p"),
    g(mouth(r.mouth, r.mous ? 140 : 136), "q"),
    g(glasses(r.glasses && r.glasses.style, r.glasses && r.glasses.color, h)),
    g(eyes(r.eyes, h, r.look ?? 1.5).replaceAll("var(--lid)", skin2), "q"),
    g(brows(r.brows, r.browColor ? HAIR[r.browColor] || r.browColor : hc === HAIR.blanc || hc === HAIR.gris ? HAIR.gris : r.hair === "chauve" || r.hair === "couronne" ? hc : hc, h), "q"),
    g(nose(r.nose, r.noseColor || skin2), "q"),
    g(r.mous && r.mous.style !== "barbe" ? moustache(r.mous.style, HAIR[r.mous.color] || r.mous.color, h) : ""),
    g(above.filter((e) => ["creme", "oreilles", "goutte", "bigoudis"].includes(e)).map((e) => extra(e, r, h)).join(""), "q"),
    g(r.hat ? hat(r.hat.style, r.hat.color, h, r.hat.color2) : ""),
    ...ARME.map((e) => g((r.extras || []).includes(e) ? extra(e, r, h) : "")),
  ];
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200">
<defs>
 <filter id="p" x="-15%" y="-15%" width="130%" height="130%"><feTurbulence type="fractalNoise" baseFrequency="0.045" numOctaves="2" seed="${(id.length * 7) % 9}" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="3.2" xChannelSelector="R" yChannelSelector="G" result="d"/><feDropShadow in="d" dx="0.9" dy="1.9" stdDeviation="0.9" flood-color="${INK}" flood-opacity=".38"/></filter>
 <filter id="q" x="-15%" y="-15%" width="130%" height="130%"><feTurbulence type="fractalNoise" baseFrequency="0.06" numOctaves="1" seed="3" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="1.4" xChannelSelector="R" yChannelSelector="G" result="d"/><feDropShadow in="d" dx="0.5" dy="1" stdDeviation="0.5" flood-color="${INK}" flood-opacity=".3"/></filter>
 <filter id="grain" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="1.1" numOctaves="2" seed="11" result="t"/><feColorMatrix in="t" type="matrix" values="0 0 0 0 0.16  0 0 0 0 0.13  0 0 0 0 0.19  0.9 0 0 0 -0.32" result="gr"/><feComposite in="gr" in2="SourceAlpha" operator="in" result="gi"/><feMerge><feMergeNode in="SourceGraphic"/><feMergeNode in="gi"/></feMerge></filter>
</defs>
<g filter="url(#grain)">${parts.join("")}</g></svg>`;
}

// ---------- la distribution ----------
const S = SKIN, H = HAIR;
const NAVY = "#24345C", MUSTARD = "#D9A441", TEAL = "#2F8C8A", OLIVE = "#6F7A3A", ORANGE = "#E07A2F", ROSE = "#E58CA8", GREEN = "#3E8E6A", TURQ = "#38A9B4", YELLOW = "#F0C93E", RED = "#C8362B", BLUE = "#2A5BB8", BLACK = "#2A2230";

export const CAST = {
  // Les Moustaches (fond rouge) : tout le monde a une moustache
  rouge: [
    { name: "Gérard", skin: S[1], head: "oval", hair: "brosse", hairColor: "noir", brows: "epais", eyes: "ronds", nose: "triangle", mous: { style: "guidon", color: "noir" }, mouth: "sourire", body: { color: CREAM, style: "marin", accent: NAVY } },
    { name: "Josette", skin: S[0], head: "poire", hair: "chignon", hairColor: "roux", brows: "haut", eyes: "ronds", look: -1.5, nose: "retrousse", mous: { style: "pointes", color: "roux" }, mouth: "rouge", body: { color: TEAL, style: "pois", accent: CREAM }, extras: ["oreilles", "joues"] },
    { name: "Mamadou", skin: S[3], head: "rond", hair: "chauve", hairColor: "gris", brows: "droit", browColor: "gris", eyes: "joie", nose: "boule", mous: { style: "gauloise", color: "gris" }, mouth: "dents", body: { color: MUSTARD, style: "costume", accent: NAVY } },
    { name: "Kevin", skin: S[1], head: "long", hair: "banane", hairColor: "brun", brows: "fronce", eyes: "miclos", nose: "crochet", mous: { style: "fine", color: "brun" }, mouth: "narquois", body: { color: BLACK, style: "tshirt" }, extras: ["chaine"] },
    { name: "Raymond", skin: S[0], head: "carre", hair: "couronne", hairColor: "blanc", brows: "epais", browColor: "gris", eyes: "points", nose: "boule", noseColor: "#E07F72", mous: { style: "balai", color: "blanc" }, mouth: "o", body: { color: OLIVE, style: "cardigan", accent: CREAM }, hat: { style: "beret", color: BLACK } },
    { name: "Sophie", skin: S[4], head: "oval", hair: "afro", hairColor: "noir", brows: "haut", eyes: "grands", nose: "petit", mous: { style: "brosse", color: "noir" }, mouth: "langue", body: { color: MUSTARD, style: "roule", accent: "#C48E33" }, extras: ["oreilles"] },
    { name: "Lucas", skin: S[0], head: "long", hair: "raie", hairColor: "blond", brows: "droit", eyes: "ronds", look: 3, nose: "triangle", mous: { style: "pointes", color: "blond" }, mouth: "sourire", body: { color: TEAL, style: "col", accent: CREAM }, extras: ["noeud", "rousseur"], accent2: MUSTARD },
    { name: "Bruno", skin: S[2], head: "carre", hair: "mulet", hairColor: "brun", brows: "fronce", eyes: "louche", nose: "crochet", mous: { style: "cheval", color: "brun" }, mouth: "grimace", body: { color: NAVY, style: "tshirt" }, hat: { style: "bandeau", color: CREAM } },
    { name: "Chef Paolo", skin: S[2], head: "rond", hair: "brosse", hairColor: "noir", brows: "haut", eyes: "joie", nose: "boule", mous: { style: "guidon", color: "noir" }, mouth: "dents", body: { color: WHITE, style: "col", accent: CREAM }, hat: { style: "toque" }, extras: ["joues"] },
  ],
  // Les Binocles (fond bleu) : tout le monde a des lunettes
  bleu: [
    { name: "Josiane", skin: S[3], head: "oval", hair: "bob", hairColor: "blond", brows: "haut", eyes: "ronds", nose: "petit", mouth: "rouge", glasses: { style: "papillon", color: RED }, body: { color: RED, style: "pois", accent: CREAM }, extras: ["oreilles"] },
    { name: "Professeur Martin", skin: S[0], head: "long", hair: "couronne", hairColor: "gris", brows: "epais", eyes: "points", nose: "crochet", mouth: "pince", glasses: { style: "demilune", color: MUSTARD }, body: { color: MUSTARD, style: "costume", accent: RED }, extras: ["noeud"], accent2: RED },
    { name: "Théo", skin: S[1], head: "rond", hair: "raie", hairColor: "brun", brows: "droit", eyes: "ronds", look: -2, nose: "petit", mouth: "o", glasses: { style: "carrees", color: BLACK }, body: { color: ORANGE, style: "tshirt" }, hat: { style: "casque", color: BLACK, color2: RED } },
    { name: "Aïcha", skin: S[3], head: "poire", hair: "queue", hairColor: "noir", brows: "droit", eyes: "ronds", nose: "petit", mouth: "sourire", glasses: { style: "rondes", color: MUSTARD }, body: { color: CREAM, style: "roule", accent: "#E3D6BC" }, extras: ["oreilles"] },
    { name: "Jean-Pierre", skin: S[0], head: "oval", hair: "chauve", hairColor: "roux", brows: "haut", browColor: "roux", eyes: "grands", nose: "boule", noseColor: "#E8A08A", mouth: "dents", glasses: { style: "loupe", color: BLACK }, body: { color: GREEN, style: "cardigan", accent: CREAM }, extras: ["rousseur"] },
    { name: "Johnny", skin: S[2], head: "carre", hair: "banane", hairColor: "noir", brows: "fronce", eyes: "", nose: "triangle", mouth: "narquois", glasses: { style: "aviateur", color: "#C9A23E" }, body: { color: RED, style: "col", accent: CREAM }, extras: ["chaine"] },
    { name: "Baron Hubert", skin: S[0], head: "long", hair: "raie", hairColor: "blanc", brows: "haut", browColor: "gris", eyes: "ronds", nose: "crochet", mouth: "pince", glasses: { style: "monocle", color: MUSTARD }, body: { color: CREAM, style: "costume", accent: NAVY }, extras: ["noeud"], accent2: NAVY },
    { name: "Clara", skin: S[1], head: "oval", hair: "boucles", hairColor: "roux", brows: "haut", eyes: "ronds", nose: "retrousse", mouth: "langue", glasses: { style: "etoiles", color: ROSE }, body: { color: MUSTARD, style: "pois", accent: ROSE }, extras: ["rousseur"] },
    { name: "Ousmane", skin: S[4], head: "rond", hair: "afro", hairColor: "gris", brows: "droit", browColor: "gris", eyes: "ronds", nose: "boule", mouth: "sourire", glasses: { style: "epaisses", color: BLACK }, body: { color: BLACK, style: "roule", accent: "#3A3040" } },
  ],
  // Les Touristes (fond beige)
  touriste: [
    { name: "Kevin en vacances", skin: S[0], head: "rond", hair: "brosse", hairColor: "blond", brows: "haut", eyes: "joie", nose: "boule", noseColor: "#E8665A", mouth: "dents", body: { color: GREEN, style: "hawaii", accent: YELLOW }, hat: { style: "bob", color: CREAM, color2: RED }, extras: ["coupdesoleil", "appareil"] },
    { name: "Monique", skin: S[1], head: "poire", hair: "boucles", hairColor: "blanc", brows: "haut", browColor: "gris", eyes: "ronds", nose: "petit", mouth: "o", body: { color: ROSE, style: "tshirt" }, hat: { style: "visiere", color: TURQ, color2: TURQ }, extras: ["creme", "joues"] },
    { name: "Dieter", skin: S[0], head: "carre", hair: "brosse", hairColor: "blond", brows: "droit", eyes: "", nose: "triangle", noseColor: "#E8665A", mouth: "sourire", glasses: { style: "aviateur", color: BLACK }, body: { color: TURQ, style: "hawaii", accent: ORANGE }, hat: { style: "paille", color: "#E6C77A", color2: RED }, extras: ["coupdesoleil"] },
    { name: "Brenda", skin: S[2], head: "oval", hair: "longs", hairColor: "blond", brows: "haut", eyes: "ronds", look: -2, nose: "petit", mouth: "rouge", body: { color: ORANGE, style: "tshirt" }, hat: { style: "lunettestete", color: BLACK }, extras: ["appareil"] },
    { name: "Gaston", skin: S[0], head: "long", hair: "couronne", hairColor: "gris", brows: "triste", browColor: "gris", eyes: "miclos", nose: "crochet", mouth: "grimace", body: { color: YELLOW, style: "tshirt" }, hat: { style: "casquette", color: GREEN, color2: GREEN }, extras: ["goutte", "coupdesoleil"] },
    { name: "Yuki", skin: S[1], head: "rond", hair: "bob", hairColor: "noir", brows: "haut", eyes: "clin", nose: "petit", mouth: "langue", body: { color: TURQ, style: "pois", accent: CREAM }, hat: { style: "fleur", color: ROSE, color2: YELLOW }, extras: ["joues", "appareil"] },
    { name: "Roger", skin: S[3], head: "rond", hair: "chauve", hairColor: "noir", brows: "epais", eyes: "louche", nose: "boule", mouth: "dents", body: { color: RED, style: "roule", accent: CREAM }, hat: { style: "bonnet", color: BLUE, color2: CREAM }, extras: ["joues"] },
  ],
  // Mémé Tromblon (fond violet)
  meme: [
    { name: "Mémé Tromblon", skin: S[0], head: "poire", hair: "chignon", hairColor: "blanc", brows: "fronce", browColor: "gris", eyes: "vise", look: 0, nose: "crochet", mouth: "rougepince", glasses: { style: "rondes", color: BLACK }, body: { color: TEAL, style: "cardigan", accent: CREAM }, extras: ["perles", "grain", "tromblon", "gueule", "mains"] },
  ],
};

// Mémé endormie, pour le coin de la télé (tools/scenes.py)
const calme = ["perles", "grain", "bigoudis"];
export const DODO = { ...CAST.meme[0], brows: "haut", eyes: "dort", mouth: "o", extras: calme };
// Elle se réveille : un œil, puis les deux
export const OEIL = { ...CAST.meme[0], brows: "droit", eyes: "unoeil", extras: calme };
export const GRONDE = { ...CAST.meme[0], eyes: "mechant", extras: calme };
