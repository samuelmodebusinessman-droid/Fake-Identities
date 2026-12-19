const GROQ_URL = 'https://api.groq.com/openai/v1/chat/completions';
const MODEL = 'openai/gpt-oss-120b';
const STORAGE_KEY = 'fake-identities.groq-api-key';
const HISTORY_KEY = 'fake-identities.history';
const THEME_KEY = 'fake-identities.theme';
const FAVORITES_KEY = 'fake-identities.favorites';

const SYSTEM_PROMPT = `You generate fictitious identities for test datasets. You return ONLY a JSON object, no markdown, no commentary, with this exact shape:
{
  "identites": [
    {
      "id": "unique identifier",
      "pays": "ISO 3166-1 alpha-2 country code (e.g. FR)",
      "etat_civil": {
        "nom": "family name",
        "prenom": "first name",
        "sexe": "female" or "male",
        "date_naissance": "YYYY-MM-DD",
        "lieu_naissance": "city, country",
        "nationalite": "country of nationality",
        "signe_astrologique": "Western zodiac sign in French (Belier, Taureau, etc.)"
      },
      "coordonnees": {
        "adresse": "street, postal code, city, country",
        "telephone": "phone number in the local format of the country",
        "email": "valid-looking email on a reserved fictional domain (example.com, example.org, example.net)"
      },
      "centres_interet": ["hobby 1", "hobby 2", "hobby 3"]
    }
  ]
}
Coherence rules (mandatory):
- Every person is entirely fictitious.
- signe_astrologique must exactly match date_naissance using Western zodiac date ranges.
- nationalite and lieu_naissance must be consistent with pays: the birth city is a real city of that country.
- Names, address, postal code, phone and email formats must match the country of the profile.
- coordonnees.adresse city must be a real city of the same country.
- centres_interet must list 3 hobbies/interests consistent with the profile (age, country, profession if present).
Unless the user imposes a country, mix countries at random. Generate exactly the requested number of identities.`;

const apiKeyInput = document.getElementById('api-key');
const apiKeyDetails = document.getElementById('api-key-details');
const keyStatus = document.getElementById('key-status');
const countrySelect = document.getElementById('country');
const genderSelect = document.getElementById('gender');
const ageGroupSelect = document.getElementById('age-group');
const creativitySelect = document.getElementById('creativity');
const customPrompt = document.getElementById('custom-prompt');
const nameLanguageSelect = document.getElementById('name-language');
const generateButton = document.getElementById('generate');
const statusEl = document.getElementById('status');
const errorEl = document.getElementById('error');
const cardsEl = document.getElementById('cards');
const rawJsonEl = document.getElementById('raw-json');
const copyButton = document.getElementById('copy');
const resultsEmptyEl = document.getElementById('results-empty');
const mainEl = document.getElementById('app');
const flipButton = document.getElementById('flip');
const historyToggle = document.getElementById('history-toggle');
const historyDrawer = document.getElementById('history-drawer');
const historyClose = document.getElementById('history-close');
const historyList = document.getElementById('history-list');
const downloadJsonButton = document.getElementById('download-json');
const exportCsvButton = document.getElementById('export-csv');
const downloadImageButton = document.getElementById('download-image');
const prevEntryButton = document.getElementById('prev-entry');
const nextEntryButton = document.getElementById('next-entry');
const favoritesList = document.getElementById('favorites-list');
const themeToggle = document.getElementById('theme-toggle');

let currentRawJson = '';
let currentEntry = null;

