# Studio Service App

פורטל לקוחות ומעקב שעות בעברית (RTL) עבור סטודיו אוריה גנור / ULISSES DIGITAL LTD. מחליף את Toggl:
אדמינים מודדים זמן על משימות, לקוחות רוכשים חבילות שעות, רואים פרויקטים ומשימות ומתכתבים עם הסטודיו.
פרודקשן: https://service.uriyaganor.com

## קרא קודם

- `HANDOFF.md`: מקור האמת לארכיטקטורה, מודל הנתונים, פיצ'רים, מוסכמות ומלכודות. חובה לפני שינוי קוד.
  מעודכן עד 2026-07-27. מה שקרה אחריו מופיע למטה ב"סטטוס נוכחי".
- `README.md`: הקמה, משתני סביבה ופריסה.
- `docs/hour-packages-plan.md`: מסמך העיצוב של חבילות השעות (ledger). `HANDOFF.md` סעיף 4 עדיין מתאר את
  המודל הישן (`projects.total_hours_allocated`, עמודה שנמחקה). לחבילות שעות, המסמך הזה ו-`lib/packages.ts` קובעים.
- הזיכרון האוטומטי (`~/.claude/projects/C--Users-f5f5-code-studioservice/memory/`): מלכודות שנלמדו בעבודה.

## כללי עבודה (מחייבים)

- לענות בעברית, קצר.
- **דחיפה ל-`main` היא פריסה מיידית לפרודקשן.** אין staging. מסמכים, נכסים סטטיים וכלים: לדחוף חופשי אחרי
  `tsc`. קוד, לוגיקה או כל דבר שנוגע במסד: לבקש אישור מסם לפני דחיפה.
- **הסביבה המקומית מצביעה על מסד הפרודקשן.** כל פעולה ב-localhost נוגעת בנתוני לקוחות אמיתיים.
  `RESEND_API_KEY` ריק מקומית בכוונה ו-Stripe מקומי במצב test. לא לשנות אף אחד מהם בלי סיבה.
- **סם מריץ מיגרציות SQL ידנית** ב-Supabase SQL Editor. למסור SQL להדבקה, ולאמת בשאילתת בדיקה שהוא רץ.
  קריאה מהמסד מותרת (מפתח service-role ב-`.env.local`), הרצת מיגרציות לא.
- נתוני בדיקה: רק על הלקוח "אוריה בדיקה", פרויקט "בדיקות", ולמחוק בסיום.
- Claude לא מקליד סיסמאות. סם מתחבר בעצמו בחלונית הדפדפן. אדמין מופנה מ-`/portal` ל-`/admin` ולהפך, אז
  לציין איזה תפקיד נדרש.
- לעבוד רק מתוך הריפו הזה. עותק ישן ב-Google Drive נטוש.

## פקודות

```bash
npm run dev          # http://localhost:3000 (או preview_start עם "dev" מ-.claude/launch.json)
npx tsc --noEmit     # לפני כל קומיט
npm run build        # לשינויים גדולים. מ-Next 16 אפשר במקביל ל-dev (dev כותב ל-.next/dev)
git push origin main # GitHub Actions -> Cloudflare, כ-1 עד 2 דקות
gh run watch         # מעקב אחרי הפריסה
```

אין חבילת בדיקות אוטומטית. אימות נעשה ב-`tsc`, ב-build ובבדיקה בדפדפן.
אימות פריסה: `/api/version` מחזיר את ה-SHA שנדחף. נכסים סטטיים מתעדכנים כדקה אחריו, 404 קצר הוא צפוי.

## סטאק ומבנה

Next.js 16 (App Router, Turbopack) + React 19 + Server Actions, Tailwind, Supabase (Postgres, Auth, Storage, RLS),
Stripe (LIVE בפרודקשן), Resend (יוצא ונכנס), Cloudflare Workers דרך OpenNext.

- `app/`: מסכים (`admin/`, `portal/`), `actions/` (Server Actions), `api/` (webhooks, cron, version)
- `components/`, `lib/` (`supabase/`, `email/`, `packages.ts`), `supabase/migrations/`
- `workers/reconcile-cron/`: Worker נפרד שרץ כל דקה וקורא ל-`/api/cron/reconcile`
- מפת קבצים מלאה: `HANDOFF.md` סעיף 7

