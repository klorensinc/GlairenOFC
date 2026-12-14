# Glairen

**Glairen** — sıfır büdcəli, açıq qaynaqlı və modulyar süni intellekt (AI) ekosistemidir. Layihə ödənişli abunəliklərdən asılı olmadan, pulsuz/açıq qaynaqlı API provayderlərini, ağıllı model yönləndirməsini (`Smart Model Router 2.0`), səs/media körpüsünü (`Voice & Media Studio`) və `Termux` üzərindən lokal icra imkanlarını vahid `Command Center` panelində birləşdirir.

## Əsas Komponentlər

* **Command Center (`public/`):** Çat, model seçimi, API idarəetməsi, səs/media modulu və lokal körpü təlimatlarını birləşdirən idarəetmə interfeysi.
* **Smart Model Router 2.0 (`src/router.js`):** Aktiv provayderlər və modellər arasında prioritet və ehtiyat (`fallback`) zənciri üzrə sorğuları yönləndirir, limit (`429`) və ya xəta zamanı növbəti uyğun modelə keçir.
* **Tools, Skills & Plugins (`src/tools.js`):** Bazada qeydiyyatdan keçmiş plaginləri funksiya çağırışı (`tool_calls`) sxeminə çevirir və təyin olunmuş xarici/lokal endpointlər üzərindən icra edir.
* **Voice & Media Studio (`src/voice_media.js`):** Səs (TTS/STT) və media sorğularını cihazı yormadan xarici və ya lokal açıq qaynaqlı servislərə yönləndirir.
* **Cloudflare Workers + D1 (`src/index.js`, `schema.sql`, `wrangler.toml`):** API qapısı, sorğu emalı və SQLite əsaslı verilənlər bazası strukturu.

## Fayl Strukturu

```text
glairen/
├── README.md
├── wrangler.toml
├── schema.sql
├── src/
│   ├── index.js
│   ├── router.js
│   ├── tools.js
│   └── voice_media.js
└── public/
    ├── index.html
    ├── style.css
    └── app.js
```

## Quraşdırma və İşə Salma

1. **D1 verilənlər bazasını yaradın:**
   ```bash
   npx wrangler d1 create glairen_db
   ```
   Alınan `database_id` dəyərini `wrangler.toml` faylında `DB` binding hissəsinə yazın.

2. **Cədvəlləri bazaya tətbiq edin:**
   ```bash
   npx wrangler d1 execute glairen_db --remote --file=./schema.sql
   ```

3. **Loqonu əlavə edin və Worker-i yayımlayın:**
   Mövcud loqo faylınızı `public/` qovluğuna yerləşdirin (standart ad: `logo.png`), sonra:
   ```bash
   npx wrangler deploy
   ```

4. **Pulsuz provayderləri və alətləri qoşun:**
   Açılan paneldə **API & Router 2.0** bölməsindən pulsuz/açıq qaynaqlı endpointlərinizi, model adlarını (`model_slug`) və istəsəniz `cloudflared` tuneli vasitəsilə `Termux` lokal servis ünvanlarını əlavə edin.