const COUNTRIES = [
  ["AD", "Andorre"], ["AE", "Émirats arabes unis"], ["AF", "Afghanistan"], ["AG", "Antigua-et-Barbuda"], ["AI", "Anguilla"], ["AL", "Albanie"], ["AM", "Arménie"], ["AO", "Angola"], ["AQ", "Antarctique"], ["AR", "Argentine"], ["AS", "Samoa américaines"], ["AT", "Autriche"], ["AU", "Australie"], ["AW", "Aruba"], ["AX", "Îles Åland"], ["AZ", "Azerbaïdjan"],
  ["BA", "Bosnie-Herzégovine"], ["BB", "Barbade"], ["BD", "Bangladesh"], ["BE", "Belgique"], ["BF", "Burkina Faso"], ["BG", "Bulgarie"], ["BH", "Bahreïn"], ["BI", "Burundi"], ["BJ", "Bénin"], ["BL", "Saint-Barthélemy"], ["BM", "Bermudes"], ["BN", "Brunéi"], ["BO", "Bolivie"], ["BQ", "Pays-Bas caribéens"], ["BR", "Brésil"], ["BS", "Bahamas"], ["BT", "Bhoutan"], ["BV", "Île Bouvet"], ["BW", "Botswana"], ["BY", "Bélarus"], ["BZ", "Belize"],
  ["CA", "Canada"], ["CC", "Îles Cocos"], ["CD", "RD Congo"], ["CF", "République centrafricaine"], ["CG", "Congo"], ["CH", "Suisse"], ["CI", "Côte d'Ivoire"], ["CK", "Îles Cook"], ["CL", "Chili"], ["CM", "Cameroun"], ["CN", "Chine"], ["CO", "Colombie"], ["CR", "Costa Rica"], ["CU", "Cuba"], ["CV", "Cap-Vert"], ["CW", "Curaçao"], ["CX", "Île de Noël"], ["CY", "Chypre"], ["CZ", "Tchéquie"],
  ["DE", "Allemagne"], ["DJ", "Djibouti"], ["DK", "Danemark"], ["DM", "Dominique"], ["DO", "République dominicaine"], ["DZ", "Algérie"],
  ["EC", "Équateur"], ["EE", "Estonie"], ["EG", "Égypte"], ["EH", "Sahara occidental"], ["ER", "Érythrée"], ["ES", "Espagne"], ["ET", "Éthiopie"],
  ["FI", "Finlande"], ["FJ", "Fidji"], ["FK", "Îles Malouines"], ["FM", "Micronésie"], ["FO", "Îles Féroé"], ["FR", "France"],
  ["GA", "Gabon"], ["GB", "Royaume-Uni"], ["GD", "Grenade"], ["GE", "Géorgie"], ["GF", "Guyane"], ["GG", "Guernesey"], ["GH", "Ghana"], ["GI", "Gibraltar"], ["GL", "Groenland"], ["GM", "Gambie"], ["GN", "Guinée"], ["GP", "Guadeloupe"], ["GQ", "Guinée équatoriale"], ["GR", "Grèce"], ["GS", "Géorgie du Sud-et-les îles Sandwich du Sud"], ["GT", "Guatemala"], ["GU", "Guam"], ["GW", "Guinée-Bissau"], ["GY", "Guyana"],
  ["HK", "Hong Kong"], ["HM", "Île Heard-et-MacDonald"], ["HN", "Honduras"], ["HR", "Croatie"], ["HT", "Haïti"], ["HU", "Hongrie"],
  ["ID", "Indonésie"], ["IE", "Irlande"], ["IL", "Israël"], ["IM", "Île de Man"], ["IN", "Inde"], ["IO", "Territoire britannique de l'océan Indien"], ["IQ", "Irak"], ["IR", "Iran"], ["IS", "Islande"], ["IT", "Italie"],
  ["JE", "Jersey"], ["JM", "Jamaïque"], ["JO", "Jordanie"], ["JP", "Japon"],
  ["KE", "Kenya"], ["KG", "Kirghizistan"], ["KH", "Cambodge"], ["KI", "Kiribati"], ["KM", "Comores"], ["KN", "Saint-Christophe-et-Niévès"], ["KP", "Corée du Nord"], ["KR", "Corée du Sud"], ["KW", "Koweït"], ["KY", "Îles Caïmans"], ["KZ", "Kazakhstan"],
  ["LA", "Laos"], ["LB", "Liban"], ["LC", "Sainte-Lucie"], ["LI", "Liechtenstein"], ["LK", "Sri Lanka"], ["LR", "Liberia"], ["LS", "Lesotho"], ["LT", "Lituanie"], ["LU", "Luxembourg"], ["LV", "Lettonie"], ["LY", "Libye"],
  ["MA", "Maroc"], ["MC", "Monaco"], ["MD", "Moldavie"], ["ME", "Monténégro"], ["MF", "Saint-Martin"], ["MG", "Madagascar"], ["MH", "Îles Marshall"], ["MK", "Macédoine du Nord"], ["ML", "Mali"], ["MM", "Myanmar"], ["MN", "Mongolie"], ["MO", "Macao"], ["MP", "Îles Mariannes du Nord"], ["MQ", "Martinique"], ["MR", "Mauritanie"], ["MS", "Montserrat"], ["MT", "Malte"], ["MU", "Maurice"], ["MV", "Maldives"], ["MW", "Malawi"], ["MX", "Mexique"], ["MY", "Malaisie"], ["MZ", "Mozambique"],
  ["NA", "Namibie"], ["NC", "Nouvelle-Calédonie"], ["NE", "Niger"], ["NF", "Île Norfolk"], ["NG", "Nigeria"], ["NI", "Nicaragua"], ["NL", "Pays-Bas"], ["NO", "Norvège"], ["NP", "Népal"], ["NR", "Nauru"], ["NU", "Niue"], ["NZ", "Nouvelle-Zélande"],
  ["OM", "Oman"],
  ["PA", "Panama"], ["PE", "Pérou"], ["PF", "Polynésie française"], ["PG", "Papouasie-Nouvelle-Guinée"], ["PH", "Philippines"], ["PK", "Pakistan"], ["PL", "Pologne"], ["PM", "Saint-Pierre-et-Miquelon"], ["PN", "Îles Pitcairn"], ["PR", "Porto Rico"], ["PS", "Palestine"], ["PT", "Portugal"], ["PW", "Palaos"], ["PY", "Paraguay"],
  ["QA", "Qatar"],
  ["RE", "La Réunion"], ["RO", "Roumanie"], ["RS", "Serbie"], ["RU", "Russie"], ["RW", "Rwanda"],
  ["SA", "Arabie saoudite"], ["SB", "Îles Salomon"], ["SC", "Seychelles"], ["SD", "Soudan"], ["SE", "Suède"], ["SG", "Singapour"], ["SH", "Sainte-Hélène"], ["SI", "Slovénie"], ["SK", "Slovaquie"], ["SL", "Sierra Leone"], ["SM", "Saint-Marin"], ["SN", "Sénégal"], ["SO", "Somalie"], ["SR", "Suriname"], ["SS", "Soudan du Sud"], ["ST", "Sao Tomé-et-Principe"], ["SV", "Salvador"], ["SX", "Saint-Martin (partie néerlandaise)"], ["SY", "Syrie"], ["SZ", "Eswatini"],
  ["TC", "Îles Turks-et-Caïques"], ["TD", "Tchad"], ["TF", "Terres australes françaises"], ["TG", "Togo"], ["TH", "Thaïlande"], ["TJ", "Tadjikistan"], ["TK", "Tokelau"], ["TL", "Timor oriental"], ["TM", "Turkménistan"], ["TN", "Tunisie"], ["TO", "Tonga"], ["TR", "Turquie"], ["TT", "Trinité-et-Tobago"], ["TV", "Tuvalu"], ["TW", "Taïwan"], ["TZ", "Tanzanie"],
  ["UA", "Ukraine"], ["UG", "Ouganda"], ["UM", "Îles mineures éloignées des États-Unis"], ["US", "États-Unis"], ["UY", "Uruguay"], ["UZ", "Ouzbékistan"],
  ["VA", "Vatican"], ["VC", "Saint-Vincent-et-les-Grenadines"], ["VE", "Venezuela"], ["VG", "Îles Vierges britanniques"], ["VI", "Îles Vierges des États-Unis"], ["VN", "Viêt Nam"], ["VU", "Vanuatu"],
  ["WF", "Wallis-et-Futuna"], ["WS", "Samoa"],
  ["YE", "Yémen"], ["YT", "Mayotte"],
  ["ZA", "Afrique du Sud"], ["ZM", "Zambie"], ["ZW", "Zimbabwe"],
];