## סביבות

| סביבה | כתובת | מסד | מיילים | Stripe |
|-------|-------|-----|--------|--------|
| מקומית | http://localhost:3000 | פרודקשן (משותף) | כבוי (מפתח ריק) | test |
| פרודקשן | https://service.uriyaganor.com | פרודקשן | פעיל | LIVE |

אין אתר LocalWP ואין PHP בפרויקט הזה.

## החלטות שהתקבלו (מעבר ל-HANDOFF)

- חבילות שעות הן ישויות נפרדות (`project_packages`: queued / active / depleted), תור FIFO, מגבלה קשיחה,
  תפוגה לפי שעות בלבד. הצריכה נגזרת מ-`time_logs` ולא נשמרת כמונה. נספר כל הזמן הרשום, לא רק משימות שהושלמו.
- אכיפת המגבלה בשלוש שכבות: עצירה חיה בצד הלקוח, reconcile בכל start/pause/complete/טעינת עמוד פרויקט,
  ו-cron כל דקה כרשת ביטחון.
- טקסט המיילים החי נמצא בטבלת `email_templates` וגובר על ברירות המחדל בקוד. שינוי ניסוח דורש עדכון של
  שניהם. תגית `{tag}` לא מוכרת נשלחת ללקוח כמו שהיא, אז לבדוק תגיות אחרי כל שינוי בזרימת מייל.
- ה-service worker (`public/sw.js`) לא שומר שום cache, בכוונה. לא להוסיף caching.
- "תיעוד פנימי" במשימה גלוי לאדמינים בלבד. הלקוח לא רואה הערות.
- טבלת `message_reads` משמשת גם לקוחות (העמודה `admin_id` מחזיקה גם uid של לקוח).

## סטטוס נוכחי (2026-10-10)

`main` נקי, אין קומיטים שלא נדחפו, והפרודקשן רץ על `3e72113`. הענף `feature/hour-packages-ledger` מוזג
במלואו ואפשר למחוק אותו. כל המיגרציות ב-`supabase/migrations/` מיושמות (כולל `2026-08-03_email_log_ticket`).

מה נוסף אחרי העדכון האחרון של `HANDOFF.md`:

- 2026-07-24 עד 25: חבילות השעות עלו לפרודקשן (סכמה, `lib/packages.ts`, אכיפה, `PackagesPanel` באדמין,
  ממשק בפורטל, תבניות מייל, Worker ה-cron).
- 2026-07-28: תיקוני אבטחה במיילים (escape להודעות משתמש, allowlist ל-HTML שאדמין כותב), והודעה לפותח
  המשימה כשאדמין אחר עונה בשרשור.
- 2026-08-03: שורות נושא במיילים נוקבות בשם המשימה, ולוג המיילים מציג שעת שליחה ומשימה מקושרת.
- 2026-09-10: תוקן באג שבגללו הלקוח לא קיבל מייל כשהחבילה נגמרה. מייל הדלדול מציג רק משימות של אותה
  חבילה. הודעת 50% נבדקת גם ב-reconcile. `/api/cron/reconcile` מחזיר 503 כש-`CRON_SECRET` חסר ו-401 כשהוא
  שגוי. Workers Logs מופעל בקונפיג של ה-cron. בפורטל: רכיב `PackageStatus` אחד, והודעת "אין חבילת שעות
  בתוקף" עם קישור לרכישה בטופס משימה חדשה.

משימות פתוחות: אין באגים ידועים ואין דבר שממתין לסם. רעיונות שנדחו ולא התבקשו (`HANDOFF.md` סעיף 8):
קיבוץ תיבת ההודעות לפי לקוח, סינון טבלת המשימות לפי לקוח, התראות push, כפתור התקנה בתוך האפליקציה.
`HANDOFF.md` עצמו לא עודכן מאז 2026-07-27 (סעיפים 4, 5 ו-8 לא מכסים את חבילות השעות).

