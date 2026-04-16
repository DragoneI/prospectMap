/* ════════════════════════════════════════════════════════════
   ProspectMap — map.js
   Fully optimized with local cache and progressive display
   All function names preserved for compatibility
════════════════════════════════════════════════════════════ */
"use strict";

// ── CONSTANTS ──────────────────────────────────────────────
const MAX_RESULTS = 35;
const RAYON_FRANCE = 10000;
const RAYON_MAROC = 20000;
const RAYON_DEFAUT = 15000;
const MAX_RETRIES = 3;
const RETRY_DELAY = 1000;
const PATIENCE_MSG_DELAY = 8000;
const MAX_AUTO_RETRY = 2;
const CACHE_DURATION = 3600000; // 1 hour

// Overpass mirrors
const OVERPASS_URLS = [
  "https://overpass-api.de/api/interpreter",
  "https://overpass.kumi.systems/api/interpreter",
  "https://overpass.openstreetmap.fr/api/interpreter"
];
let currentOverpassIndex = 0;

// ── Global state ──────────────────────────────────────────────
let map, markersLayer, radiusCircle;
let allProspects    = [];
let filtreActif     = "tous";
let activiteCible   = null;
let monServiceActif = null;
let overlayElement = null;
let patienceTimeout = null;
let autoRetryCount = 0;
let lastSearchParams = null;
let isEnriching = false;
let citiesData = null;

// ════════════════════════════════════════
// BASE DATA (English)
// ════════════════════════════════════════

const PAYS_VILLES = {
  "Morocco":["Agadir","Casablanca","Marrakech","Rabat","Fez","Tangier","Meknes","Oujda","Kenitra","Tetouan","Safi","El Jadida","Nador","Beni Mellal","Laayoune"],
  "France":["Paris","Paris Suburbs","Marseille","Lyon","Toulouse","Nice","Nantes","Strasbourg","Montpellier","Bordeaux","Lille","Rennes","Reims","Toulon","Grenoble","Dijon","Angers","Nimes","Villeurbanne","Le Mans","Clermont-Ferrand"],
  "Belgium":["Brussels","Antwerp","Ghent","Liege","Bruges","Namur","Leuven","Mons","Charleroi","Ostend"],
  "Switzerland":["Geneva","Zurich","Basel","Lausanne","Bern","Lucerne","Winterthur","St. Gallen"],
  "Canada":["Montreal","Toronto","Vancouver","Ottawa","Calgary","Quebec City","Edmonton","Winnipeg","Halifax"],
  "Algeria":["Algiers","Oran","Constantine","Annaba","Blida","Batna","Tlemcen","Setif","Sidi Bel Abbes","Biskra"],
  "Tunisia":["Tunis","Sfax","Sousse","Gabes","Kairouan","Bizerte","Nabeul","Monastir","Gafsa"],
  "Senegal":["Dakar","Touba","Thies","Kaolack","Saint-Louis","Ziguinchor","Diourbel"],
  "Ivory Coast":["Abidjan","Bouake","Daloa","Yamoussoukro","Korhogo","San-Pedro"],
  "Spain":["Madrid","Barcelona","Valencia","Seville","Zaragoza","Malaga","Bilbao","Alicante","Cordoba"],
  "Italy":["Rome","Milan","Naples","Turin","Palermo","Genoa","Bologna","Florence","Catania"],
  "Germany":["Berlin","Hamburg","Munich","Cologne","Frankfurt","Stuttgart","Dusseldorf","Leipzig","Dresden"],
  "Portugal":["Lisbon","Porto","Braga","Coimbra","Faro","Setubal","Funchal"],
  "United Kingdom":["London","Manchester","Birmingham","Glasgow","Leeds","Liverpool","Sheffield","Bristol"],
  "UAE":["Dubai","Abu Dhabi","Sharjah","Ajman","Ras Al Khaimah"],
  "Saudi Arabia":["Riyadh","Jeddah","Mecca","Medina","Dammam","Khobar"],
  "USA":["New York","Los Angeles","Chicago","Houston","Miami","Dallas","Phoenix","San Diego","San Jose","Austin"],
  "Mexico":["Mexico City","Guadalajara","Monterrey","Puebla","Tijuana","Leon"],
  "Brazil":["Sao Paulo","Rio de Janeiro","Brasilia","Salvador","Fortaleza","Belo Horizonte"],
  "Netherlands":["Amsterdam","Rotterdam","The Hague","Utrecht","Eindhoven","Tilburg"],
};

const ACTIVITES = [
  {label:"Restaurant",   icon:"fa-utensils", tags:["amenity=restaurant"]},
  {label:"Café / Bar",   icon:"fa-mug-hot",  tags:["amenity=cafe", "amenity=bar"]},
  {label:"Hairdresser",  icon:"fa-cut",  tags:["shop=hairdresser"]},
  {label:"Pharmacy",     icon:"fa-tablets",  tags:["amenity=pharmacy"]},
  {label:"Hotel",        icon:"fa-hotel",  tags:["tourism=hotel", "tourism=motel", "tourism=guest_house"]},
  {label:"Bakery",       icon:"fa-bread-slice",  tags:["shop=bakery"]},
  {label:"Doctor",       icon:"fa-stethoscope",  tags:["amenity=doctors", "amenity=clinic"]},
  {label:"Dentist",      icon:"fa-tooth",  tags:["amenity=dentist"]},
  {label:"Car repair",   icon:"fa-car",  tags:["shop=car_repair"]},
  {label:"Bank",         icon:"fa-building-columns",  tags:["amenity=bank"]},
  {label:"Gym / Sport",  icon:"fa-dumbbell",  tags:["leisure=fitness_centre"]},
  {label:"Bookstore",    icon:"fa-book",  tags:["shop=books"]},
  {label:"Supermarket",  icon:"fa-cart-shopping",  tags:["shop=supermarket"]},
  {label:"Veterinary",   icon:"fa-paw",  tags:["amenity=veterinary"]},
  {label:"Jewelry",      icon:"fa-gem",  tags:["shop=jewelry"]},
  {label:"Optician",     icon:"fa-glasses",  tags:["shop=optician"]},
  {label:"Laundry",      icon:"fa-shirt",  tags:["shop=laundry"]},
  {label:"Print shop",   icon:"fa-print",  tags:["shop=copyshop"]},
  {label:"School",       icon:"fa-graduation-cap",  tags:["amenity=school", "amenity=kindergarten"]},
  {label:"Real estate",  icon:"fa-house-chimney",  tags:["shop=estate_agent"]},
  {label:"Convenience store", icon:"fa-basket-shopping",  tags:["shop=convenience"]},
  {label:"Accountant",   icon:"fa-calculator",  tags:["office=accountant"]},
  {label:"Lawyer",       icon:"fa-gavel",  tags:["office=lawyer"]},
  {label:"Hospital",     icon:"fa-hospital",  tags:["amenity=hospital"]},
  {label:"Cinema",       icon:"fa-film",  tags:["amenity=cinema"]},
  {label:"Florist",      icon:"fa-seedling",  tags:["shop=florist"]},
  {label:"Butcher",      icon:"fa-drumstick-bite",  tags:["shop=butcher"]},
  {label:"Seafood shop", icon:"fa-fish",  tags:["shop=seafood"]},
];