const randomCountryOption = document.createElement('option');
randomCountryOption.value = '';
randomCountryOption.textContent = 'Tous les pays (aléatoire)';
countrySelect.append(randomCountryOption);
for (const [code, name] of COUNTRIES) {
  const option = document.createElement('option');
  option.value = code;
  option.textContent = `${name} (${code})`;
  countrySelect.append(option);
}

const extraInputs = document.querySelectorAll('input[name="extra"]');

const EXTRA_FIELDS = {
  profession: {
    schema: '"profession": { "metier": "job title", "employeur": "employer", "anciennete": "years of experience", "diplome": "highest degree" }',
    rule: 'metier and employeur must fit the profile country and age',
  },
  financier: {
    schema: '"financier": { "iban": "fictional IBAN in the local format of the profile country", "carte": "fictional 16-digit card number" }',
    rule: 'all financial values must be fictional and in the local format of the profile country',
  },
  en_ligne: {
    schema: '"en_ligne": { "pseudos": ["fictional username"], "reseaux": ["fictional network name"] }',
    rule: 'pseudos must be consistent with the identity first and last names',
  },
};

const savedKey = localStorage.getItem(STORAGE_KEY) || '';
apiKeyInput.value = savedKey;
keyStatus.textContent = savedKey ? '(enregistrée)' : '';
if (!savedKey) apiKeyDetails.open = true;
apiKeyInput.addEventListener('change', () => {
  const key = apiKeyInput.value.trim();
  localStorage.setItem(STORAGE_KEY, key);
  keyStatus.textContent = key ? '(enregistrée)' : '';
});

