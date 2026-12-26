# EstateOS V2 — separate test copy

Original `estateos-practice` and `crm` directories remain unchanged. V2 defaults to device mode and uses its own local storage and cache namespaces. No existing production data is copied or modified. No live deployment has been changed.

## Test on this laptop
Run `node preview.mjs`, open http://127.0.0.1:4182. Use device mode. Press Quick call, paste a Krisha listing URL, enter the manually revealed owner phone, select or type the complex, and optionally add notes and a follow-up. Press Yes to save linked records in one operation, or No to skip without saving. Preview does not use the cloud backend. Use only fictional test data at first.

Run `node test-quick-call.mjs` to test the shared record logic.

## Directory
1,008 distinct normalized names after the second expansion (703 added). The new names come from the residential_complex column of the publicly shared March 2026 dataset by Turarr, https://github.com/Turarr/Krisha.kz-Astana-Real-Estate-Dataset, plus the KHC and GBG public project lists. It is a working directory of names seen in listings, not an official complete registry; spelling and phases can differ. Obvious non-name labels and known aliases were removed or mapped. Sources: your existing Astana property vault, BI Group (https://bi.group/ru/special/kvartiry-v-astane and https://bi.group/ru/landing/nexpo-union), Krisha public new buildings search (https://krisha.kz/complex/search/astana/), Astana business portal (https://www.astana2050.kz/ru/zhilye-kompleksy-astany), Metry public list (https://metry.kz/zhilye-kompleksy/type/43/?view=LIST), BELES (https://belesholding.kz/projects), DOM (https://dom.kz/estates), registry-derived lists (https://developers.kz/market/astana-gotovye-novostroyki), Expertika (https://expertika.kz/novostroyki/) and Alau (https://alau.online/complexes).
Only names used, no prices or private owner data. Starter directory, not an exhaustive official registry; variants/phases may require later reconciliation. Add missing names from the directory or type them while saving a property.

## Cloud
The existing Vercel architecture is retained, with new `/api/quick-call` transaction and an isolated `estateos-v2.sqlite` blob key and cookie name. Do not deploy on the existing V1 production URL. Cloud can be deployed as an isolated preview of the existing Vercel project. It uses a separate private SQLite blob and cookie; first initialization may reuse the two founder sign-in hashes from the existing practice blob, read-only, without copying records or sessions. Preview access follows Vercel project protection. The shared record logic has tests.

Krisha owner phone numbers remain manually revealed and entered; no automated extraction, bulk downloads or website access bypass. An owner saying yes does not establish publication permission; the new property defaults to pending permission.