const SUGGESTIONS = {
  web:         ["Restaurant","Hairdresser","Hotel","Real estate","Car repair","Dentist","Doctor","Bakery","Jewelry","Gym / Sport","School","Optician"],
  seo:         ["Restaurant","Hotel","Doctor","Dentist","Real estate","Gym / Sport","Pharmacy","Jewelry","School"],
  social:      ["Restaurant","Café / Bar","Hairdresser","Bakery","Jewelry","Florist","Gym / Sport","Hotel"],
  ads:         ["Restaurant","Hotel","Real estate","Gym / Sport","Doctor","Dentist","School"],
  design:      ["Restaurant","Bakery","Café / Bar","Florist","Jewelry","Hairdresser","School"],
  video:       ["Restaurant","Hotel","Real estate","School","Gym / Sport","Bakery"],
  compta:      ["Restaurant","Car repair","Bakery","Hairdresser","Real estate","Jewelry","Supermarket","Accountant"],
  juridique:   ["Real estate","Bank","Accountant","Hotel","Lawyer"],
  rh:          ["Hotel","School","Hospital","Gym / Sport","Supermarket"],
  formation:   ["School","Accountant","Lawyer","Gym / Sport"],
  marketing:   ["Restaurant","Hotel","Real estate","Gym / Sport","School"],
  informatique:["Accountant","Lawyer","Real estate","School","Pharmacy","Doctor"],
  securite:    ["Bank","Jewelry","Supermarket","Hotel","School"],
  energie:     ["Restaurant","Hotel","Supermarket","School","Hospital","Car repair"],
  climatisation:["Restaurant","Hotel","Supermarket","Pharmacy","School","Hospital"],
  nettoyage:   ["Hotel","School","Hospital","Restaurant","Print shop"],
  fournitures: ["School","Accountant","Lawyer","Real estate","Doctor","Dentist","Print shop"],
  alimentaire: ["Restaurant","Café / Bar","Hotel","Supermarket","Bakery"],
  equipement:  ["Restaurant","Bakery","Car repair","Gym / Sport","School"],
};

const WA_TEMPLATES = {
  web:         (nom) => `Hello ${nom}! I'm a web developer and noticed you don't have a website yet. I'd love to help boost your online presence. Would you be available to discuss this?`,
  seo:         (nom) => `Hello ${nom}! I'm an SEO specialist and I believe I can improve your visibility on Google. Would you be interested in a free audit of your online presence?`,
  social:      (nom) => `Hello ${nom}! I manage social media for local businesses and would like to help you grow your online community. Can I present my services?`,
  ads:         (nom) => `Hello ${nom}! I manage advertising campaigns (Google & Facebook Ads) for businesses like yours. Interested in getting more customers through online ads?`,
  design:      (nom) => `Hello ${nom}! I'm a graphic designer creating visual identities for local businesses. Would you be interested in a quote for your logo or marketing materials?`,
  default:     (nom) => `Hello ${nom}! I'm reaching out regarding your business needs. I believe I can bring real value to you. Would you be available to discuss this?`,
};

// ════════════════════════════════════════
// LOCAL CACHE FUNCTIONS
// ════════════════════════════════════════

function sauvegarderCache(ville, activite, subdivision, results) {
  try {
    const cacheKey = `prospect_cache_${ville}_${subdivision || ''}_${activite.label}`;
    const cacheData = {
      timestamp: Date.now(),
      expiresIn: CACHE_DURATION,
      ville: ville,
      subdivision: subdivision,
      activite: activite.label,
      results: results
    };
    localStorage.setItem(cacheKey, JSON.stringify(cacheData));
    console.log(`💾 Cache saved for ${ville}${subdivision ? ' - ' + subdivision : ''}`);
  } catch (e) {
    console.warn("Cache save error:", e);
  }
}

function chargerCache(ville, activite, subdivision) {
  try {
    const cacheKey = `prospect_cache_${ville}_${subdivision || ''}_${activite.label}`;
    const cached = localStorage.getItem(cacheKey);
    if (cached) {
      const data = JSON.parse(cached);
      if (Date.now() - data.timestamp < data.expiresIn) {
        console.log(`✅ Cache found for ${ville}${subdivision ? ' - ' + subdivision : ''} (${Math.round((Date.now() - data.timestamp)/1000)}s)`);
        return data.results;
      } else {
        localStorage.removeItem(cacheKey);
      }
    }
  } catch (e) {
    console.warn("Cache read error:", e);
  }
  return null;
}

// ════════════════════════════════════════
// FETCH WITH RETRY AND MIRRORS
// ════════════════════════════════════════

async function fetchWithRetry(url, options, retries = MAX_RETRIES, delay = RETRY_DELAY) {
  for (let i = 0; i < retries; i++) {
    try {
      const currentUrl = OVERPASS_URLS[currentOverpassIndex];
      const response = await fetch(currentUrl, options);
      if (response.ok) {
        const text = await response.text();
        if (text.trim().startsWith("{")) {
          return JSON.parse(text);
        } else {
          throw new Error("Non-JSON response");
        }
      }
      throw new Error(`HTTP ${response.status}`);
    } catch (err) {
      console.warn(`Attempt ${i + 1}/${retries} failed (mirror ${currentOverpassIndex + 1}):`, err.message);
      if (i === retries - 1) {
        currentOverpassIndex = (currentOverpassIndex + 1) % OVERPASS_URLS.length;
        throw err;
      }
      await new Promise(resolve => setTimeout(resolve, delay * (i + 1)));
    }
  }
}

// ════════════════════════════════════════
// LOAD CITIES DATA
// ════════════════════════════════════════