## תלויות חיצוניות

אין בקובץ הזה ערכי מפתחות, רק שמות ומיקומים.

### שירותים ומשתני סביבה

| שירות | מה הוא עושה | משתנים | איפה מוגדר |
|-------|-------------|--------|-------------|
| Supabase | מסד, Auth, Storage, Realtime | `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY` | `.env.local`. הציבוריים גם ב-`.github/workflows/deploy.yml`, service-role כ-Worker secret |
| Stripe | רכישת חבילות, webhook ב-`/api/stripe/webhook` | `STRIPE_SECRET_KEY`, `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY`, `STRIPE_WEBHOOK_SECRET` | `.env.local` (test). LIVE: publishable ב-`deploy.yml`, השאר Worker secrets |
| Resend | מייל יוצא, נכנס וסטטוס מסירה. החשבון משותף עם פרויקטים אחרים, לסנן לפי `service.uriyaganor.com` | `RESEND_API_KEY`, `RESEND_WEBHOOK_SECRET`, `INBOUND_WEBHOOK_TOKEN` | Worker secrets. ב-`.env.local` ריקים בכוונה |
| Cloudflare Workers | אירוח האפליקציה (`studioservice`) וה-cron (`studioservice-reconcile-cron`), DNS ו-SSL | `CLOUDFLARE_API_TOKEN` (GitHub secret), `CLOUDFLARE_ACCOUNT_ID` (ב-`deploy.yml`) | `wrangler.jsonc`, `workers/reconcile-cron/wrangler.jsonc` |
| Cron reconcile | מגן על `/api/cron/reconcile` | `CRON_SECRET` (אותו ערך בשני ה-Workers), `RECONCILE_URL` | לוח הבקרה של Cloudflare / `wrangler secret put`. לא קיים ב-`.env.local` |
| GitHub | ריפו `uriyagan/studioservice`, Actions מפרסם בכל push ל-`main` | אין | `.github/workflows/deploy.yml`. `gh` מחובר מקומית (keyring) עם `uriyagan` (פעיל) ו-`sam-uriya` |
| Google Fonts | הגופן Google Sans דרך CDN | אין | `app/layout.tsx` |
| build | מזהה גרסה לבאנר "גרסה חדשה" | `NEXT_PUBLIC_BUILD_ID` | נקבע ל-`github.sha` ב-`deploy.yml` |

### Claude Code

| רכיב | מה הוא עושה | איפה מוגדר | תלוי בחשבון Claude? |
|------|-------------|-------------|---------------------|
| שרתי MCP של הפרויקט | אין. אין `.mcp.json` ואין שרת MCP שהפרויקט נשען עליו | | לא |
| חלונית הדפדפן המובנית | אימות בדפדפן מול localhost והפרודקשן | מובנה באפליקציית הדסקטופ | לא, אבל התחברויות לאתר עלולות להתאפס |
| שרת dev | `preview_start` עם השם `dev` | `.claude/launch.json` | לא |
| הרשאות | allowlist קצר (`git`, `gh`, `npm`) | `.claude/settings.local.json` (לא ב-git) | לא |
| הוראות גלובליות | שפה, DRY, בלי אימוג'י ובלי em-dash, אין PHP | `~/.claude/CLAUDE.md` | לא |
| זיכרון אוטומטי | 7 קבצי מלכודות של הפרויקט | `~/.claude/projects/C--Users-f5f5-code-studioservice/memory/` | לא (לפי נתיב בדיסק) |
| פלאגין `ponytail` | מצב "הפתרון המינימלי", כולל hook של SessionStart | `~/.claude/settings.json` (`enabledPlugins`), `~/.claude/plugins/` | מקומי, אבל מדיניות Team עלולה לחסום marketplace חיצוני |
| סקיל `thoughtful-ux` | כללי ה-UX של סם, חל על כל עבודת ממשק | `~/.claude/skills/` | לא |
| סקיל `frontend-design` | הכוונה עיצובית לממשק חדש | `~/.claude/skills/` | לא |
| hooks של הפרויקט | אין | | |
| משימות מתוזמנות של Claude | אין לפרויקט הזה. התזמון היחיד הוא ה-cron ב-Cloudflare | | |
| מחברי claude.ai (Canva, Google Drive, Claude Docs) ו-10 שרתי MCP של אתרי WordPress | קיימים בסשן אבל הפרויקט לא משתמש בהם | חשבון claude.ai / `%APPDATA%\Claude\claude_desktop_config.json` | המחברים כן, שרתי ה-WordPress לא |