function showError(message) {
  errorEl.textContent = message;
  errorEl.hidden = false;
}

function clearError() {
  errorEl.hidden = true;
  errorEl.textContent = '';
}

function hashCode(str) {
  let h = 0;
  for (let i = 0; i < str.length; i++) {
    h = (Math.imul(31, h) + str.charCodeAt(i)) | 0;
  }
  return Math.abs(h);
}

function avatarSvg(seed) {
  let state = hashCode(String(seed)) || 1;
  const next = () => {
    state = (Math.imul(state, 1103515245) + 12345) | 0;
    return Math.abs(state);
  };
  const cells = [];
  for (let x = 0; x < 3; x++) {
    for (let y = 0; y < 5; y++) {
      if (next() % 2 === 0) {
        cells.push([x, y]);
        if (x < 2) cells.push([4 - x, y]);
      }
    }
  }
  const rects = cells.map(([x, y]) => `<rect x="${x * 12}" y="${y * 12}" width="12" height="12"/>`).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 60 60"><rect width="60" height="60" fill="#faf9f5"/><g fill="#111111">${rects}</g></svg>`;
}

function renderIdentities(identites) {
  cardsEl.textContent = '';
  for (const identite of identites) {
    const civil = identite.etat_civil || {};
    const coordonnees = identite.coordonnees || {};
    const card = document.createElement('article');
    card.className = 'card';

    const fullName = `${civil.prenom || ''} ${civil.nom || ''}`.trim() || 'Identite';
    const header = document.createElement('div');
    header.className = 'card-id-header';
    const avatar = document.createElement('img');
    avatar.className = 'avatar';
    avatar.alt = 'Avatar fictif';
    avatar.src = `https://api.dicebear.com/9.x/avataaars/svg?seed=${encodeURIComponent(identite.id || fullName)}`;
    avatar.onerror = () => {
      avatar.onerror = null;
      avatar.src = `data:image/svg+xml;utf8,${encodeURIComponent(avatarSvg(identite.id || fullName))}`;
    };
    const titleBlock = document.createElement('div');
    titleBlock.className = 'card-id-title';
    const title = document.createElement('h3');
    title.textContent = fullName;
    const badge = document.createElement('span');
    badge.className = 'country-badge';
    badge.textContent = identite.pays || '?';
    titleBlock.append(title, badge);
    const star = document.createElement('button');
    star.className = 'favorite-star';
    star.type = 'button';
    star.dataset.identityId = identite.id || fullName;
    star.setAttribute('aria-label', 'Ajouter ou retirer des favoris');
    star.innerHTML = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 1.5l2 4.2 4.5.6-3.3 3.2.8 4.5L8 11.8l-4 2.2.8-4.5L1.5 6.3l4.5-.6z" fill="none" stroke="currentColor" stroke-width="1.2"/></svg>';
    if (isFavorite(star.dataset.identityId)) star.classList.add('active');
    star.addEventListener('click', () => toggleFavorite(identite, star.dataset.identityId));
    header.append(avatar, titleBlock, star);

    const dl = document.createElement('dl');
    const fields = [
      ['Naissance', civil.date_naissance ? `${civil.date_naissance} - ${civil.lieu_naissance || ''}` : ''],
      ['Nationalite', civil.nationalite],
      ['Signe astro', civil.signe_astrologique],
      ['Sexe', civil.sexe],
      ['Adresse', coordonnees.adresse],
      ['Telephone', coordonnees.telephone],
      ['Email', coordonnees.email],
      ['ID', identite.id],
    ];
    if (Array.isArray(identite.centres_interet) && identite.centres_interet.length > 0) {
      fields.push(['Centres interet', identite.centres_interet.join(', ')]);
    }
    if (identite.profession) {
      fields.push(['Metier', identite.profession.metier], ['Employeur', identite.profession.employeur], ['Diplome', identite.profession.diplome]);
    }
    if (identite.financier) {
      fields.push(['IBAN', identite.financier.iban], ['Carte', identite.financier.carte]);
    }
    if (identite.en_ligne) {
      fields.push(['Pseudos', (identite.en_ligne.pseudos || []).join(', ')], ['Reseaux', (identite.en_ligne.reseaux || []).join(', ')]);
    }
    for (const [label, value] of fields) {
      const dt = document.createElement('dt');
      dt.textContent = label;
      const dd = document.createElement('dd');
      dd.textContent = value == null ? '' : String(value);
      dl.append(dt, dd);
    }

    card.append(header, dl);
    cardsEl.append(card);
  }
}