async function chargerCitiesData() {
  try {
    const response = await fetch('cities.json');
    if (response.ok) {
      citiesData = await response.json();
      console.log('✅ Subdivision data loaded', citiesData);
    } else {
      console.warn('⚠️ cities.json file not found');
      citiesData = {};
    }
  } catch (err) {
    console.warn('⚠️ Error loading cities.json:', err);
    citiesData = {};
  }
}

function getSubdivisions(pays, ville) {
  if (!citiesData || !citiesData[pays] || !citiesData[pays][ville]) {
    return [];
  }
  return citiesData[pays][ville].subdivisions || [];
}

// ════════════════════════════════════════
// POLYGON SEARCH (ADMIN BOUNDARIES)
// ════════════════════════════════════════

async function rechercherParPolygone(subdivision, pays, ville, activite) {
  if (!citiesData || !citiesData[pays] || !citiesData[pays][ville]) {
    return null;
  }
  
  const villeData = citiesData[pays][ville];
  const adminLevel = villeData.admin_level || "9";
  
  const boundaryQuery = `
    [out:json][timeout:10];
    (
      relation["admin_level"="${adminLevel}"]["name"="${subdivision}"]["boundary"="administrative"];
      relation["admin_level"="${adminLevel}"]["name"~"${subdivision}",i]["boundary"="administrative"];
    );
    out center;
  `;
  
  try {
    const boundaryData = await fetchWithRetry("https://overpass-api.de/api/interpreter", { 
      method: "POST", 
      body: boundaryQuery 
    });
    
    if (boundaryData.elements && boundaryData.elements.length > 0) {
      const relationId = boundaryData.elements[0].id;
      console.log(`✅ Boundary found for ${subdivision} (ID: ${relationId})`);
      
      let filtre;
      const tagsToSearch = activite.tags || [];
      if (tagsToSearch.length > 0 && tagsToSearch[0].includes("=")) {
        const [cle, val] = tagsToSearch[0].split("=");
        filtre = `["${cle}"="${val}"]`;
      } else {
        filtre = `["name"~"${activite.label.replace(/"/g,"")}",i]`;
      }
      
      const query = `
        [out:json][timeout:30];
        (
          node${filtre}(area[${relationId}]);
          way${filtre}(area[${relationId}]);
          relation${filtre}(area[${relationId}]);
        );
        out center ${MAX_RESULTS};
      `;
      
      const data = await fetchWithRetry("https://overpass-api.de/api/interpreter", { 
        method: "POST", 
        body: query 
      });
      
      return data.elements || [];
    } else {
      console.warn(`⚠️ Boundary not found for ${subdivision}`);
      return null;
    }
  } catch (err) {
    console.error("Polygon search error:", err);
    return null;
  }
}

// ════════════════════════════════════════
// UTILITY FUNCTIONS
// ════════════════════════════════════════

function getRayonParPays(lat, ville = null) {
  if (ville === "Paris" || ville === "Lyon" || ville === "Marseille" || ville === "Paris Suburbs") {
    return 3000;
  }
  if (lat > 42 && lat < 51) return RAYON_FRANCE;
  if (lat > 27 && lat < 36) return RAYON_MAROC;
  return RAYON_DEFAUT;
}

function showBottomSpinner(text = "Searching...") {
  const spinner = document.getElementById("bottomSpinner");
  const textEl = spinner?.querySelector(".spinner-text");
  if (textEl) {
    textEl.innerHTML = `<i class="fas fa-spinner fa-pulse"></i> ${text}`;
  }
  spinner?.classList.remove("hidden");
}

function hideBottomSpinner() {
  const spinner = document.getElementById("bottomSpinner");
  spinner?.classList.add("hidden");
  if (patienceTimeout) {
    clearTimeout(patienceTimeout);
    patienceTimeout = null;
  }
}

function showPatienceMessage() {
  const spinner = document.getElementById("bottomSpinner");
  const textEl = spinner?.querySelector(".spinner-text");
  if (textEl && spinner && !spinner.classList.contains("hidden")) {
    textEl.innerHTML = '<i class="fas fa-hourglass-half"></i> Long search... Optimizing';
  }
}

function startPatienceTimer() {
  if (patienceTimeout) clearTimeout(patienceTimeout);
  patienceTimeout = setTimeout(showPatienceMessage, PATIENCE_MSG_DELAY);
}

function ameliorerNom(prospect) {
  if (prospect.nom !== "Nom inconnu") return prospect.nom;
  if (activiteCible && activiteCible.label) {
    const ville = getCurrentVille();
    if (ville) return `${activiteCible.label} in ${ville}`;
    return `${activiteCible.label} nearby`;
  }
  return "Local business";
}

function getIconHtml(iconClass) {
  return `<i class="fas ${iconClass}"></i>`;
}

function formaterElement(el) {
  const t = el.tags||{};
  const clat = el.lat ?? el.center?.lat;
  const clon = el.lon ?? el.center?.lon;
  if (!clat||!clon) return null;

  let telephone = null;
  if (t.phone) telephone = t.phone;
  else if (t["contact:phone"]) telephone = t["contact:phone"];
  else if (t["contact:mobile"]) telephone = t["contact:mobile"];
  
  if (telephone) {
    telephone = telephone.replace(/[^\d+]/g, '').trim();
  }

  return {
    id:        el.id,
    nom:       t.name || t["name:fr"] || t["name:ar"] || "Nom inconnu",
    adresse:   formaterAdresse(t),
    tel:       telephone || null,
    site:      t.website || t["contact:website"] || null,
    facebook:  t["contact:facebook"] || t.facebook || null,
    instagram: t["contact:instagram"] || t.instagram || null,
    email:     t.email || t["contact:email"] || null,
    note:      parseFloat(t.stars) || parseFloat(t.rating) || null,
    avis:      parseInt(t["review_count"]) || parseInt(t["ratings:count"]) || null,
    ouverture: t.opening_hours || null,
    enrichi:   false,
    telephone_ia: null,
    site_ia: null,
    confiance: null,
    lat: clat, lon: clon,
  };
}

function formaterAdresse(t) {
  const p = [t["addr:housenumber"], t["addr:street"], t["addr:city"]||t["addr:town"]].filter(Boolean);
  return p.length ? p.join(", ") : null;
}