`wrangler` לא מחובר מקומית (נבדק 2026-10-10). זה תקין: הפריסה עוברת דרך GitHub Actions. `wrangler login`
נדרש רק לפריסת חירום ידנית או ל-`wrangler secret put`.

## בדיקה אחרי החלפת חשבון

בתחילת הסשן הראשון אחרי המעבר לחשבון Team: לקרוא את הקובץ הזה, להריץ את הבדיקות לפי הסדר, ולבקש מסם
במדויק כל חיבור, הרשאה או פרט שחסר, אחד אחרי השני (לא רשימה אחת, ולא להמשיך לפריט הבא לפני שהקודם נסגר).
כל הבדיקות לקריאה בלבד. לא לדחוף, לא לכתוב למסד ולא לשלוח מייל כחלק מהבדיקה. כשהכול עובר, למחוק את הסעיף הזה.

1. **הקשר נטען:** `HANDOFF.md` קריא, ו-`MEMORY.md` של הזיכרון האוטומטי מופיע בהקשר עם 7 רשומות. אם לא,
   לבדוק שהתיקייה `~/.claude/projects/C--Users-f5f5-code-studioservice/memory/` קיימת.
2. **הוראות גלובליות:** `~/.claude/CLAUDE.md` נטען (מענה בעברית, בלי em-dash).
3. **פלאגין וסקילים:** `ponytail` פעיל (הודעת SessionStart), והסקילים `thoughtful-ux` ו-`frontend-design`
   ברשימה. אם `ponytail` חסר, לשאול את סם אם מדיניות הארגון חוסמת אותו ואם להמשיך בלעדיו.
4. **Git ו-GitHub:** `git status` נקי, `git fetch` עובד, `gh auth status` מראה את `uriyagan` כפעיל,
   `gh run list -L 3` מחזיר ריצות.
5. **פרודקשן:** `curl https://service.uriyaganor.com/api/version` מחזיר SHA שתואם ל-`git rev-parse origin/main`.
6. **סביבה מקומית:** ב-`.env.local` קיימים 10 שמות המשתנים מ-`.env.local.example`, `RESEND_API_KEY` ריק,
   ו-`STRIPE_SECRET_KEY` מתחיל ב-`sk_test`. לבדוק שמות ותחיליות בלבד, לא להדפיס ערכים.
7. **קריאה מהמסד:** GET ל-`/rest/v1/project_packages?select=id&limit=1` עם מפתח ה-service-role מחזיר 200.
8. **טיפוסים:** `npx tsc --noEmit` עובר.
9. **שרת dev ודפדפן:** `preview_start` עם `dev` עולה על פורט 3000 ועמוד `/login` נטען בלי שגיאות בקונסול.
   אם נדרשת התחברות, לבקש מסם להתחבר בחלונית ולציין אם כאדמין או כלקוח הבדיקה "אוריה בדיקה".
10. **הרשאות:** אם מופיעות בקשות אישור על פקודות שעברו קודם בשקט, לבדוק ש-`.claude/settings.local.json`
    עדיין במקום, ולשאול את סם אם מצב ההרשאות של הארגון שונה.
11. **cron:** `curl -X POST https://service.uriyaganor.com/api/cron/reconcile` בלי כותרת מחזיר 401. תשובת 503
    אומרת ש-`CRON_SECRET` חסר ב-Worker הראשי, ואז לדווח לסם.

לא עוברים עם החשבון, ולבקש מסם רק אם באמת נדרשים: היסטוריית השיחות הקודמות, artifacts שפורסמו מהחשבון
האישי, ומחברי claude.ai (Canva, Google Drive). הפרויקט הזה לא תלוי באף אחד מהם.
