# Osmanov Lyrics — PWA

Bu qovluq **Apple Music Fluid Mesh Player - Osmanov Lyrics** səhifəsini lokal **PWA (Progressive Web App)** kimi işlətmək və Chrome/Edge-də tətbiq kimi quraşdırmaq üçün hazırlanıb.

## Necə işə salmaq və tətbiq kimi quraşdırmaq olar?

1. `start-app.bat` faylına iki dəfə klikləyin.
   - Lokal server (`http://localhost:4173/`) avtomatik işə düşəcək və brauzerdə açılacaq.
   - Eyni Wi-Fi şəbəkəsindəki digər cihazlar (telefon/noutbuk) üçün pəncərədə göstərilən `http://192.168.x.x:4173/` ünvanı çıxacaq.
2. Öz kompüterinizdə sağ yuxarıda görünən **`Tətbiqi Quraşdır`** düyməsinə və ya ünvan sətrindəki **Install / Quraşdır** ikonuna klikləyin.
3. Quraşdırıldıqdan sonra proqram ayrıca pəncərədə (brauzer çərçivəsiz) açılacaq və oflayn işləyəcək.

> Qeyd: Eyni Wi-Fi-dakı digər cihazlarda pleyer brauzerdə tam işləyir və ana ekrana qısayol kimi əlavə oluna bilir. **Tam PWA + oflayn rejim** (Android Chrome & iOS Safari) üçün brauzer qaydalarına görə **`HTTPS`** ünvan tələb olunur. Telefon qoşulmazsa, Windows Firewall-da Node.js üçün **Private network** icazəsini verin.

## Android və iOS-da quraşdırma
- **iPhone / iPad (Safari):** Səhifəni açın → **📲 Tətbiqi Quraşdır** düyməsinə toxunub təlimata baxın (Paylaş `↑` → **Ana Ekrana Əlavə Et**).
- **Android (Chrome / Edge):** **📲 Tətbiqi Quraşdır** düyməsinə toxunun (və ya `⋮` menyusu → **Tətbiqi quraşdır / Ana ekrana əlavə et**).

## Fayllar

- `index.html` — Əsas pleyer (PWA meta teqləri, oflayn default cover SVG, quraşdırma düyməsi və Service Worker qeydiyyatı əlavə edilib).
- `manifest.json` — Web App Manifest (`standalone` görünüş, ad, rənglər, ikonlar).
- `sw.js` — Oflayn keşləmə üçün Service Worker.
- `icons/` — `192x192`, `512x512`, `maskable 512x512`, `apple-touch-icon` və `icon.svg`.
- `server.mjs` — Sıfır asılılıqlı Node.js lokal serveri (`http://localhost:4173`).
- `start-app.bat` — Bir kliklə işə salma faylı.