function loadHistory() {
  try {
    return JSON.parse(localStorage.getItem(HISTORY_KEY)) || [];
  } catch (_) {
    return [];
  }
}

function saveToHistory(data) {
  const entry = { id: String(Date.now()), date: new Date().toISOString(), count: data.identites.length, data };
  const history = loadHistory();
  history.unshift(entry);
  localStorage.setItem(HISTORY_KEY, JSON.stringify(history.slice(0, 20)));
  return entry;
}

function refreshHistoryList() {
  historyList.textContent = '';
  const history = loadHistory();
  if (history.length === 0) {
    const empty = document.createElement('p');
    empty.className = 'status';
    empty.textContent = 'Aucun historique';
    historyList.append(empty);
    return;
  }
  for (const entry of history) {
    const item = document.createElement('div');
    item.className = 'history-item';
    const entryButton = document.createElement('button');
    entryButton.className = 'history-entry';
    entryButton.type = 'button';
    const entryIdentite = entry.data.identites[0] || {};
    const entryCivil = entryIdentite.etat_civil || {};
    entryButton.textContent = `${entryCivil.prenom || ''} ${entryCivil.nom || ''} — ${new Date(entry.date).toLocaleDateString('fr-FR')}`.trim();
    entryButton.addEventListener('click', () => {
      displayEntry(entry);
      closeHistory();
    });
    const deleteButton = document.createElement('button');
    deleteButton.className = 'history-entry-delete';
    deleteButton.type = 'button';
    deleteButton.setAttribute('aria-label', 'Supprimer');
    deleteButton.innerHTML = '<svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="M2 4h12M6 4V2h4v2M4 4l1 10h6l1-10M6.5 7v4M9.5 7v4" fill="none" stroke="currentColor" stroke-width="1.5"/></svg>';
    deleteButton.addEventListener('click', () => {
      if (!confirm('Supprimer cette entrée de l’historique ?')) return;
      deleteHistoryEntry(entry.id);
    });
    item.append(entryButton, deleteButton);
    historyList.append(item);
  }
}

function openHistory() {
  historyDrawer.classList.add('open');
  historyToggle.setAttribute('aria-expanded', 'true');
}

function closeHistory() {
  historyDrawer.classList.remove('open');
  historyToggle.setAttribute('aria-expanded', 'false');
}

function displayEntry(entry) {
  currentEntry = entry;
  updateNavButtons();
  currentRawJson = JSON.stringify(entry.data, null, 2);
  rawJsonEl.textContent = currentRawJson;
  renderIdentities(entry.data.identites);
  resultsEmptyEl.hidden = true;
  copyButton.disabled = false;
}

