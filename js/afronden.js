// Formulier om een training af te vinken: afstand (van het loopbandscherm), duur en calorieën.
import { valideerResultaat, markeerGedaan, schatKcal } from './resultaten.js';
import { vandaagIso } from './datum.js';
import { km, minuten } from './opmaak.js';
import { formatTijd } from './tijd.js';
import { opdrachtLink, leesWatchTekst, hartslagTekst } from './watch.js';

const getal = (v) => Number(String(v).replace(',', '.'));

// Blok om Apple Watch-gegevens op te halen (alleen na een training in de app: dan zijn begin en eind bekend).
function watchBlok(samenvatting, watch = {}) {
  if (!samenvatting?.beginMs || !samenvatting?.eindMs) return '';
  return `
      <div class="watch-blok" data-test="watch">
        <div class="watch-knoppen">
          <a class="knop secundair klein" href="${opdrachtLink(samenvatting.beginMs, samenvatting.eindMs)}" data-test="watch-ophalen">⌚ Watch-gegevens ophalen</a>
          <button type="button" class="secundair klein" data-actie="watch-plakken">Plakken</button>
        </div>
        <input type="text" class="watch-plakveld" name="watchTekst" placeholder="Plak hier de tekst van de opdracht" aria-label="Tekst van de opdracht" hidden>
        <p class="hint" data-test="watch-status">${hartslagTekst(watch) || 'Haal je hartslag en kcal op met de opdracht “Hardloop Watch”.'}</p>
        <input type="hidden" name="hartslagGem" value="${watch.hartslagGem ?? ''}">
        <input type="hidden" name="hartslagMax" value="${watch.hartslagMax ?? ''}">
      </div>`;
}

// Met `samenvatting` (na een training in de app) zie je eerst wat je gedaan hebt; de velden zitten dan
// achter "Aanpassen". Zonder samenvatting (afvinken zonder app) staan de velden meteen open.
export function afrondFormulier({ afstandKm, duurSec, kcal }, fouten = {}, { samenvatting = null, waar = 'binnen', watch = {} } = {}) {
  const fout = (v) => (fouten[v] ? `<div class="foutmelding" role="alert">${fouten[v]}</div>` : '');
  // Telde de app geen afstand (alles overgeslagen), dan meteen de velden tonen om die in te vullen.
  const open = !samenvatting || Object.keys(fouten).length || !(afstandKm > 0);
  return `
    <form class="afronden" novalidate data-test="afronden">
      ${samenvatting ? `
      <div class="samenvatting-tegels" data-test="samenvatting">
        <div class="tegel"><strong data-test="sam-afstand">${km(afstandKm)}</strong><small>km</small></div>
        <div class="tegel"><strong data-test="sam-duur">${minuten(duurSec)}</strong><small>tijd</small></div>
        <div class="tegel"><strong data-test="sam-tempo">${afstandKm > 0 ? formatTijd(duurSec / afstandKm) : '–'}</strong><small>per km</small></div>
        <div class="tegel"><strong data-test="sam-kcal">${kcal}</strong><small>kcal</small></div>
      </div>
      ${samenvatting.nr ? `<p class="hint" data-test="volgnummer">Training ${samenvatting.nr} van ${samenvatting.totaal} in je schema.</p>` : ''}` : ''}
      ${watchBlok(samenvatting, watch)}
      <details class="afronden-velden" ${open ? 'open' : ''}>
        <summary>${samenvatting ? 'Afstand, tijd of kcal aanpassen' : 'Gegevens'}</summary>
      <div class="veld">
        <label class="titel" for="afstandKm">Afstand (km)</label>
        <input type="text" inputmode="decimal" id="afstandKm" name="afstandKm" value="${km(afstandKm)}" ${fouten.afstandKm ? 'aria-invalid="true"' : ''}>
        <div class="hint">${waar === 'buiten' ? 'Gemeten met de GPS van je telefoon.' : 'Neem de afstand over van het scherm van de loopband.'}</div>
        ${fout('afstandKm')}
      </div>
      <div class="veld">
        <label class="titel" for="duurMin">Duur (minuten)</label>
        <input type="text" inputmode="decimal" id="duurMin" name="duurMin" value="${Math.round(duurSec / 60)}" ${fouten.duurMin ? 'aria-invalid="true"' : ''}>
        ${fout('duurMin')}
      </div>
      <div class="veld">
        <label class="titel" for="kcal">Calorieën (kcal)</label>
        <input type="text" inputmode="numeric" id="kcal" name="kcal" value="${kcal}" ${fouten.kcal ? 'aria-invalid="true"' : ''}>
        <div class="hint">Geschat met je gewicht, snelheid en helling. Past zich aan als je de afstand wijzigt.</div>
        ${fout('kcal')}
      </div>
      </details>
      <div class="knoppen">
        <button type="button" class="secundair" data-actie="annuleer">Niet opslaan</button>
        <button type="submit" class="primair">Opslaan als gedaan</button>
      </div>
    </form>`;
}