async function rechercherOverpassRayon(coords, activite, rayon) {
  const {lat, lon} = coords;

  let filtre;
  const tagsToSearch = activite.tags || [];
  
  if (tagsToSearch.length > 0 && tagsToSearch[0].includes("=")) {
    const [cle, val] = tagsToSearch[0].split("=");
    filtre = `["${cle}"="${val}"]`;
  } else {
    filtre = `["name"~"${activite.label.replace(/"/g,"")}",i]`;
  }

  const q = `
    [out:json][timeout:25];
    (
      node${filtre}(around:${rayon},${lat},${lon});
      way${filtre}(around:${rayon},${lat},${lon});
    );
    out center ${MAX_RESULTS};
  `;

  try {
    const data = await fetchWithRetry("https://overpass-api.de/api/interpreter", { 
      method: "POST", 
      body: q 
    });
    return data.elements || [];
  } catch (err) {
    console.error("Overpass radius error:", err);
    return [];
  }
}

// ════════════════════════════════════════
// INITIALIZATION
// ════════════════════════════════════════
document.addEventListener("DOMContentLoaded", async () => {
  await chargerCitiesData();
  
  remplirPays();
  remplirChips();
  initAutocomplete();
  document.getElementById("villeLibre")?.addEventListener("keydown", e => { if (e.key==="Enter") lancerRecherche(); });
  
  initMobileOverlay();
  
  if (window.innerWidth <= 767) {
    document.getElementById("configPanel").classList.remove("open");
  }
  
  window.addEventListener('resize', () => {
    if (window.innerWidth > 767) {
      document.getElementById("configPanel").classList.remove("open");
      if (overlayElement) {
        overlayElement.style.opacity = '0';
        overlayElement.style.visibility = 'hidden';
      }
    }
  });
});

function initMobileOverlay() {
  if (!overlayElement) {
    overlayElement = document.createElement('div');
    overlayElement.className = 'panel-overlay';
    overlayElement.style.cssText = `
      position: fixed;
      top: 0;
      left: 0;
      right: 0;
      bottom: 0;
      background: rgba(0,0,0,0.5);
      z-index: 399;
      opacity: 0;
      visibility: hidden;
      transition: opacity .3s, visibility .3s;
      cursor: pointer;
    `;
    overlayElement.addEventListener('click', () => {
      if (document.getElementById("configPanel").classList.contains("open")) {
        togglePanel();
      }
    });
    document.body.appendChild(overlayElement);
  }
}

function remplirPays() {
  const sel = document.getElementById("paysSelect");
  Object.keys(PAYS_VILLES).sort().forEach(p => {
    const o = document.createElement("option"); o.value = p; o.textContent = p; sel.appendChild(o);
  });
}

function chargerVilles() {
  const pays = document.getElementById("paysSelect").value;
  const wrap = document.getElementById("villeWrap");
  const sel  = document.getElementById("villeSelect");
  sel.innerHTML = '<option value="">— Select —</option>';
  if (!pays) { 
    wrap.style.opacity=".4"; 
    wrap.style.pointerEvents="none";
    const subWrap = document.getElementById("subdivisionWrap");
    if (subWrap) subWrap.style.display = "none";
    return; 
  }
  wrap.style.opacity="1"; 
  wrap.style.pointerEvents="auto";
  
  const villes = PAYS_VILLES[pays] || [];
  villes.forEach(v => {
    const o = document.createElement("option"); o.value = v; o.textContent = v; sel.appendChild(o);
  });
  
  const subWrap = document.getElementById("subdivisionWrap");
  if (subWrap) subWrap.style.display = "none";
}

function onVilleChange() {
  const pays = document.getElementById("paysSelect").value;
  const ville = document.getElementById("villeSelect").value;
  const subWrap = document.getElementById("subdivisionWrap");
  const subSelect = document.getElementById("subdivisionSelect");
  
  if (pays && ville && subWrap && subSelect) {
    const subdivisions = getSubdivisions(pays, ville);
    
    if (subdivisions && subdivisions.length > 0) {
      subSelect.innerHTML = '<option value="">— Entire city —</option>';
      subdivisions.forEach(sub => {
        const o = document.createElement("option");
        o.value = sub;
        o.textContent = sub;
        subSelect.appendChild(o);
      });
      subWrap.style.display = "block";
    } else {
      subWrap.style.display = "none";
    }
  } else if (subWrap) {
    subWrap.style.display = "none";
  }
}

function switchGeoMode(mode, btn) {
  document.getElementById("modeDropdown").classList.toggle("hidden", mode!=="dropdown");
  document.getElementById("modeFree").classList.toggle("hidden", mode!=="free");
  document.querySelectorAll(".geo-tab").forEach(b => b.classList.toggle("active", b.dataset.mode===mode));
}

function remplirChips() {
  const wrap = document.getElementById("chipsContainer");
  ACTIVITES.forEach(a => {
    const btn = document.createElement("button");
    btn.className = "chip-btn";
    btn.innerHTML = `${getIconHtml(a.icon)} ${a.label}`;
    btn.addEventListener("click", () => {
      document.querySelectorAll(".chip-btn,.sug-chip").forEach(b => b.classList.remove("selected"));
      btn.classList.add("selected");
      activiteCible = a;
      document.getElementById("activiteSearch").value = "";
      document.getElementById("activiteListeItems").style.display = "none";
    });
    wrap.appendChild(btn);
  });
}

function initAutocomplete() {
  const input = document.getElementById("activiteSearch");
  const list  = document.getElementById("activiteListeItems");
  input.addEventListener("input", () => {
    const q = input.value.trim().toLowerCase();
    list.innerHTML = ""; list.style.display = "none";
    if (!q) return;
    const hits = ACTIVITES.filter(a => a.label.toLowerCase().includes(q));
    if (!hits.length) return;
    list.style.display = "block";
    hits.forEach(a => {
      const li = document.createElement("li");
      li.innerHTML = `${getIconHtml(a.icon)} ${a.label}`;
      li.addEventListener("click", () => {
        activiteCible = a;
        input.value = `${a.label}`;
        list.style.display = "none";
        document.querySelectorAll(".chip-btn,.sug-chip").forEach(b=>b.classList.remove("selected"));
      });
      list.appendChild(li);
    });
  });
  document.addEventListener("click", e => { if (!input.contains(e.target)) list.style.display="none"; });
}

