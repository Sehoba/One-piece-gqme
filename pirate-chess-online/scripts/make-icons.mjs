import sharp from 'sharp';
import { mkdir } from 'node:fs/promises';

await mkdir('assets', { recursive: true });

// Alle Illustrationen werden eigens als SVG erzeugt – keine externen Anime-/Schachgrafiken.
const art = `<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="0 0 1024 1024">
  <defs>
    <linearGradient id="sea" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#1f405a"/><stop offset="1" stop-color="#0a172a"/></linearGradient>
    <linearGradient id="gold" x1="0" x2="1" y1="0" y2="1"><stop stop-color="#ffe5a0"/><stop offset="1" stop-color="#cf8a3c"/></linearGradient>
  </defs>
  <rect width="1024" height="1024" rx="200" fill="url(#sea)"/>
  <circle cx="512" cy="512" r="386" fill="none" stroke="url(#gold)" stroke-width="19"/>
  <circle cx="512" cy="512" r="351" fill="none" stroke="#af783f" stroke-width="4" stroke-dasharray="17 20"/>
  <circle cx="512" cy="390" r="152" fill="#e6a957" opacity=".16"/>
  <path d="M300 358q212-265 424 0" fill="none" stroke="#dfb76d" stroke-width="18"/>
  <path d="M314 356h396l-56 106H368z" fill="#e5b55d" stroke="#8e542d" stroke-width="13"/>
  <path d="M270 467q242 83 484 0" fill="none" stroke="#ecd08b" stroke-width="24" stroke-linecap="round"/>
  <path d="M440 503l-96 109 64 108h208l64-108-96-109" fill="#f4dfb6" stroke="#c8894d" stroke-width="18" stroke-linejoin="round"/>
  <rect x="464" y="505" width="97" height="205" rx="15" fill="#bb4e42"/>
  <circle cx="432" cy="603" r="30" fill="#17283d"/><circle cx="592" cy="603" r="30" fill="#17283d"/>
  <path d="M477 657h70l-35 42z" fill="#162438"/>
  <path d="M295 749q217-86 434 0" fill="none" stroke="#f1ce7d" stroke-width="13" stroke-linecap="round"/>
  <path d="M388 770l-45 54m291-54 45 54" stroke="#e9c27a" stroke-width="22" stroke-linecap="round"/>
</svg>`;

await sharp(Buffer.from(art)).resize(1024, 1024).png().toFile('assets/icon-only.png');

const splash = `<svg xmlns="http://www.w3.org/2000/svg" width="2732" height="2732" viewBox="0 0 2732 2732">
  <rect width="2732" height="2732" fill="#0e2035"/>
  <circle cx="1366" cy="1366" r="610" fill="#21384e"/>
  <image href="data:image/svg+xml;base64,${Buffer.from(art).toString('base64')}" x="810" y="810" width="1112" height="1112"/>
</svg>`;
await sharp(Buffer.from(splash)).png().toFile('assets/splash.png');
console.log('Android-Icon und Startbild erzeugt.');