async function generate() {
  clearError();
  const apiKey = apiKeyInput.value.trim();
  if (!apiKey) {
    showError('Entre une cle API Groq pour continuer.');
    return;
  }
  localStorage.setItem(STORAGE_KEY, apiKey);
  keyStatus.textContent = '(enregistrée)';

  const count = 1;
  const countryEntry = COUNTRIES.find(([code]) => code === countrySelect.value);
  const noun = count > 1 ? 'identites' : 'identite';
  let userPrompt = countryEntry
    ? `Generate ${count} fictitious ${noun}. All profiles must be consistent with the country: ${countryEntry[1]} (${countryEntry[0]}).`
    : `Generate ${count} fictitious ${noun}, with a random mix of countries.`;
  if (genderSelect.value) userPrompt += ` Each profile's sexe must be: ${genderSelect.value}.`;
  if (ageGroupSelect.value) userPrompt += ` Each profile's date_naissance must make the person's age match: ${ageGroupSelect.value}.`;
  if (nameLanguageSelect.value) userPrompt += ` First names and family names must be in ${nameLanguageSelect.value} language.`;
  const promptText = customPrompt.value.trim();
  if (promptText) userPrompt += ` The user requests these character traits or aspects: "${promptText}". Reflect them in the generated profile where relevant.`;

  const extras = [...extraInputs].filter((el) => el.checked).map((el) => el.value);
  let systemPrompt = SYSTEM_PROMPT;
  if (extras.length > 0) {
    const additions = extras.map((key) => `- Add "${EXTRA_FIELDS[key].schema}" to each identity object. Rule: ${EXTRA_FIELDS[key].rule}.`);
    systemPrompt = `${SYSTEM_PROMPT.replace('with this exact shape', 'with at least this shape')}\n\nAdditional fields requested by the user (add them to EACH identity object, alongside the base fields):\n${additions.join('\n')}`;
  }

  generateButton.disabled = true;
  cardsEl.textContent = '';
  currentRawJson = '';
  copyButton.disabled = true;
  resultsEmptyEl.hidden = false;
  statusEl.textContent = 'Generation en cours...';

  try {
    const response = await fetch(GROQ_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: MODEL,
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt },
        ],
        response_format: { type: 'json_object' },
        temperature: parseFloat(creativitySelect.value) || 0.9,
      }),
    });

    if (!response.ok) {
      let detail = response.statusText;
      try {
        const body = await response.json();
        if (body && body.error && body.error.message) detail = body.error.message;
      } catch (_) {
        // keep statusText
      }
      throw new Error(`Erreur Groq ${response.status} : ${detail}`);
    }

    const data = await response.json();
    const content = data.choices && data.choices[0] && data.choices[0].message
      ? data.choices[0].message.content
      : null;
    if (!content) throw new Error('Reponse Groq vide.');

    const parsed = JSON.parse(content);
    if (!parsed || !Array.isArray(parsed.identites)) {
      throw new Error('Format JSON inattendu de la part du modele.');
    }

    const entry = saveToHistory(parsed);
    displayEntry(entry);
    refreshHistoryList();
    mobileSection = 'droite';
    applyMobileSection();
    statusEl.textContent = '';
  } catch (error) {
    showError(error.message || 'Une erreur est survenue.');
    statusEl.textContent = '';
  } finally {
    generateButton.disabled = false;
  }
}

copyButton.addEventListener('click', async () => {
  if (!currentRawJson) return;
  try {
    await navigator.clipboard.writeText(currentRawJson);
  } catch (_) {
    const textarea = document.createElement('textarea');
    textarea.value = currentRawJson;
    document.body.append(textarea);
    textarea.select();
    document.execCommand('copy');
    textarea.remove();
  }
  copyButton.classList.add('copied');
  setTimeout(() => copyButton.classList.remove('copied'), 2000);
});

historyToggle.addEventListener('click', () => {
  if (historyDrawer.classList.contains('open')) {
    closeHistory();
  } else {
    openHistory();
  }
});
historyClose.addEventListener('click', closeHistory);

function deleteHistoryEntry(id) {
  const history = loadHistory().filter((e) => e.id !== id);
  localStorage.setItem(HISTORY_KEY, JSON.stringify(history));
  refreshHistoryList();
  if (history.length > 0) {
    displayEntry(history[0]);
  } else {
    currentRawJson = '';
    rawJsonEl.textContent = '';
    cardsEl.textContent = '';
    resultsEmptyEl.hidden = false;
    copyButton.disabled = true;
  }
}

generateButton.addEventListener('click', generate);

let mobileSection = mainEl.dataset.mobileSection || 'gauche';

function applyMobileSection() {
  mainEl.dataset.mobileSection = mobileSection;
  flipButton.classList.toggle('flip-back', mobileSection === 'droite');
  flipButton.setAttribute('aria-label', mobileSection === 'gauche' ? 'Voir le résultat' : 'Voir la configuration');
}

flipButton.addEventListener('click', () => {
  mobileSection = mobileSection === 'gauche' ? 'droite' : 'gauche';
  applyMobileSection();
});

applyMobileSection();

const storedHistory = loadHistory();
refreshHistoryList();
if (storedHistory.length > 0) {
  displayEntry(storedHistory[0]);
}