function onServiceChange() {
  const val = document.getElementById("monService").value;
  monServiceActif = val;
  const pitchWrap = document.getElementById("pitchWrap");
  const pitchMsg  = document.getElementById("pitchMsg");
  if (val) {
    pitchWrap.style.display = "flex";
    const tpl = WA_TEMPLATES[val] || WA_TEMPLATES.default;
    pitchMsg.placeholder = tpl("[Client name]");
  } else {
    pitchWrap.style.display = "none";
  }
  const sugDiv = document.getElementById("suggestedTargets");
  sugDiv.innerHTML = "";
  const suggestions = SUGGESTIONS[val] || [];
  suggestions.slice(0,8).forEach(label => {
    const act = ACTIVITES.find(a => a.label === label);
    if (!act) return;
    const chip = document.createElement("button");
    chip.className = "sug-chip";
    chip.innerHTML = `${getIconHtml(act.icon)} ${label}`;
    chip.addEventListener("click", () => {
      document.querySelectorAll(".sug-chip,.chip-btn").forEach(b=>b.classList.remove("selected"));
      chip.classList.add("selected");
      activiteCible = act;
      document.getElementById("activiteSearch").value = "";
    });
    sugDiv.appendChild(chip);
  });
}

function togglePanel() {
  const panel = document.getElementById("configPanel");
  const isOpen = panel.classList.contains("open");
  
  if (isOpen) {
    panel.classList.remove("open");
    if (overlayElement) {
      overlayElement.style.opacity = '0';
      overlayElement.style.visibility = 'hidden';
    }
  } else {
    panel.classList.add("open");
    if (overlayElement) {
      overlayElement.style.opacity = '1';
      overlayElement.style.visibility = 'visible';
    }
  }
}

// ════════════════════════════════════════
// DISPLAY "NO PROSPECTS"
// ════════════════════════════════════════

function afficherAucunProspect(isError = false) {
  const emptyDiv = document.getElementById("emptyResults");
  const cardGrid = document.getElementById("cardGrid");
  const resultsArea = document.getElementById("resultsArea");
  const statsBar = document.getElementById("statsBar");
  const resultFilters = document.getElementById("resultFilters");
  
  if (cardGrid) cardGrid.innerHTML = "";
  if (resultsArea) resultsArea.classList.remove("hidden");
  if (statsBar) statsBar.classList.add("hidden");
  if (resultFilters) resultFilters.classList.add("hidden");
  
  if (emptyDiv) {
    if (isError) {
      emptyDiv.innerHTML = `
        <p><i class="fas fa-wifi"></i> Connection error. Please try again.</p>
        <button onclick="lancerRecherche()" class="empty-reset">
          <i class="fas fa-sync-alt"></i> Retry
        </button>
      `;
    } else {
      emptyDiv.innerHTML = `
        <p><i class="fas fa-search"></i> No prospects found in this area.</p>
        <button onclick="lancerRecherche()" class="empty-reset">
          <i class="fas fa-sync-alt"></i> Retry
        </button>
      `;
    }
    emptyDiv.classList.remove("hidden");
  }
}

// ════════════════════════════════════════
// PROGRESSIVE DISPLAY
// ════════════════════════════════════════

function afficherCarteProgressive(prospect, score, index) {
  const grid = document.getElementById("cardGrid");
  if (grid) {
    const card = creerCarte(prospect, score, index);
    grid.appendChild(card);
  }
  creerMarqueur(prospect, score);
}

function mettreAJourCarteApresIA(prospect) {
  const cards = document.querySelectorAll(".p-card");
  const nomAffiche = ameliorerNom(prospect);
  for (let card of cards) {
    const nameEl = card.querySelector(".p-name");
    if (nameEl && nameEl.textContent.includes(nomAffiche)) {
      const newScore = calculerScore(prospect);
      const newCard = creerCarte(prospect, newScore, 0);
      card.parentNode.replaceChild(newCard, card);
      break;
    }
  }
}

// ════════════════════════════════════════
// MAIN SEARCH FUNCTION
// ════════════════════════════════════════

async function executerRecherche() {
  const { pays, ville, subdivision, activite, rechercheNom } = lastSearchParams;
  
  const cachedResults = chargerCache(ville, activite, subdivision);
  if (cachedResults) {
    console.log("📦 Using local cache");
    return { 
      success: true, 
      lieux: cachedResults,
      fromCache: true,
      centreLat: null,
      centreLon: null,
      rayonUtilise: null
    };
  }
  
  let elements = [];
  let centreLat = null;
  let centreLon = null;
  let rayonUtilise = null;
  
  if (subdivision && pays && ville) {
    showBottomSpinner(`Searching boundaries of ${subdivision}...`);
    elements = await rechercherParPolygone(subdivision, pays, ville, activite);
    
    if (elements && elements.length > 0) {
      const geoResult = await geocoderVille(`${subdivision}, ${ville}`);
      if (geoResult) {
        centreLat = geoResult.lat;
        centreLon = geoResult.lon;
        rayonUtilise = citiesData[pays]?.[ville]?.rayon || 3000;
      }
      console.log(`✅ ${elements.length} results found by polygon for ${subdivision}`);
    } else {
      console.log(`⚠️ Polygon not found for ${subdivision}, fallback to radius`);
      const coords = await geocoderVille(rechercheNom);
      if (coords) {
        centreLat = coords.lat;
        centreLon = coords.lon;
        rayonUtilise = citiesData[pays]?.[ville]?.rayon || getRayonParPays(centreLat, ville);
        showBottomSpinner(`Radius search of ${rayonUtilise/1000} km...`);
        elements = await rechercherOverpassRayon(coords, activite, rayonUtilise);
      }
    }
  } else {
    const coords = await geocoderVille(ville);
    if (!coords) {
      return { success: false, error: "city_not_found", lieux: [] };
    }
    centreLat = coords.lat;
    centreLon = coords.lon;
    rayonUtilise = getRayonParPays(centreLat, ville);
    showBottomSpinner(`Radius search of ${rayonUtilise/1000} km...`);
    elements = await rechercherOverpassRayon(coords, activite, rayonUtilise);
  }
  
  const lieux = elements.map(el => formaterElement(el)).filter(Boolean);
  
  if (lieux.length > 0) {
    sauvegarderCache(ville, activite, subdivision, lieux);
  }
  
  return { 
    success: true, 
    lieux, 
    centreLat, 
    centreLon, 
    rayonUtilise,
    fromCache: false
  };
}

