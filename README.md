# sudo98

فهرست پروژه‌های متن‌باز ایرانی، به زبان فارسی.

اینجا پروژه‌هایی را می‌بینی که ایرانی‌ها ساخته‌اند، در ساختشان کمک کرده‌اند، یا به کار کاربر ایرانی می‌آیند.

**سایت:** https://ismailpuor05.github.io/sudo98/

> A Persian directory of open-source projects made by or for Iranians.

## چه کار می‌کند؟

- جستجوی فارسی (`Ctrl+K`)
- دسته‌بندی بر اساس کاربرد و سیستم‌عامل
- دستور نصب هر پروژه، با دکمه‌ی کپی
- «دنیای پنگوئن‌ها» برای لینوکس‌دوست‌ها و یک گوشه برای بازی
- سنجاق‌کردن پروژه‌ها و چیدن سایدبار به سلیقه‌ی خودت

## پروژه‌ات را اضافه کن

ساده‌ترین راه، صفحه‌ی [ثبت پروژه](https://ismailpuor05.github.io/sudo98/submit) است. اگر با گیت‌هاب راحتی، راهنمای [مشارکت](CONTRIBUTING.md) را ببین و Pull Request بده.

یک قانون داریم: **چیزی را حدس نمی‌زنیم.** دستور نصب، مجوز و بقیه‌ی اطلاعات باید از خود پروژه آمده باشد.

## اجرا روی کامپیوتر خودت

به Node.js (نسخه‌ی ۲۲٫۲۳ به بالا) و pnpm نیاز داری.

```bash
git clone https://github.com/ismailpuor05/sudo98.git
cd sudo98
pnpm install
pnpm dev
```

قبل از فرستادن تغییرات:

```bash
pnpm check:design && pnpm astro check && pnpm test && pnpm build
```

با Astro، Preact و TypeScript ساخته شده و روی GitHub Pages اجرا می‌شود.

## مجوز

- **کد:** [MIT](LICENSE)
- **اطلاعات پروژه‌ها:** [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)
- **متن‌های معرفی** که منبعشان زیر آن‌ها نوشته شده، مال نویسنده‌ی خودشان است و زیر این مجوز نیست.
- **فونت‌ها:** [SIL OFL 1.1](public/fonts/README.md)