function downloadFile(content, filename, type) {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.append(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

function identityToCsv(identite) {
  const civil = identite.etat_civil || {};
  const coordonnees = identite.coordonnees || {};
  const row = {
    id: identite.id || '',
    pays: identite.pays || '',
    nom: civil.nom || '',
    prenom: civil.prenom || '',
    sexe: civil.sexe || '',
    date_naissance: civil.date_naissance || '',
    lieu_naissance: civil.lieu_naissance || '',
    nationalite: civil.nationalite || '',
    signe_astrologique: civil.signe_astrologique || '',
    adresse: coordonnees.adresse || '',
    telephone: coordonnees.telephone || '',
    email: coordonnees.email || '',
    centres_interet: Array.isArray(identite.centres_interet) ? identite.centres_interet.join(' | ') : '',
  };
  if (identite.profession) {
    row.metier = identite.profession.metier || '';
    row.employeur = identite.profession.employeur || '';
  }
  if (identite.financier) {
    row.iban = identite.financier.iban || '';
    row.carte = identite.financier.carte || '';
  }
  if (identite.en_ligne) {
    row.pseudos = Array.isArray(identite.en_ligne.pseudos) ? identite.en_ligne.pseudos.join(' | ') : '';
    row.reseaux = Array.isArray(identite.en_ligne.reseaux) ? identite.en_ligne.reseaux.join(' | ') : '';
  }
  const headers = Object.keys(row);
  const escape = (value) => `"${String(value).replace(/"/g, '""')}"`;
  return [headers.join(','), headers.map((h) => escape(row[h])).join(',')].join('\n');
}

function loadFavorites() {
  try {
    return JSON.parse(localStorage.getItem(FAVORITES_KEY)) || [];
  } catch (_) {
    return [];
  }
}

function isFavorite(key) {
  return loadFavorites().some((fav) => fav.id === key);
}

function updateFavoriteStars() {
  document.querySelectorAll('.favorite-star').forEach((star) => {
    star.classList.toggle('active', isFavorite(star.dataset.identityId));
  });
}

function toggleFavorite(identite, key) {
  const favorites = loadFavorites();
  const index = favorites.findIndex((fav) => fav.id === key);
  if (index >= 0) {
    favorites.splice(index, 1);
  } else {
    favorites.unshift({ id: key, date: new Date().toISOString(), data: { identites: [identite] } });
  }
  localStorage.setItem(FAVORITES_KEY, JSON.stringify(favorites));
  renderFavoritesList();
  updateFavoriteStars();
}

function renderFavoritesList() {
  favoritesList.textContent = '';
  const favorites = loadFavorites();
  if (favorites.length === 0) {
    const empty = document.createElement('p');
    empty.className = 'status';
    empty.textContent = 'Aucun favori';
    favoritesList.append(empty);
    return;
  }
  for (const fav of favorites) {
    const item = document.createElement('div');
    item.className = 'history-item';
    const entryButton = document.createElement('button');
    entryButton.className = 'history-entry';
    entryButton.type = 'button';
    const identite = fav.data.identites[0] || {};
    const civil = identite.etat_civil || {};
    entryButton.textContent = `${civil.prenom || ''} ${civil.nom || ''} — ${new Date(fav.date).toLocaleDateString('fr-FR')}`.trim();
    entryButton.addEventListener('click', () => {
      displayEntry(fav);
      closeHistory();
    });
    const removeButton = document.createElement('button');
    removeButton.className = 'history-entry-delete';
    removeButton.type = 'button';
    removeButton.setAttribute('aria-label', 'Retirer des favoris');
    removeButton.innerHTML = '<svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="M3 3l10 10M13 3L3 13" fill="none" stroke="currentColor" stroke-width="1.5"/></svg>';
    removeButton.addEventListener('click', () => toggleFavorite(identite, fav.id));
    item.append(entryButton, removeButton);
    favoritesList.append(item);
  }
}

function applyTheme(theme) {
  document.documentElement.dataset.theme = theme;
  themeToggle.innerHTML = theme === 'dark'
    ? '<svg width="20" height="20" viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="3" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M8 1v2M8 13v2M1 8h2M13 8h2M3 3l1.5 1.5M11.5 11.5 13 13M13 3l-1.5 1.5M4.5 11.5 3 13" fill="none" stroke="currentColor" stroke-width="1.5"/></svg>'
    : '<svg width="20" height="20" viewBox="0 0 16 16" aria-hidden="true"><path d="M13 9.5A6 6 0 0 1 6.5 3 6 6 0 1 0 13 9.5z" fill="none" stroke="currentColor" stroke-width="1.5"/></svg>';
  themeToggle.setAttribute('aria-label', theme === 'dark' ? 'Activer le thème clair' : 'Activer le thème sombre');
}

downloadJsonButton.addEventListener('click', () => {
  if (!currentRawJson) return;
  downloadFile(currentRawJson, 'identite.json', 'application/json');
});

exportCsvButton.addEventListener('click', () => {
  if (!currentEntry) return;
  const identite = currentEntry.data.identites[0];
  if (!identite) return;
  downloadFile(identityToCsv(identite), 'identite.csv', 'text/csv');
});

themeToggle.addEventListener('click', () => {
  const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
  localStorage.setItem(THEME_KEY, next);
  applyTheme(next);
});

applyTheme(localStorage.getItem(THEME_KEY) || 'light');
renderFavoritesList();

async function loadImageForCanvas(src) {
  const response = await fetch(src);
  const blob = await response.blob();
  const url = URL.createObjectURL(blob);
  const img = new Image();
  await new Promise((resolve, reject) => {
    img.onload = resolve;
    img.onerror = reject;
    img.src = url;
  });
  return img;
}

async function downloadCardPng() {
  if (!currentEntry) return;
  const identite = currentEntry.data.identites[0];
  if (!identite) return;
  const canvas = document.createElement('canvas');
  canvas.width = 900;
  canvas.height = 560;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, 900, 560);
  ctx.strokeStyle = '#111111';
  ctx.lineWidth = 2;
  ctx.strokeRect(1, 1, 898, 558);
  let avatarImg = null;
  const avatarEl = document.querySelector('.avatar');
  if (avatarEl && avatarEl.src) {
    try {
      avatarImg = await loadImageForCanvas(avatarEl.src);
    } catch (_) {
      avatarImg = null;
    }
  }
  if (!avatarImg) {
    try {
      avatarImg = await loadImageForCanvas(`data:image/svg+xml;utf8,${encodeURIComponent(avatarSvg(identite.id || 'identite'))}`);
    } catch (_) {
      avatarImg = null;
    }
  }
  if (avatarImg) ctx.drawImage(avatarImg, 40, 40, 120, 120);
  const civil = identite.etat_civil || {};
  const coordonnees = identite.coordonnees || {};
  ctx.fillStyle = '#111111';
  ctx.font = 'bold 32px "Plus Jakarta Sans", Arial';
  ctx.fillText(`${civil.prenom || ''} ${civil.nom || ''}`.trim() || 'Identite', 180, 80, 620);
  ctx.fillStyle = '#000000';
  ctx.fillRect(180, 100, 56, 30);
  ctx.fillStyle = '#ffffff';
  ctx.font = '18px "Plus Jakarta Sans", Arial';
  ctx.fillText(identite.pays || '?', 192, 121);
  const lines = [
    `Naissance : ${civil.date_naissance || ''} - ${civil.lieu_naissance || ''}`,
    `Nationalite : ${civil.nationalite || ''}`,
    `Signe astro : ${civil.signe_astrologique || ''}`,
    `Adresse : ${coordonnees.adresse || ''}`,
    `Telephone : ${coordonnees.telephone || ''}`,
    `Email : ${coordonnees.email || ''}`,
    `Centres interet : ${Array.isArray(identite.centres_interet) ? identite.centres_interet.join(', ') : ''}`,
  ];
  ctx.font = '20px "Plus Jakarta Sans", Arial';
  ctx.fillStyle = '#111111';
  lines.forEach((line, i) => ctx.fillText(line, 40, 230 + i * 42, 820));
  const dataUrl = canvas.toDataURL('image/png');
  const a = document.createElement('a');
  a.href = dataUrl;
  a.download = 'identite.png';
  document.body.append(a);
  a.click();
  a.remove();
}

downloadImageButton.addEventListener('click', () => {
  downloadCardPng().catch(() => showError('Export image impossible pour cette identite.'));
});

function navigateHistory(direction) {
  const history = loadHistory();
  if (history.length === 0 || !currentEntry) return;
  const index = history.findIndex((e) => e.id === currentEntry.id);
  if (index === -1) return;
  const nextIndex = index + direction;
  if (nextIndex < 0 || nextIndex >= history.length) return;
  displayEntry(history[nextIndex]);
}

function updateNavButtons() {
  const history = loadHistory();
  const index = currentEntry ? history.findIndex((e) => e.id === currentEntry.id) : -1;
  prevEntryButton.disabled = index === -1 || index >= history.length - 1;
  nextEntryButton.disabled = index <= 0;
}

prevEntryButton.addEventListener('click', () => navigateHistory(1));
nextEntryButton.addEventListener('click', () => navigateHistory(-1));