async function lancerRecherche(isAutoRetry = false) {
  if (window.innerWidth <= 767) {
    if (document.getElementById("configPanel").classList.contains("open")) {
      togglePanel();
    }
  }
  
  let ville = "";
  let subdivision = "";
  let pays = "";
  
  const ddVisible = !document.getElementById("modeDropdown").classList.contains("hidden");
  if (ddVisible) {
    pays = document.getElementById("paysSelect").value;
    ville = document.getElementById("villeSelect").value;
    if (!ville) { flashEl("villeSelect"); return; }
    const subSelect = document.getElementById("subdivisionSelect");
    if (subSelect && subSelect.style.display !== "none") {
      subdivision = subSelect.value;
    }
  } else {
    ville = document.getElementById("villeLibre").value.trim();
    if (!ville) { flashEl("villeLibre"); return; }
  }

  if (!activiteCible) {
    const searchVal = document.getElementById("activiteSearch").value.trim();
    if (searchVal) {
      activiteCible = ACTIVITES.find(a => a.label.toLowerCase().includes(searchVal.toLowerCase()))
                     || { label: searchVal, icon: "fa-building", tags: [] };
    } else {
      flashEl("activiteSearch"); return;
    }
  }

  const rechercheNom = subdivision ? `${subdivision}, ${ville}` : ville;
  
  lastSearchParams = {
    pays, ville, subdivision, activite: activiteCible, rechercheNom
  };
  
  showBottomSpinner(`Searching for ${activiteCible.label} in ${rechercheNom}...`);
  startPatienceTimer();
  
  setStatus(`Searching: ${getIconHtml(activiteCible.icon)} ${activiteCible.label} in ${rechercheNom}…`);
  showLoader(true);
  
  const welcomeDiv = document.getElementById("mapWelcome");
  if (welcomeDiv) welcomeDiv.remove();
  
  try {
    const result = await executerRecherche();
    
    showLoader(false);
    hideBottomSpinner();
    
    if (!result.success || result.lieux.length === 0) {
      if (!isAutoRetry && autoRetryCount < MAX_AUTO_RETRY) {
        autoRetryCount++;
        console.log(`🔄 No results, auto retry ${autoRetryCount}/${MAX_AUTO_RETRY}...`);
        showBottomSpinner(`New attempt (${autoRetryCount}/${MAX_AUTO_RETRY})...`);
        setTimeout(() => {
          lancerRecherche(true);
        }, 1500);
        return;
      }
      
      autoRetryCount = 0;
      afficherAucunProspect(false);
      setStatus("No prospects found");
      return;
    }
    
    autoRetryCount = 0;
    
    const lieux = result.lieux;
    allProspects = lieux;
    
    if (!result.fromCache && result.centreLat && result.centreLon) {
      initialiserCarte(result.centreLat, result.centreLon, result.rayonUtilise);
    } else if (result.fromCache && lieux.length > 0 && lieux[0].lat) {
      initialiserCarte(lieux[0].lat, lieux[0].lon, 5000);
    }
    
    afficherZonesResultats(true);
    majStats(lieux);
    majSearchMeta(rechercheNom, activiteCible.label, lieux.length);
    
    // Progressive display
    const prospectsWithContact = lieux.filter(p => p.tel || p.site);
    const prospectsWithoutContact = lieux.filter(p => !p.tel && !p.site && !p.email);
    
    if (markersLayer) markersLayer.clearLayers();
    const grid = document.getElementById("cardGrid");
    if (grid) grid.innerHTML = "";
    
    prospectsWithContact.forEach((p, i) => {
      const s = calculerScore(p);
      afficherCarteProgressive(p, s, i);
    });
    
    majStats(lieux);
    
    if (prospectsWithoutContact.length > 0 && !isEnriching) {
      isEnriching = true;
      showBottomSpinner(`Enriching ${prospectsWithoutContact.length} prospects...`);
      
      await Promise.all(
        prospectsWithoutContact.map(async (p) => {
          const enrichi = await enrichirAvecIA(p);
          if (enrichi && (enrichi.telephone || enrichi.site_web)) {
            p.telephone_ia = enrichi.telephone;
            p.site_ia = enrichi.site_web;
            p.email_ia = enrichi.email;
            p.redirect_web = enrichi.redirect_web;
            p.confiance = enrichi.confiance;
            p.enrichi = true;
            mettreAJourCarteApresIA(p);
          }
          return p;
        })
      );
      
      hideBottomSpinner();
      isEnriching = false;
      majStats(lieux);
    }
    
    setStatus(`${lieux.length} prospect${lieux.length>1?"s":""} found${lieux.length>0?" 🎯":""}`);

  } catch(err) {
    console.error(err);
    showLoader(false);
    hideBottomSpinner();
    
    if (!isAutoRetry && autoRetryCount < MAX_AUTO_RETRY) {
      autoRetryCount++;
      console.log(`🔄 Network error, auto retry ${autoRetryCount}/${MAX_AUTO_RETRY}...`);
      showBottomSpinner(`Error, new attempt (${autoRetryCount}/${MAX_AUTO_RETRY})...`);
      setTimeout(() => {
        lancerRecherche(true);
      }, 1500);
      return;
    }
    
    autoRetryCount = 0;
    setStatus("Network error");
    afficherAucunProspect(true);
  }
}

async function geocoderVille(ville) {
  const r = await fetch(
    `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(ville)}&format=json&limit=1`,
    { headers: { "Accept-Language": "en" } }
  );
  const d = await r.json();
  if (!d.length) return null;
  return { lat: parseFloat(d[0].lat), lon: parseFloat(d[0].lon) };
}

// ════════════════════════════════════════
// CLOUDFLARE AI - ENRICHMENT
// ════════════════════════════════════════

const WORKER_URL = "https://prospectmap.dragonetechnology.workers.dev";

async function enrichirAvecIA(prospect) {
  try {
    const response = await fetch(`${WORKER_URL}/enrichir-ia`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        nom: prospect.nom,
        adresse: prospect.adresse,
        ville: getCurrentVille(),
        osmId: prospect.id
      })
    });
    
    if (response.ok) {
      const data = await response.json();
      return data;
    }
  } catch (err) {
    console.error("AI enrichment error:", err);
  }
  return null;
}

function getCurrentVille() {
  const ddVisible = !document.getElementById("modeDropdown").classList.contains("hidden");
  if (ddVisible) {
    const ville = document.getElementById("villeSelect")?.value || "";
    const subdivision = document.getElementById("subdivisionSelect")?.value || "";
    return subdivision ? `${subdivision}, ${ville}` : ville;
  } else {
    return document.getElementById("villeLibre")?.value || "";
  }
}

