# sudo98

sudo98 is a static, RTL, Persian-first open-source catalog that prioritizes Iranian projects and verifies every install command and data point.

**sudo98** یک کاتالوگ متن‌باز، راست‌به‌چپ و فارسی‌محور از پروژه‌های متن‌باز ایرانی است. هدف آن ساختن یک مرجع سبک، سریع و قابل‌اعتماد برای پیدا کردن پروژه‌های ایرانی و فارسی است؛ با داده‌های واقعی و بدون آمار یا دستور نصب ساختگی.

## ویژگی‌ها

- **جست‌وجوی فوری فارسی** با MiniSearch و نرمال‌سازی متن فارسی (ي/ك، نیم‌فاصله و ارقام فارسی/عربی) و کنترل دامنهٔ «همه | پروژه‌ها | تگ‌ها».
- **پالت فرمان (Command Palette)** با `Ctrl+K` و پنج زبانهٔ «همه»، «پروژه‌ها»، «تگ‌ها»، «دسته‌ها» و «جایگزین‌ها».
- **فیلترهای سلسله‌مراتبی** بر پایهٔ `src/data/taxonomy.yml` همراه با شمار زندهٔ پروژه‌ها، چیپ‌های فیلتر فعال و فیلترهای سریع.
- **همگام‌سازی با URL**: جست‌وجو، دامنه، دسته‌ها، فیلترها، مرتب‌سازی و نمای شبکه‌ای/فهرستی در نشانی صفحه ذخیره می‌شوند.
- **نوارکنندهٔ قابل‌تغییر اندازه** (۲۳۴ تا ۵۰۰ پیکسل)، پین کردن و اخیرها، و کشوی موبایل.
- **صفحهٔ هر پروژه** در `/p/<slug>` همراه با دستورهای نصب واقعی، پروژه‌های مرتبط، داده‌های متادیتا و JSON-LD.
- **صفحه‌های تکمیلی**: `/tags`، `/sponsors`، `/roadmap` و `/submit`.
- **تم روشن/تاریک** با `Ctrl+Shift+L`؛ متغیرهای طراحی فقط در `src/styles/global.css` تعریف می‌شوند.
- **همگام‌سازی آمار گیت‌هاب** با `pnpm sync:stats` که فقط `src/data/stats.json` را می‌نویسد و هرگز فایل‌های YAML را تغییر نمی‌دهد.

> پروژه‌های فاز ۲ و ۳ (مودال تنظیمات، پریست‌های تم، مودال میان‌برها، داک کردن نوارکننده، نظرات Giscus، رأی‌گیری و API راست) هنوز ساخته نشده‌اند. فهرست آن‌ها در [`ROADMAP.md`](./ROADMAP.md) و `/roadmap` آمده است.

## پشتهٔ فناوری

- Astro (خروجی استاتیک) + Preact برای جزیره‌های تعاملی + TypeScript
- Tailwind CSS v4
- Content Collections + Zod (`src/content.config.ts`)
- MiniSearch برای جست‌وجوی سمت کاربر
- `pnpm` به‌عنوان مدیر بسته
- GitHub Pages و GitHub Actions برای میزبانی و CI

## توسعهٔ محلی

نیازمندی‌ها: Node.js با نسخهٔ `>=22.23.4` (طبق `engines.node` در `package.json`) و `pnpm`.

```bash
pnpm install
pnpm dev
```

دستورهای موجود:

```bash
pnpm dev             # اجرای سرور توسعه
pnpm build           # ساخت خروجی استاتیک در dist/
pnpm preview         # پیش‌نمایش خروجی ساخته‌شده
pnpm check:design    # بررسی قواعد سیستم طراحی
pnpm astro check     # بررسی نوع‌ها و خطاهای Astro
pnpm test            # اجرای تست‌ها با node --test
pnpm sync:stats      # دریافت آمار واقعی گیت‌هاب در src/data/stats.json
```

## متغیرهای محیطی

همهٔ متغیرهای عمومی با پیشوند `PUBLIC_` هستند. اگر مقداری تنظیم نشده باشد، پیوندهای وابسته به آن پنهان می‌شوند و هیچ نشانی ساختگی جایگزین نمی‌شود.

| متغیر | کاربرد |
|---|---|
| `PUBLIC_SITE_URL` | نشانی اصلی سایت برای canonical و JSON-LD. |
| `PUBLIC_BASE_PATH` | مسیر پایهٔ سایت (مثلاً `/sudo98`). در صورت خالی بودن، `BASE_PATH` هم بررسی می‌شود و پیش‌فرض `/` است. |
| `PUBLIC_REPO_URL` | نشانی مخزن گیت‌هاب برای پیوندهای مخزن، فرم ثبت پروژه و راهنمای مشارکت. |

