#!/usr/bin/env node
import { releaseRenditionParityErrors } from './lib/release-rendition-parity.mjs';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { gitBlobSha1, localeContentHash } from './lib/locale-content.mjs';
import { localeLanguage, publicLocaleHref } from './lib/locale-paths.mjs';
import { approvedHeroUrl } from './lib/media.mjs';
import { humanReviewApproved, renditionParityErrors } from './lib/rendition-parity.mjs';
import { renderPublicRenditions } from './lib/public-renditions.mjs';

const ROOT = new URL('..', import.meta.url).pathname;
const DIST = join(ROOT, 'dist');
const SITE = process.env.SITE_URL ?? 'https://sandhyakatha.com';
const read = p => JSON.parse(readFileSync(join(ROOT,p),'utf8'));
const esc = s => String(s ?? '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
const cfg = read('content/locale-public.json');
const lock = read('content/locale.lock.json');
const media = read('content/media.json').stories ?? {};

const LANG = {
  'hi-IN': {
    language:'hi', label:'हिन्दी', name:'Hindi', ogLocale:'hi_IN',
    reviewedHeading:'समीक्षित हिन्दी संस्करण',
    reviewedBody:'इसे माता-पिता के पढ़कर सुनाने, हिन्दी भाषा-संपादन और मूल स्रोत से मिलान—तीनों के बाद मंज़ूर किया गया है। भाषा बदलने से कहानी की पहचान नहीं बदलती।',
    traditionLabel:'परंपरा के बारे में.', beforeLabel:'शुरू करने से पहले.',
    questionLabel:'अब बच्चे की ओर मुड़िए',
    seedPrefix:'और अगर वह कंधे उचका दे, तो इतना कहकर छोड़ सकते हैं:',
    askPrefix:'अगर बच्चा पूछे:',
    shareNote:'यह वही स्रोत-जाँची कहानी है, अब समीक्षित हिन्दी में।',
    shareButton:'यह कहानी किसी परिवार को भेजें',
    pause:'ठहराव', parent:'माता-पिता के लिए',
    minutes:'मिनट', age:'उम्र', short:'छोटी कहानी', full:'पूरी कहानी',
    shelfHeading:'कहानियाँ, पढ़कर सुनाने के लिए',
    shelfIntro:'रामायण, महाभारत और पुराणों से चुनी गई हिन्दी कहानियाँ। हर हिन्दी संस्करण उसी जाँची हुई मूल कहानी से जुड़ा है, अलग से पढ़कर सुनाया गया है, भाषा-संपादन से गुज़रा है और स्रोत से दोबारा मिलाया गया है।',
    back:'← पूरी अंग्रेज़ी शेल्फ़ देखें',
    moved:'इस हिन्दी संस्करण की समीक्षा पूरी हो चुकी है। यह पुराना समीक्षा लिंक है; कहानी अब अपने स्थायी सार्वजनिक पते पर उपलब्ध है।',
    movedCta:'समीक्षित हिन्दी कहानी पढ़ें',
    tonightCta:'आज रात की हिन्दी कहानी पढ़ें',
    tonightNote:'हर रात इन्हीं समीक्षित हिन्दी कहानियों में से उम्र और दिन के अनुसार एक कहानी चुनी जाती है।',
    canonicalSourceLabel:'मूल स्रोत का मूल रूप',
    canonicalStory:'मूल कहानी',
    reviewedIllustration:'समीक्षित चित्र',
    englishSource:'अंग्रेज़ी मूल संस्करण',
    shareEdition:'समीक्षित हिन्दी संस्करण',
    publishedBy:'प्रकाशक', updatedLabel:'अद्यतन', relatedStory:'संबंधित कहानी',
    sensitivity:{death:'मृत्यु','gender-norms':'लैंगिक मान्यताएँ',injustice:'अन्याय',loss:'वियोग','parental-conflict':'माता-पिता से टकराव','social-hierarchy':'सामाजिक ऊँच-नीच',violence:'हिंसा'}
  },
  'ta-IN': {
    language:'ta', label:'தமிழ்', name:'Tamil', ogLocale:'ta_IN',
    reviewedHeading:'மதிப்பாய்வு செய்யப்பட்ட தமிழ் பதிப்பு',
    reviewedBody:'இந்தப் பதிப்பு பெற்றோர் குழந்தைகளுக்குப் படித்துச் சொல்லும் சோதனை, தமிழ் மொழிச் செம்மை, மூல ஆதார ஒப்பீடு ஆகிய மூன்றையும் முடித்துள்ளது. மொழி மாறினாலும் கதையின் அடையாளம் அதே.',
    traditionLabel:'மரபுக் குறிப்பு.', beforeLabel:'தொடங்குவதற்கு முன்.',
    questionLabel:'இப்போது குழந்தையிடம் கேளுங்கள்',
    seedPrefix:'அவர்கள் பதில் சொல்லாமல் இருந்தால், இதை மட்டும் சொல்லிவிடலாம்:',
    askPrefix:'குழந்தை கேட்டால்:',
    shareNote:'இதே ஆதாரச் சரிபார்க்கப்பட்ட கதை, இப்போது மதிப்பாய்வு செய்யப்பட்ட தமிழில்.',
    shareButton:'இந்தக் கதையை ஒரு குடும்பத்துடன் பகிருங்கள்',
    pause:'இடைவேளை', parent:'பெற்றோருக்கு',
    minutes:'நிமிடம்', age:'வயது', short:'சுருக்கமாக', full:'முழுக் கதை',
    shelfHeading:'குழந்தைகளுக்குப் படித்துச் சொல்லத் தேர்ந்தெடுத்த கதைகள்',
    shelfIntro:'இராமாயணம், மகாபாரதம், புராணங்கள் ஆகியவற்றிலிருந்து தேர்ந்தெடுத்த தமிழ் கதைகள். ஒவ்வொரு தமிழ் பதிப்பும் அதே ஆதாரச் சரிபார்க்கப்பட்ட மூலக் கதையுடன் இணைக்கப்பட்டு, தனியாக வாசித்துச் சோதிக்கப்பட்டு, மொழிச் செம்மையும் மூல ஆதார ஒப்பீடும் முடித்த பிறகே வெளியிடப்படுகிறது.',
    back:'← முழு ஆங்கிலத் தொகுப்பைப் பார்க்க',
    moved:'இந்த தமிழ் பதிப்பின் மதிப்பாய்வு முடிந்துவிட்டது. இது பழைய மதிப்பாய்வு இணைப்பு; கதை இப்போது தனது நிரந்தர பொது முகவரியில் கிடைக்கிறது.',
    movedCta:'மதிப்பாய்வு செய்யப்பட்ட தமிழ் கதையை வாசிக்க',
    tonightCta:'இன்றிரவு தமிழ் கதையை வாசிக்க',
    tonightNote:'ஒவ்வொரு இரவும் மதிப்பாய்வு செய்யப்பட்ட தமிழ் கதைகளில் இருந்து வயதுக்கும் நாளுக்கும் ஏற்ற ஒரு கதை தேர்ந்தெடுக்கப்படும்.',
    canonicalSourceLabel:'மூல ஆதாரத்தின் அசல் வடிவம்',
    canonicalStory:'மூலக் கதை',
    reviewedIllustration:'மதிப்பாய்வு செய்யப்பட்ட படம்',
    englishSource:'ஆங்கில மூலப் பதிப்பு',
    shareEdition:'மதிப்பாய்வு செய்யப்பட்ட தமிழ் பதிப்பு',
    publishedBy:'வெளியீடு', updatedLabel:'புதுப்பிப்பு', relatedStory:'தொடர்புடைய கதை',
    sensitivity:{death:'மரணம்','gender-norms':'பாலின மரபுகள்',injustice:'அநீதி',loss:'இழப்பு','parental-conflict':'பெற்றோர் மோதல்','social-hierarchy':'சமூக ஏற்றத் தாழ்வு',violence:'வன்முறை'}
  }
};

const CORPUS_NATIVE = {
  'hi-IN': {
    ramayana:'रामायण','other-ramayana':'अन्य रामायण परंपराएँ',mahabharata:'महाभारत',
    bhagavata:'भागवत','vishnu-purana':'विष्णु पुराण','shiva-purana':'शिव पुराण',
    purana:'पुराण','other-purana':'अन्य पुराण',upanishad:'उपनिषद',nayanmar:'नायनमार',
    alvar:'आळ्वार',sant:'उत्तर भारत के संत',panchatantra:'पञ्चतन्त्र',origin:'कथाएँ हम तक कैसे पहुँचीं',folk:'लोक परंपरा'
  },
  'ta-IN': {
    ramayana:'இராமாயணம்','other-ramayana':'பிற இராமாயண மரபுகள்',mahabharata:'மகாபாரதம்',
    bhagavata:'பாகவதம்','vishnu-purana':'விஷ்ணு புராணம்','shiva-purana':'சிவ புராணம்',
    purana:'புராணங்கள்','other-purana':'பிற புராணங்கள்',upanishad:'உபநிடதங்கள்',nayanmar:'நாயன்மார்கள்',
    alvar:'ஆழ்வார்கள்',sant:'வடஇந்திய பக்தர்கள்',panchatantra:'பஞ்சதந்திரம்',origin:'கதைகள் நம்மிடம் வந்த பாதை',folk:'மக்கள் மரபு'
  }
};

function localizeLocus(locus, locale) {
  if (locale === 'hi-IN') return String(locus)
    .replace(/Critical Edition/gi,'आलोचनात्मक संस्करण').replace(/chapters?/gi,'अध्याय')
    .replace(/sections?/gi,'खंड').replace(/verses?/gi,'श्लोक').replace(/Skandha/gi,'स्कन्ध')
    .replace(/Araṇya Kāṇḍa/gi,'अरण्य काण्ड').replace(/Ayodhyā Kāṇḍa/gi,'अयोध्या काण्ड')
    .replace(/Bāla Kāṇḍa/gi,'बाल काण्ड').replace(/Kiṣkindhā Kāṇḍa/gi,'किष्किन्धा काण्ड')
    .replace(/Sundara Kāṇḍa/gi,'सुन्दर काण्ड').replace(/Yuddha Kāṇḍa/gi,'युद्ध काण्ड')
    .replace(/Ādi Parva/gi,'आदि पर्व').replace(/Vana Parva/gi,'वन पर्व').replace(/Droṇa Parva/gi,'द्रोण पर्व')
    .replace(/Udyoga Parva/gi,'उद्योग पर्व').replace(/Rudra Saṃhitā/gi,'रुद्र संहिता')
    .replace(/Upāsanā Khaṇḍa/gi,'उपासना खण्ड').replace(/Pārvatī Khaṇḍa/gi,'पार्वती खण्ड')
    .replace(/sarga/gi,'सर्ग');
  return String(locus)
    .replace(/Critical Edition/gi,'விமர்சனப் பதிப்பு').replace(/chapters?/gi,'அத்தியாயங்கள்')
    .replace(/sections?/gi,'பகுதிகள்').replace(/verses?/gi,'சுலோகங்கள்').replace(/Skandha/gi,'ஸ்கந்தம்')
    .replace(/Araṇya Kāṇḍa/gi,'ஆரண்ய காண்டம்').replace(/Ayodhyā Kāṇḍa/gi,'அயோத்தி காண்டம்')
    .replace(/Bāla Kāṇḍa/gi,'பால காண்டம்').replace(/Kiṣkindhā Kāṇḍa/gi,'கிஷ்கிந்தா காண்டம்')
    .replace(/Sundara Kāṇḍa/gi,'சுந்தர காண்டம்').replace(/Yuddha Kāṇḍa/gi,'யுத்த காண்டம்')
    .replace(/Ādi Parva/gi,'ஆதி பர்வம்').replace(/Vana Parva/gi,'வன பர்வம்').replace(/Droṇa Parva/gi,'துரோண பர்வம்')
    .replace(/Udyoga Parva/gi,'உத்யோக பர்வம்').replace(/Rudra Saṃhitā/gi,'ருத்ர சம்ஹிதை')
    .replace(/Upāsanā Khaṇḍa/gi,'உபாசனா காண்டம்').replace(/Pārvatī Khaṇḍa/gi,'பார்வதி காண்டம்')
    .replace(/sarga/gi,'சர்க்கம்');
}

function formatIsoDate(iso, locale) {
  if (!iso) return '';
  const d=new Date(`${iso}T00:00:00Z`);
  if (Number.isNaN(d.getTime())) return '';
  return new Intl.DateTimeFormat(locale==='hi-IN'?'hi-IN':'ta-IN',{
    day:'numeric',month:'long',year:'numeric',timeZone:'UTC'
  }).format(d);
}

const WORK_NATIVE = {
  'Tamil Palani temple tradition': { 'hi-IN': 'पलनी मंदिर की तमिल परंपरा', 'ta-IN': 'பழனிக் கோயில் மரபு' },
  'Kāśī Annapūrṇā temple tradition': { 'hi-IN': 'काशी की अन्नपूर्णा मन्दिर-परम्परा', 'ta-IN': 'காசி அன்னபூரணி கோயில் மரபு' }
};

function nativeSourceLine(source, locale) {
  const work = WORK_NATIVE[source.source.work]?.[locale] ?? CORPUS_NATIVE[locale]?.[source.source.corpus] ?? source.source.work;
  const locus = localizeLocus(source.source.locus, locale);
  // Keep public native chrome script-pure. The exact canonical work/locus is
  // immediately below in the explicit source disclosure.
  return /[A-Za-z]/.test(locus) ? work : `${work} · ${locus}`;
}

if (cfg.schemaVersion !== '1.0')
  throw new Error('content/locale-public.json: schemaVersion must remain 1.0');

const landings = cfg.landings ?? (cfg.landing ? [cfg.landing] : []);
if (!landings.length) throw new Error('content/locale-public.json: at least one locale landing is required');
for (const landing of landings) {
  if (!LANG[landing.locale]) throw new Error(`no public locale presentation policy for ${landing.locale}`);
  if (landing.path !== `/${localeLanguage(landing.locale)}/`)
    throw new Error(`${landing.locale}: landing path must be /${localeLanguage(landing.locale)}/`);
}

const publicByStory = new Map();
for (const row of cfg.editions ?? []) {
  const arr = publicByStory.get(row.storyId) ?? [];
  arr.push(row);
  publicByStory.set(row.storyId, arr);
}

function localePath(locale, storyId) {
  return `content/locales/${localeLanguage(locale)}/${storyId}.json`;
}
function render(text, doc) {
  return String(text ?? '').split(/(«[^»]+»|_[^_]+_)/g).filter(Boolean).map(part => {
    if (part.startsWith('«')) {
      const key=part.slice(1,-1);
      return `<span class="name" data-canonical="${esc(key)}">${esc(doc.displayNames[key] ?? key)}</span>`;
    }
    if (part.startsWith('_')) return `<em>${render(part.slice(1,-1),doc)}</em>`;
    return esc(part);
  }).join('');
}
function blocks(doc, policy, length) {
  return doc.lengths[length].blocks.map(b => b.t === 'beat'
    ? `<div class="beat"><span>${esc(policy.pause)}</span></div>`
    : b.t === 'aside'
      ? `<aside class="note"><span class="label">${esc(policy.parent)}</span><p>${render(b.text,doc)}</p></aside>`
      : `<p${b.t === 'slow' ? ' class="slow"' : ''}>${render(b.text,doc)}</p>`).join('\n');
}
function asks(doc, policy) {
  return (doc.close.ifTheyAsk ?? []).map(f =>
    `<details class="ask"><summary>${esc(policy.askPrefix)} “${render(f.q,doc)}”</summary><p>${render(f.a,doc)}</p></details>`
  ).join('');
}
function reviewApproved(doc, key, source) {
  const parityErrors = releaseRenditionParityErrors(ROOT, source, doc);
  if (parityErrors.length) throw new Error(`${key}: ${parityErrors.join('; ')}`);
  const locked=lock.locales?.[key];
  if (doc.status !== 'approved') throw new Error(`${key}: public locale must be approved`);
  if (!locked) throw new Error(`${key}: public locale must be locked`);
  if (locked.hash !== localeContentHash(doc)) throw new Error(`${key}: locale lock hash is stale`);
  const gates=[doc.review?.nativeReadAloud?.short,doc.review?.languageEditor,doc.review?.sourceFidelity];
  if (gates.some(g=>!humanReviewApproved(g)))
    throw new Error(`${key}: human review gates are incomplete`);
  if (!Number.isInteger(doc.lengths?.short?.measuredSeconds))
    throw new Error(`${key}: measured read-aloud time is missing`);
}
function alternates(storyId) {
  const rows=publicByStory.get(storyId) ?? [];
  const links=[`<link rel="alternate" hreflang="en" href="${SITE}/s/${storyId}/">`];
  for (const row of rows) {
    const lang=localeLanguage(row.locale);
    links.push(`<link rel="alternate" hreflang="${lang}" href="${SITE}${publicLocaleHref(storyId,row.locale)}">`);
  }
  links.push(`<link rel="alternate" hreflang="x-default" href="${SITE}/s/${storyId}/">`);
  return links.join('');
}
function shelfAlternates() {
  return [
    `<link rel="alternate" hreflang="en" href="${SITE}/shelf/">`,
    `<link rel="alternate" hreflang="hi" href="${SITE}/hi/">`,
    `<link rel="alternate" hreflang="ta" href="${SITE}/ta/">`,
    `<link rel="alternate" hreflang="x-default" href="${SITE}/shelf/">`
  ].join('');
}
function switcher(storyId,current) {
  const rows=publicByStory.get(storyId) ?? [];
  const items=[`<a href="/s/${esc(storyId)}/"${current==='en'?' aria-current="page"':''}>English</a>`];
  for (const row of rows) {
    const p=LANG[row.locale];
    items.push(`<a href="${esc(publicLocaleHref(storyId,row.locale))}"${current===row.locale?' aria-current="page"':''}>${esc(p.label)}</a>`);
  }
  const langLabel=current==='hi-IN'?'कहानी की भाषा':current==='ta-IN'?'கதையின் மொழி':'Story language';
  return `<nav class="locale-public-switch" data-locale-switch aria-label="${esc(langLabel)}"><span class="langlabel">${esc(langLabel)}</span>${items.join('')}</nav>`;
}
function heroFor(source) {
  return approvedHeroUrl({root:ROOT,story:source,media});
}
function relatedLocaleStory(source, locale) {
  const id=source.linked?.next;
  if (!id) return null;
  const row=(publicByStory.get(id) ?? []).find(x=>x.locale===locale);
  if (!row) return null;
  const doc=read(localePath(locale,id));
  return {id,title:doc.title,href:publicLocaleHref(id,locale)};
}
function publicPage(doc,source) {
  const policy=LANG[doc.locale];
  const href=publicLocaleHref(source.id,doc.locale);
  const absolute=`${SITE}${href}`;
  const hero=heroFor(source);
  const duration=Math.round((doc.lengths.full ?? doc.lengths.short).measuredSeconds/60);
  const lengths = Object.fromEntries(Object.entries(doc.lengths).map(([length, rendition]) =>
    [length, { ...rendition, minutes: Math.round(rendition.measuredSeconds / 60) }]));
  const renditions = renderPublicRenditions(lengths, policy, length => blocks(doc, policy, length));
  const sensitivity=(source.audience?.sensitivity ?? []).map(x=>policy.sensitivity[x] ?? x.replace(/-/g,' ')).join(', ');
  const og=existsSync(join(ROOT,`public/og/${source.id}.jpg`))
    ? `${SITE}/og/${source.id}.jpg?v=${source.version}`
    : `${SITE}/og/default.png`;
  const localeRevision=lock.locales?.[`${doc.locale}/${source.id}`]?.hash?.slice(0,10);
  if (!localeRevision) throw new Error(`${doc.locale}/${source.id}: locked locale revision missing`);
  const shareUrl=`${absolute}?l=${localeRevision}`;
  const modified=formatIsoDate(source.updated,doc.locale);
  const related=relatedLocaleStory(source,doc.locale);
  const description=doc.tease.replace(/«([^»]+)»/g, (_marker,key) => doc.displayNames[key] ?? key).replace(/_([^_]+)_/g, '$1');
  const publisher={ '@type':'Organization', name:'Sandhya Katha', url:SITE };
  const structured={
    '@context':'https://schema.org','@type':'ShortStory',
    headline:doc.title,name:doc.title,description,url:absolute,
    mainEntityOfPage:{'@type':'WebPage','@id':absolute},
    inLanguage:policy.language,isBasedOn:`${source.source.work}, ${source.source.locus}`,
    typicalAgeRange:`${source.audience.minAge}-15`,isAccessibleForFree:true,
    author:publisher,publisher,
    ...(source.updated?{dateModified:source.updated}:{}),
    ...(og?{image:[og]}:{})
  };
  const sharePayload=JSON.stringify({
    text:`${doc.title} — Sandhya Katha · ${policy.shareEdition}`,
    url:shareUrl
  }).replace(/'/g,'&#39;');
  return `<!doctype html><html lang="${policy.language}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><title>${esc(doc.title)} — ${esc(policy.label)} | Sandhya Katha</title><meta name="description" content="${esc(description)}"><link rel="canonical" href="${esc(absolute)}">${alternates(source.id)}<link rel="icon" href="/favicon.svg" type="image/svg+xml"><meta property="og:type" content="article"><meta property="og:site_name" content="Sandhya Katha"><meta property="og:title" content="${esc(doc.title)} · ${esc(policy.label)}"><meta property="og:description" content="${esc(description)}"><meta property="og:url" content="${esc(absolute)}"><meta property="og:locale" content="${esc(policy.ogLocale)}"><meta property="og:image" content="${esc(og)}"><meta property="og:image:type" content="image/jpeg"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="${esc(doc.title)}"><meta name="twitter:description" content="${esc(description)}"><meta name="twitter:image" content="${esc(og)}"><meta name="theme-color" content="#14101c"><script async src="https://www.googletagmanager.com/gtag/js?id=G-8QPVB5L4QJ"></script><script src="/gtag-init.js"></script><link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Gentium+Book+Plus:ital@0;1&family=Karla:wght@400;600;700&family=Noto+Serif+Devanagari:wght@400;600&family=Noto+Serif+Tamil:wght@400;600&family=Tiro+Devanagari+Sanskrit&display=swap"><link rel="stylesheet" href="/design-tokens.css"><link rel="stylesheet" href="/story-media.css"><link rel="stylesheet" href="/story-system.css"><link rel="stylesheet" href="/locale-edition-v2.css"><script type="application/ld+json">${JSON.stringify(structured)}</script><script src="/share.js" defer></script></head><body class="sk-story-page" data-story-id="${esc(source.id)}" data-history-story-id="${esc(source.id)}" data-story-version="${source.version}" data-locale="${esc(doc.locale)}"><div class="w"><header class="story-head"><a href="/"><span class="mark" aria-hidden="true"><svg xmlns="http://www.w3.org/2000/svg" viewBox="-14 -1 42 45" width="21" height="23" role="presentation"><defs><radialGradient id="skdiya" cx="50%" cy="62%" r="60%"><stop offset="0%" stop-color="#fff0c4"/><stop offset="60%" stop-color="#f0b458"/><stop offset="100%" stop-color="#e0873f"/></radialGradient></defs><path d="M7 0 C13 11 15 19 7 28 C-1 19 1 11 7 0 Z" fill="url(#skdiya)"/><ellipse cx="7" cy="21" rx="2.4" ry="5" fill="#fff6dd" opacity=".9"/><path d="M-13 32 Q7 47 27 32 Q7 38 -13 32 Z" fill="#a97c3a"/></svg></span><span><b>Sandhya Katha</b><i>संध्या कथा</i></span></a></header>${switcher(source.id,doc.locale)}<article class="story-article locale" lang="${policy.language}"><h1 class="story-title">${esc(doc.title)}</h1><p class="tease">${render(doc.tease,doc)}</p><p class="story-publine">${esc(policy.publishedBy)} <a href="/about/">Sandhya Katha</a>${modified?` · ${esc(policy.updatedLabel)} <time datetime="${esc(source.updated)}">${esc(modified)}</time>`:''}</p><div class="public-edition-note" data-reviewed-locale-edition="1"><b>${esc(policy.reviewedHeading)}</b><p>${esc(policy.reviewedBody)}</p></div><div class="attrib"><p><b>${esc(nativeSourceLine(source,doc.locale))}</b></p><details class="canonical-source"><summary>${esc(policy.canonicalSourceLabel)}</summary><p lang="en">${esc(source.source.work)} — ${esc(source.source.locus)}</p></details><p><b>${esc(policy.traditionLabel)}</b> ${render(doc.traditionNote,doc)}</p><p><b>${esc(policy.beforeLabel)}</b> ${render(doc.parentNote,doc)}</p></div><div class="meta"><span>${duration} ${esc(policy.minutes)}</span><span>${esc(policy.age)} ${source.audience.minAge}+</span>${sensitivity?`<span>${esc(sensitivity)}</span>`:''}<span>${esc(policy.canonicalStory)} v${source.version}</span></div>${hero?`<figure class="storyart"><div class="storyart-frame"><img src="${esc(hero)}" alt="${esc(doc.title)}" loading="eager" decoding="async"></div><figcaption>${esc(policy.reviewedIllustration)} · ${esc(policy.canonicalStory)} v${source.version}</figcaption></figure>`:''}${renditions}<section class="turn" data-close-question-source="${esc(encodeURIComponent(doc.close.question))}"><span class="eyebrow">${esc(policy.questionLabel)}</span><p>${render(doc.close.question,doc)}</p><p class="seed">${esc(policy.seedPrefix)} <b>${render(doc.close.seed,doc)}</b></p></section>${asks(doc,policy)}${related?`<section class="related-story"><span>${esc(policy.relatedStory)}</span><a href="${esc(related.href)}"><b>${esc(related.title)}</b></a></section>`:''}<section class="sharewrap"><p>${esc(policy.shareNote)}</p><button type="button" class="sharebtn" data-share='${sharePayload}'>${esc(policy.shareButton)}</button></section><div class="cta"><p>${esc(policy.tonightNote)}</p><a href="/?lang=${policy.language}">${esc(policy.tonightCta)}</a></div><footer class="story-footer"><a href="/s/${esc(source.id)}/">${esc(policy.englishSource)}</a> · <a href="/${policy.language}/">${esc(policy.label)}</a></footer></article></div></body></html>`;
}
function movedPreview(doc,source) {
  const p=LANG[doc.locale];
  const href=publicLocaleHref(source.id,doc.locale);
  const absolute=`${SITE}${href}`;
  return `<!doctype html><html lang="${p.language}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow,noarchive"><link rel="canonical" href="${esc(absolute)}"><title>${esc(doc.title)} · ${esc(p.label)}</title><link rel="stylesheet" href="/locale-edition-v2.css"><link rel="stylesheet" href="/locale-preview.css"></head><body style="background:#14101c"><main class="preview-moved"><p>Sandhya Katha</p><h1>${esc(doc.title)}</h1><p>${esc(p.moved)}</p><a href="${esc(href)}">${esc(p.movedCta)}</a></main></body></html>`;
}
function injectEnglish(source) {
  const path=join(DIST,'s',source.id,'index.html');
  if (!existsSync(path)) throw new Error(`${source.id}: English /s page missing before locale promotion`);
  let html=readFileSync(path,'utf8');
  if (!html.includes('</head>')) throw new Error(`${source.id}: English page has no </head>`);
  html=html.replace('</head>',`${alternates(source.id)}</head>`);
  const switchStart=html.indexOf('<nav class="locale-public-switch" data-locale-switch');
  const switchEnd=html.indexOf('</nav>',switchStart);
  if (switchStart<0||switchEnd<0) throw new Error(`${source.id}: English page has no language switch placeholder`);
  html=html.slice(0,switchStart)+switcher(source.id,'en')+html.slice(switchEnd+'</nav>'.length);
  writeFileSync(path,html);
}
function addSitemapUrls(urls) {
  const path=join(DIST,'sitemap.xml');
  if (!existsSync(path)) throw new Error('dist/sitemap.xml missing before public locale promotion');
  let xml=readFileSync(path,'utf8');
  const missing=[...new Set(urls)].filter(url=>!xml.includes(`<loc>${url}</loc>`));
  if (!missing.length) return;
  if (!xml.includes('</urlset>')) throw new Error('sitemap has no </urlset>');
  xml=xml.replace('</urlset>',`${missing.map(url=>`  <url><loc>${url}</loc></url>`).join('\n')}\n</urlset>`);
  writeFileSync(path,xml);
}

const shelfRows=new Map(landings.map(x=>[x.locale,[]]));
const sitemapUrls=landings.map(x=>`${SITE}${x.path}`);
const sources=new Map();
let rendered=0;

for (const pub of cfg.editions ?? []) {
  const policy=LANG[pub.locale];
  if (!policy) throw new Error(`${pub.locale}: no public locale presentation policy`);
  const doc=read(localePath(pub.locale,pub.storyId));
  const sourceText=readFileSync(join(ROOT,'content/stories',`${pub.storyId}.json`),'utf8');
  const source=JSON.parse(sourceText);
  const key=`${pub.locale}/${pub.storyId}`;
  if (doc.storyId!==pub.storyId||doc.locale!==pub.locale) throw new Error(`${key}: public allowlist identity mismatch`);
  if (source.id!==pub.storyId||source.status!=='published'||source.audience?.gated) throw new Error(`${key}: canonical story is not publicly eligible`);
  if (doc.sourceVersion!==source.version) throw new Error(`${key}: source version mismatch`);
  if (doc.sourceBlobSha1!==gitBlobSha1(sourceText)) throw new Error(`${key}: canonical source bytes changed; re-review required`);
  reviewApproved(doc,key,source);
  const lang=localeLanguage(pub.locale);
  const dir=join(DIST,'s',source.id,lang);
  mkdirSync(dir,{recursive:true});
  writeFileSync(join(dir,'index.html'),publicPage(doc,source));
  const previewDir=join(DIST,'preview',source.id,lang);
  mkdirSync(previewDir,{recursive:true});
  writeFileSync(join(previewDir,'index.html'),movedPreview(doc,source));
  const rows=shelfRows.get(pub.locale);
  if (!rows) throw new Error(`${pub.locale}: public landing missing`);
  rows.push(`<a class="locale-card" href="${esc(publicLocaleHref(source.id,pub.locale))}"><b>${esc(doc.title)}</b><span>${esc(source.source.work)} · ${esc(source.source.locus)} · ${esc(policy.age)} ${source.audience.minAge}+</span><p>${render(doc.tease,doc)}</p></a>`);
  sitemapUrls.push(`${SITE}${publicLocaleHref(source.id,pub.locale)}`);
  sources.set(source.id,source);
  rendered+=1;
}

for (const source of sources.values()) injectEnglish(source);

for (const landing of landings) {
  const p=LANG[landing.locale];
  const rows=shelfRows.get(landing.locale) ?? [];
  const dir=join(DIST,p.language);
  mkdirSync(dir,{recursive:true});
  writeFileSync(join(dir,'index.html'),`<!doctype html><html lang="${p.language}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><title>${esc(p.shelfHeading)} | Sandhya Katha</title><meta name="description" content="${esc(p.shelfIntro)}"><link rel="canonical" href="${SITE}${landing.path}">${shelfAlternates()}<script>location.replace('/shelf/?lang=${p.language}')</script><link rel="icon" href="/favicon.svg" type="image/svg+xml"><meta property="og:type" content="website"><meta property="og:site_name" content="Sandhya Katha"><meta property="og:title" content="${esc(p.shelfHeading)}"><meta property="og:description" content="${esc(p.shelfIntro)}"><meta property="og:url" content="${SITE}${landing.path}"><meta property="og:locale" content="${esc(p.ogLocale)}"><meta name="theme-color" content="#14101c"><link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Karla:wght@400;600;700&family=Noto+Serif+Devanagari:wght@400;600&family=Noto+Serif+Tamil:wght@400;600&family=Tiro+Devanagari+Sanskrit&display=swap"><link rel="stylesheet" href="/locale-preview.css"><link rel="stylesheet" href="/locale-edition-v2.css"></head><body><div class="w"><header class="sitehead"><a class="brand" href="/"><span><b>Sandhya Katha</b><small>Source-linked family stories</small></span></a><a class="englishlink" href="/shelf/">The shelf</a></header><section class="locale-shelf-head"><span class="eyebrow">${esc(p.label)} · ${rows.length} reviewed</span><h1>${esc(p.shelfHeading)}</h1><p>${esc(p.shelfIntro)}</p></section><a class="locale-tonight" href="/?lang=${p.language}"><b>${esc(p.tonightCta)}</b><span>${esc(p.tonightNote)}</span></a>${rows.join('\n')}<a class="locale-back" href="/shelf/">${esc(p.back)}</a></div></body></html>`);
}

addSitemapUrls(sitemapUrls);
console.log(`public locale editions: rendered ${rendered} story page(s) across ${landings.length} locale shelf(s)`);