// ════════════════════════════════════════
// SCORING
// ════════════════════════════════════════
function calculerScore(p) {
  let pts = 0;
  const optSansSite  = document.getElementById("optSansSite")?.checked;
  const optNoteBasse = document.getElementById("optNoteBasse")?.checked;
  const optPeuAvis   = document.getElementById("optPeuAvis")?.checked;
  const optSansTel   = document.getElementById("optSansTel")?.checked;

  const aTel = p.telephone_ia || p.tel;
  const aSite = p.site_ia || p.site;

  if (optSansSite  && !aSite)              pts += 50;
  if (optNoteBasse && p.note && p.note < 4) pts += 30;
  if (optPeuAvis   && p.avis && p.avis < 20)pts += 20;
  if (optSansTel   && !aTel)              pts += 15;
  if (!p.facebook && !p.instagram)         pts += 10;

  const pct = Math.min(Math.round((pts / 85) * 100), 100);

  let niveau, label;
  if      (pts >= 60) { niveau="hot";  label="Hot prospect";  }
  else if (pts >= 30) { niveau="warm";  label="Warm prospect";  }
  else                { niveau="cold"; label="Cold prospect"; }

  return { pts, pct, niveau, label };
}

// ════════════════════════════════════════
// CARD DISPLAY
// ════════════════════════════════════════

async function filtrerEtAfficher(prospects, filtre) {
  let liste = [...prospects];
  
  if (filtre === "chaud") liste = prospects.filter(p => calculerScore(p).niveau === "hot");
  else if (filtre === "sans-site") liste = prospects.filter(p => !(p.site_ia || p.site));
  else if (filtre === "avec-contact") liste = prospects.filter(p => (p.telephone_ia || p.tel));
  else if (filtre === "reseaux") liste = prospects.filter(p => p.facebook || p.instagram);
  else if (filtre === "email") liste = prospects.filter(p => p.email || p.email_ia);

  if (markersLayer) markersLayer.clearLayers();
  const grid = document.getElementById("cardGrid");
  const empty = document.getElementById("emptyResults");
  grid.innerHTML = "";
  empty.classList.add("hidden");

  if (!liste.length) {
    empty.classList.remove("hidden");
    return;
  }

  liste.forEach((p, i) => {
    const s = calculerScore(p);
    grid.appendChild(creerCarte(p, s, i));
    creerMarqueur(p, s);
  });
}

function creerCarte(p, score, i) {
  const card = document.createElement("div");
  card.className = `p-card ${score.niveau}`;
  card.style.animationDelay = `${i * 40}ms`;

  const nomAffiche = ameliorerNom(p);
  
  const telFinal = p.telephone_ia || p.tel;
  const siteFinal = p.site_ia || p.site;
  const emailFinal = p.email_ia || p.email;
  
  const waMsg = getWAMessage(nomAffiche);
  const waUrl = telFinal ? `https://wa.me/${nettoyerNum(telFinal)}?text=${encodeURIComponent(waMsg)}` : null;

  const searchUrl = p.redirect_web || `https://www.google.com/search?q=${encodeURIComponent(nomAffiche + ' ' + (p.adresse || '') + ' contact')}`;
  
  const iaBadge = p.enrichi && p.telephone_ia ? 
    `<span class="ia-badge" style="font-size:0.65rem; background:#e8f0fe; color:#1450a3; padding:2px 6px; border-radius:12px; margin-left:8px;"><i class="fas fa-robot"></i> AI</span>` : "";
  
  let scoreIconHtml = '';
  if (score.niveau === "hot") scoreIconHtml = '<i class="fas fa-fire-flame-curved"></i>';
  else if (score.niveau === "warm") scoreIconHtml = '<i class="fas fa-chart-simple"></i>';
  else scoreIconHtml = '<i class="fas fa-icicles"></i>';
  
  const btnRecherche = `<a href="${searchUrl}" target="_blank" class="pa-btn pa-web"><i class="fas fa-search"></i> Search</a>`;

  const renderRow = (icon, value, href = null) => {
    if (!value || value === "Not available") {
      return `<div class="p-row"><i class="fas ${icon}" style="width:20px;color:var(--accent);"></i><span style="color:#999;">Not available</span></div>`;
    }
    const content = href ? `<a href="${href}" target="_blank">${value}</a>` : value;
    return `<div class="p-row"><i class="fas ${icon}" style="width:20px;color:var(--accent);"></i><span>${content}</span></div>`;
  };

  let metaHtml = '';
  if (p.note) metaHtml += renderRow("fa-star", `${p.note.toFixed(1)}/5${p.avis ? ` · ${p.avis} reviews` : ""}`);
  metaHtml += renderRow("fa-location-dot", p.adresse || null);
  metaHtml += renderRow("fa-phone", telFinal, telFinal ? `tel:${telFinal}` : null);
  metaHtml += renderRow("fa-envelope", emailFinal, emailFinal ? `mailto:${emailFinal}` : null);
  metaHtml += renderRow("fa-globe", siteFinal ? raccourcirURL(siteFinal) : null, siteFinal);

  let btns = "";
  if (telFinal) btns += `<a href="tel:${telFinal}" class="pa-btn pa-call" target="_self"><i class="fas fa-phone"></i> Call</a>`;
  if (waUrl) btns += `<a href="${waUrl}" target="_blank" class="pa-btn pa-wa"><i class="fab fa-whatsapp"></i> WhatsApp</a>`;
  if (siteFinal) btns += `<a href="${siteFinal}" target="_blank" class="pa-btn pa-site"><i class="fas fa-globe"></i> Website</a>`;
  if (emailFinal) btns += `<a href="mailto:${emailFinal}" target="_self" class="pa-btn pa-email"><i class="fas fa-envelope"></i> Email</a>`;
  if (p.facebook) btns += `<a href="${normaliserSocial(p.facebook, 'facebook')}" target="_blank" class="pa-btn pa-fb"><i class="fab fa-facebook"></i> Facebook</a>`;
  if (p.instagram) btns += `<a href="${normaliserSocial(p.instagram, 'instagram')}" target="_blank" class="pa-btn pa-ig"><i class="fab fa-instagram"></i> Instagram</a>`;
  
  btns += btnRecherche;

  const noSite = !siteFinal ? `<div class="no-site-badge"><i class="fas fa-globe"></i> No website</div>` : "";

  card.innerHTML = `
    <div class="p-card-head">
      <div class="p-name">${escapeHtml(nomAffiche)}${iaBadge}</div>
      <span class="p-badge badge-${score.niveau}">${scoreIconHtml} ${score.label}</span>
    </div>
    <div class="p-score-bar"><div class="p-score-fill" style="width:${score.pct}%"></div></div>
    <div class="p-meta">
      ${metaHtml}
    </div>
    ${noSite}
    <div class="p-actions">${btns}</div>
  `;
  return card;
}