می‌توانید این مقادیر را در فایل `.env` محلی قرار دهید. فایل‌های `.env*` در گیت نادیده گرفته می‌شوند (به‌جز `.env.example`).

## مشارکت و ثبت پروژه

دو راه برای افزودن پروژه وجود دارد:

1. **فرم ثبت در `/submit`**: فرم را پر کنید و از دکمهٔ ساخت Issue پیش‌پرشده استفاده کنید (فقط وقتی `PUBLIC_REPO_URL` تنظیم شده باشد).
2. **ارسال Pull Request**: قالب [`docs/project-template.yml`](./docs/project-template.yml) را به `src/content/projects/<slug>.yml` کپی کنید و فیلدها را با داده‌های قابل‌راستی‌آزمایی پر کنید.

قواعد کامل در [`CONTRIBUTING.md`](./CONTRIBUTING.md) آمده است. چند نکتهٔ مهم:

- فقط پروژه‌های ایرانی‌ساخت، با مشارکت‌کنندهٔ ایرانی یا با هدف خدمت به کاربران ایرانی پذیرفته می‌شوند؛ کاندیداهای تأییدنشده در [`docs/seed-candidates.md`](./docs/seed-candidates.md) ثبت می‌شوند.
- داده‌های نامعلوم (ستاره، نسخه، دستور نصب، مجوز و...) هرگز حدس زده نمی‌شوند و `unknown` می‌مانند.
- `src/data/stats.json` را دستی ویرایش نکنید؛ این فایل فقط با `pnpm sync:stats` ساخته می‌شود.
- پیش از ارسال تغییرات، `pnpm check:design && pnpm astro check && pnpm test && pnpm build` را اجرا کنید.

## استقرار روی GitHub Pages

پیکربندی CI در `.github/workflows/deploy.yml` قرار دارد و با هر push به شاخهٔ `main` یا اجرای دستی (`workflow_dispatch`) انجام می‌شود. گردش‌کار `.github/workflows/ci.yml` نیز روی هر `pull_request` دستورهای `pnpm check:design`، `pnpm astro check`، `pnpm test` و `pnpm build` را اجرا می‌کند.

1. مخزن باید **عمومی (Public)** باشد تا GitHub Pages در پلن رایگان فعال شود.
2. در مخزن به **Settings → Pages → Source** بروید و **GitHub Actions** را انتخاب کنید.
3. تغییرات را به شاخهٔ `main` push کنید یا از زبانهٔ Actions گردش‌کار «Deploy to GitHub Pages» را دستی اجرا کنید.
4. گردش‌کار پیش از ساخت، `pnpm check:design`، `pnpm astro check` و `pnpm test` را اجرا می‌کند و سپس با مقادیر `PUBLIC_SITE_URL`، `PUBLIC_BASE_PATH` و `PUBLIC_REPO_URL` خروجی `dist/` را روی Pages منتشر می‌کند.

برای به‌روزرسانی دوره‌ای آمار، گردش‌کار `.github/workflows/sync-stats.yml` به‌صورت هفتگی (و همچنین به‌صورت دستی) اجرا می‌شود و فقط در صورت تغییر واقعی و غیرخالی `src/data/stats.json` آن را commit و push می‌کند. اگر commit انجام شود، همان گردش‌کار با `gh workflow run deploy.yml` استقرار را اجرا می‌کند، چون push با `GITHUB_TOKEN` به‌تنهایی `deploy.yml` را فعال نمی‌کند.

## مجوز

- **کد:** کد این پروژه تحت [مجوز MIT](./LICENSE) با حق نشر «Copyright (c) 2026 sudo98 contributors» منتشر می‌شود.
- **داده‌ها:** داده‌های موجود در `src/content/projects` و `src/data` تحت [Creative Commons Attribution 4.0 International (CC BY 4.0)](https://creativecommons.org/licenses/by/4.0/) منتشر می‌شوند.
- **فونت‌ها:** فونت‌های `public/fonts` مجوز مستقل SIL Open Font License 1.1 دارند؛ جزئیات در [`public/fonts/README.md`](./public/fonts/README.md) آمده است.

## نقشهٔ راه

فاز ۱ (MVP) کامل شده و مجموعه‌ها، برچسب‌های قابل‌پین، اخیرها و صفحهٔ `/tags` نیز پیاده‌سازی شده‌اند. کارهای باقی‌مانده مانند نشانگرهای به‌روزرسانی، نظرات، رأی‌گیری و API راست در [`ROADMAP.md`](./ROADMAP.md) و صفحهٔ `/roadmap` آمده‌اند.