// Koppelt het formulier: bij een andere afstand schuift de calorieschatting mee, tot je die zelf aanpast.
// `bevestig`: "Niet opslaan" vraagt eerst of je het zeker weet (na een training in de app gaat die anders verloren).
export function koppelAfronden(container, training, profiel, { opslag = localStorage, vandaag = vandaagIso(), opgeslagen, annuleer, samenvatting = null, waar = 'binnen' }) {
  const form = container.querySelector('form.afronden');
  let kcalZelf = false;
  form.kcal.addEventListener('input', () => { kcalZelf = true; });
  form.afstandKm.addEventListener('input', () => {
    const afstand = getal(form.afstandKm.value);
    if (!kcalZelf && afstand > 0) form.kcal.value = schatKcal(training, afstand, profiel.gewicht);
  });
  // De samenvatting bovenaan schuift mee met wat je aanpast.
  form.addEventListener('input', () => {
    const zet = (v, t) => { const el = form.querySelector(`[data-test=sam-${v}]`); if (el) el.textContent = t; };
    const afstand = getal(form.afstandKm.value);
    const sec = getal(form.duurMin.value) * 60;
    if (afstand > 0) zet('afstand', km(afstand));
    if (sec > 0) zet('duur', minuten(sec));
    if (afstand > 0 && sec > 0) zet('tempo', formatTijd(sec / afstand));
    if (getal(form.kcal.value) >= 0) zet('kcal', form.kcal.value);
  });
  // Watch-gegevens: plakken van het klembord, of (als de iPhone dat niet toestaat) in het plakveld.
  const watchStatus = form.querySelector('[data-test=watch-status]');
  const plakveld = form.querySelector('.watch-plakveld');
  const verwerkWatch = (tekst) => {
    const g = leesWatchTekst(tekst);
    if (!g) {
      watchStatus.textContent = 'Geen Watch-gegevens gevonden. Draai eerst de opdracht en probeer opnieuw.';
      return false;
    }
    if (g.hartslagGem) form.hartslagGem.value = g.hartslagGem;
    if (g.hartslagMax) form.hartslagMax.value = g.hartslagMax;
    if (g.kcal) { form.kcal.value = g.kcal; kcalZelf = true; form.dispatchEvent(new Event('input')); }
    watchStatus.textContent = [hartslagTekst(g), g.kcal ? `${g.kcal} kcal` : ''].filter(Boolean).join(' · ') + ' (van je Watch)';
    plakveld.hidden = true;
    return true;
  };
  form.querySelector('[data-actie=watch-plakken]')?.addEventListener('click', async () => {
    try {
      verwerkWatch(await navigator.clipboard.readText());
    } catch {
      plakveld.hidden = false;
      plakveld.focus();
      watchStatus.textContent = 'Houd het veld ingedrukt en kies Plak.';
    }
  });
  plakveld?.addEventListener('input', () => { if (plakveld.value) verwerkWatch(plakveld.value); });

  const weg = form.querySelector('[data-actie=annuleer]');
  let zeker = null;
  weg.addEventListener('click', () => {
    if (!samenvatting || zeker) { clearTimeout(zeker); return annuleer?.(); }
    weg.textContent = 'Echt weggooien?';
    weg.classList.add('is-gevaar');
    zeker = setTimeout(() => { zeker = null; weg.textContent = 'Niet opslaan'; weg.classList.remove('is-gevaar'); }, 4000);
  });
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const waarden = { afstandKm: getal(form.afstandKm.value), duurMin: getal(form.duurMin.value), kcal: getal(form.kcal.value) };
    const watch = {};
    if (form.hartslagGem?.value) watch.hartslagGem = Number(form.hartslagGem.value);
    if (form.hartslagMax?.value) watch.hartslagMax = Number(form.hartslagMax.value);
    const fouten = valideerResultaat(waarden);
    if (Object.keys(fouten).length) {
      const bewaar = { afstandKm: waarden.afstandKm || 0, duurSec: (waarden.duurMin || 0) * 60, kcal: form.kcal.value };
      form.outerHTML = afrondFormulier(bewaar, fouten, { samenvatting, waar, watch });
      return koppelAfronden(container, training, profiel, { opslag, vandaag, opgeslagen, annuleer, samenvatting, waar });
    }
    markeerGedaan(opslag, training, { ...waarden, waar, ...watch }, vandaag);
    opgeslagen?.();
  });
}