function escapeHtml(str) {
  if (!str) return "";
  return str.replace(/[&<>]/g, function(m) {
    if (m === '&') return '&amp;';
    if (m === '<') return '&lt;';
    if (m === '>') return '&gt;';
    return m;
  });
}

function creerMarqueur(p, score) {
  if (!p.lat||!p.lon) return;
  const c = {hot:"#dc2626", warm:"#d97706", cold:"#2563eb"}[score.niveau];
  const icon = L.divIcon({
    className: "",
    html: `<div style="width:16px;height:16px;background:${c};border:2.5px solid rgba(255,255,255,.95);border-radius:50%;box-shadow:0 2px 6px rgba(0,0,0,.3)"></div>`,
    iconSize:[16,16], iconAnchor:[8,8]
  });
  
  const telFinal = p.telephone_ia || p.tel;
  const nomAffiche = ameliorerNom(p);
  const iaInfo = p.enrichi && p.telephone_ia ? '<br/><span style="font-size:0.7rem;color:#1450a3;"><i class="fas fa-robot"></i> Found by AI</span>' : '';
  
  let scoreIconHtml = '';
  if (score.niveau === "hot") scoreIconHtml = '<i class="fas fa-fire-flame-curved"></i>';
  else if (score.niveau === "warm") scoreIconHtml = '<i class="fas fa-chart-simple"></i>';
  else scoreIconHtml = '<i class="fas fa-icicles"></i>';
  
  L.marker([p.lat, p.lon], {icon}).addTo(markersLayer)
    .bindPopup(`
      <div style="font-family:'Plus Jakarta Sans',sans-serif;min-width:160px;font-size:.82rem">
        <strong style="font-size:.9rem;display:block;margin-bottom:4px">${escapeHtml(nomAffiche)}</strong>
        <span style="color:#666">${scoreIconHtml} ${score.label}</span>
        ${telFinal?`<br/><i class="fas fa-phone"></i> <a href="tel:${telFinal}">${telFinal}</a>`:""}
        ${p.adresse?`<br/><i class="fas fa-location-dot"></i> <span style="color:#888;font-size:.75rem">${escapeHtml(p.adresse)}</span>`:""}
        ${iaInfo}
      </div>
    `);
}

function initialiserCarte(lat, lon, rayon) {
  const mapEl = document.getElementById("map");
  mapEl.classList.remove("hidden");

  if (!map) {
    map = L.map("map", { zoomControl: true }).setView([lat, lon], 13);
    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 19,
      attribution: '© <a href="https://www.openstreetmap.org">OpenStreetMap</a>'
    }).addTo(map);
    markersLayer = L.layerGroup().addTo(map);
  } else {
    map.setView([lat, lon], 13);
    markersLayer.clearLayers();
    if (radiusCircle) map.removeLayer(radiusCircle);
  }

  if (rayon) {
    radiusCircle = L.circle([lat, lon], {
      radius: rayon,
      color: "#1450a3", weight: 1.5, opacity: .4,
      fillColor: "#1450a3", fillOpacity: .04
    }).addTo(map);
  }

  const cityIcon = L.divIcon({
    className: "",
    html: `<div style="width:14px;height:14px;background:#1450a3;border:3px solid #fff;border-radius:50%;box-shadow:0 0 0 2px rgba(20,80,163,.3)"></div>`,
    iconSize:[14,14], iconAnchor:[7,7]
  });
  L.marker([lat, lon], {icon: cityIcon}).addTo(markersLayer)
    .bindPopup(`<strong><i class="fas fa-map-marker-alt"></i> Search center</strong><br/><small>Radius: ${rayon ? rayon/1000 + ' km' : 'variable'}</small>`);
}

// ════════════════════════════════════════
// UI HELPERS
// ════════════════════════════════════════
function appliquerFiltre(btn, filtre) {
  document.querySelectorAll(".rf-btn").forEach(b => b.classList.remove("active"));
  btn.classList.add("active");
  filtreActif = filtre;
  filtrerEtAfficher(allProspects, filtre);
}

function majStats(tous) {
  const ch = tous.filter(p => calculerScore(p).niveau === "hot").length;
  const mo = tous.filter(p => calculerScore(p).niveau === "warm").length;
  const fr = tous.filter(p => calculerScore(p).niveau === "cold").length;
  
  const totalEl = document.getElementById("sc-total");
  const hotEl = document.getElementById("sc-hot");
  const warmEl = document.getElementById("sc-warm");
  const coldEl = document.getElementById("sc-cold");
  
  if (totalEl) totalEl.innerHTML = `${tous.length} results`;
  if (hotEl) hotEl.innerHTML = `<i class="fas fa-fire-flame-curved"></i> ${ch} hot`;
  if (warmEl) warmEl.innerHTML = `<i class="fas fa-chart-simple"></i> ${mo} warm`;
  if (coldEl) coldEl.innerHTML = `<i class="fas fa-icicles"></i> ${fr} cold`;
}

function majSearchMeta(ville, act, total) {
  const m = document.getElementById("searchMeta");
  if (m) m.innerHTML = `<strong>${total}</strong> result${total>1?"s":""} · ${act} · ${ville}`;
}

function afficherZonesResultats(show) {
  ["statsBar","resultFilters","resultsArea"].forEach(id => {
    document.getElementById(id)?.classList.toggle("hidden", !show);
  });
}

function showLoader(v) {
  document.getElementById("loader")?.classList.toggle("hidden", !v);
}

function setStatus(txt) {
  const s = document.getElementById("topbarStatus");
  if (s) s.innerHTML = `<span class="ts-dot"></span> ${txt}`;
}

function flashEl(id) {
  const e = document.getElementById(id); if (!e) return;
  e.style.borderColor = "#dc2626";
  setTimeout(() => e.style.borderColor = "", 2000);
  e.focus();
}

function nettoyerNum(n) { 
  return n.replace(/[\s\-().+]/g, "").replace(/^\+/, ""); 
}

function raccourcirURL(u) { 
  try{ return new URL(u).hostname.replace("www.",""); }catch{ return u.slice(0,28); } 
}

function normaliserSocial(v, r) {
  if (v.startsWith("http")) return v;
  return r==="facebook" ? `https://facebook.com/${v}` : r==="instagram" ? `https://instagram.com/${v}` : v;
}

function getWAMessage(nomClient) {
  const svc = monServiceActif;
  const custom = document.getElementById("pitchMsg")?.value?.trim();
  if (custom) return custom.replace("[Client name]", nomClient).replace("{nom}", nomClient);
  const tpl = WA_TEMPLATES[svc] || WA_TEMPLATES.default;
  return tpl(nomClient);
}