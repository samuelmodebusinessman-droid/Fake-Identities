const GROQ_URL = 'https://api.groq.com/openai/v1/chat/completions';
const MODEL = 'openai/gpt-oss-120b';
const STORAGE_KEY = 'fake-identities.groq-api-key';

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
      }
    }
  ]
}
Coherence rules (mandatory):
- Every person is entirely fictitious.
- signe_astrologique must exactly match date_naissance using Western zodiac date ranges.
- nationalite and lieu_naissance must be consistent with pays: the birth city is a real city of that country.
- Names, address, postal code, phone and email formats must match the country of the profile.
- coordonnees.adresse city must be a real city of the same country.
Unless the user imposes a country, mix countries at random. Generate exactly the requested number of identities.`;

const apiKeyInput = document.getElementById('api-key');
const apiKeyDetails = document.getElementById('api-key-details');
const keyStatus = document.getElementById('key-status');
const countInput = document.getElementById('count');
const countryInput = document.getElementById('country');
const generateButton = document.getElementById('generate');
const statusEl = document.getElementById('status');
const errorEl = document.getElementById('error');
const cardsEl = document.getElementById('cards');
const rawJsonEl = document.getElementById('raw-json');
const copyButton = document.getElementById('copy');
const resultsEmptyEl = document.getElementById('results-empty');
const mainEl = document.getElementById('app');
const flipButton = document.getElementById('flip');

let currentRawJson = '';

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

function renderIdentities(identites) {
  cardsEl.textContent = '';
  for (const identite of identites) {
    const civil = identite.etat_civil || {};
    const coordonnees = identite.coordonnees || {};
    const card = document.createElement('article');
    card.className = 'card';

    const header = document.createElement('div');
    header.className = 'card-header';
    const title = document.createElement('h3');
    title.textContent = `${civil.prenom || ''} ${civil.nom || ''}`.trim() || 'Identite';
    const badge = document.createElement('span');
    badge.className = 'country-badge';
    badge.textContent = identite.pays || '?';
    header.append(title, badge);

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

async function generate() {
  clearError();
  const apiKey = apiKeyInput.value.trim();
  if (!apiKey) {
    showError('Entre une cle API Groq pour continuer.');
    return;
  }
  localStorage.setItem(STORAGE_KEY, apiKey);
  keyStatus.textContent = '(enregistrée)';

  const count = Math.min(10, Math.max(1, parseInt(countInput.value, 10) || 1));
  const country = countryInput.value.trim();
  const noun = count > 1 ? 'identites' : 'identite';
  const userPrompt = country
    ? `Generate ${count} fictitious ${noun}. All profiles must be consistent with the country: ${country}.`
    : `Generate ${count} fictitious ${noun}, with a random mix of countries.`;

  generateButton.disabled = true;
  cardsEl.textContent = '';
  currentRawJson = '';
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
          { role: 'system', content: SYSTEM_PROMPT },
          { role: 'user', content: userPrompt },
        ],
        response_format: { type: 'json_object' },
        temperature: 0.9,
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

    currentRawJson = JSON.stringify(parsed, null, 2);
    rawJsonEl.textContent = currentRawJson;
    renderIdentities(parsed.identites);
    resultsEmptyEl.hidden = true;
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
    copyButton.textContent = 'Copie !';
  } catch (_) {
    const textarea = document.createElement('textarea');
    textarea.value = currentRawJson;
    document.body.append(textarea);
    textarea.select();
    document.execCommand('copy');
    textarea.remove();
    copyButton.textContent = 'Copie !';
  }
  setTimeout(() => {
    copyButton.textContent = 'Copier le JSON';
  }, 2000);
});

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
