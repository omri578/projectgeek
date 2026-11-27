// תוכן התחלתי לדמו. כל מה שנשמר בממשק הניהול נכתב ל-localStorage של הדפדפן.
// בשלב Azure התוכן הזה יעבור למסד נתונים אמיתי + Blob Storage לקבצים.
(function () {
  const H = 3600 * 1000;
  const now = Date.now();

  window.CATEGORIES = {
    ai:       { name: 'בינה מלאכותית', k: '#5b4dff', c1: '#6a5cff', c2: '#00c2ff', glyph: 'AI' },
    cyber:    { name: 'סייבר', k: '#00a878',          c1: '#05261c', c2: '#00c98a', glyph: '#' },
    startups: { name: 'סטארטאפים', k: '#ff5a36',      c1: '#ff5a36', c2: '#ffb347', glyph: '↗' },
    gadgets:  { name: 'גאדג׳טים', k: '#e0246d',       c1: '#ff2e7e', c2: '#7a3dff', glyph: '◉' },
    dev:      { name: 'פיתוח', k: '#2f6bff',          c1: '#12224a', c2: '#2f6bff', glyph: '</>' },
    space:    { name: 'חלל ומדע', k: '#6a56e6',       c1: '#07081f', c2: '#5a46d6', glyph: '✦' }
  };

  window.SEED = {
    settings: {
      tagline: 'חדשות טכנולוגיה, קוד ופרויקטים – בלי באזוורדס',
      ticker: true
    },
    about: {
      name: 'עומרי',
      role: 'מפתח, חוקר טכנולוגיה ובונה דברים',
      avatar: null,
      bio: '<p>היי, אני עומרי. ב-Project Geek אני כותב על מה שקורה בעולם הטכנולוגיה – בינה מלאכותית, סייבר, סטארטאפים וגאדג׳טים – ומשתף את הפרויקטים שאני בונה בדרך.</p><p>האתר הזה הוא גם יומן פיתוח פתוח: כל פרויקט מגיע עם קוד, קבצים והסבר מה למדתי ממנו.</p>',
      skills: ['JavaScript', 'Python', 'React', 'Node.js', 'Azure', 'Docker', 'AI / LLMs', 'Linux'],
      links: { github: 'https://github.com/', linkedin: 'https://linkedin.com/', email: 'hello@project-geek.dev' },
      timeline: [
        { year: '2026', title: 'השקת Project Geek', text: 'אתר החדשות והפרויקטים שלי עולה לאוויר.' },
        { year: '2025', title: 'פרויקטי AI', text: 'בניית כלים מבוססי מודלי שפה ואוטומציות.' },
        { year: '2023', title: 'התחלתי לפתח', text: 'שורת הקוד הראשונה – ומשם זה רק התדרדר 🙂' }
      ]
    },
    articles: [
      {
        id: 'a1', category: 'ai', featured: true, status: 'published', views: 1842,
        title: 'מודלי השפה הקטנים מגיעים לטלפון: למה זה משנה הכל',
        subtitle: 'מודלים שרצים מקומית על המכשיר מבטיחים פרטיות, מהירות ועבודה בלי אינטרנט. בדקנו מה הם כבר יודעים לעשות היום',
        author: 'עומרי', date: now - 2 * H, cover: null, tags: ['LLM', 'מובייל', 'פרטיות'],
        body: '<p>בשנה האחרונה ראינו מעבר ברור: במקום לשלוח כל בקשה לענן, יותר ויותר יכולות AI רצות ישירות על המכשיר. מודלים קטנים ומכווצים מצליחים לסכם טקסטים, לתמלל הקלטות ולהציע תשובות – בלי שהמידע יוצא מהטלפון.</p><h2>מה מרוויחים?</h2><p>שלושה דברים עיקריים: <strong>פרטיות</strong> – המידע נשאר אצלכם; <strong>מהירות</strong> – אין המתנה לשרת; ו<strong>זמינות</strong> – זה עובד גם בטיסה.</p><blockquote>המודל הכי טוב הוא לא תמיד הכי גדול – אלא זה שנמצא הכי קרוב למשתמש.</blockquote><h2>ומה החסרונות?</h2><p>מודל קטן עדיין מוגבל בהבנה מורכבת ובידע עולם. לכן רוב המערכות יעבדו בגישה היברידית: משימות פשוטות על המכשיר, משימות כבדות בענן.</p>'
      },
      {
        id: 'a2', category: 'cyber', featured: true, status: 'published', views: 1210,
        title: 'מתקפות פישינג מבוססות AI: איך מזהים מייל מזויף ב-2026',
        subtitle: 'הניסוח מושלם, הלוגו נכון והשולח נראה אמין. אלה הסימנים שעדיין מסגירים את התוקפים',
        author: 'עומרי', date: now - 5 * H, cover: null, tags: ['פישינג', 'אבטחה'],
        body: '<p>פעם היה קל לזהות מייל פישינג לפי שגיאות כתיב. היום כלי AI כותבים הודעות מושלמות בכל שפה. אז על מה כן מסתכלים?</p><h2>הסימנים שנשארו</h2><ul><li>דחיפות מלאכותית – "החשבון ייחסם תוך שעה".</li><li>דומיין שונה במעט מהמקורי.</li><li>בקשה לפעולה חריגה – העברת כסף, קוד אימות, הורדת קובץ.</li></ul><p>הכלל הכי פשוט נשאר הכי יעיל: אם משהו מרגיש לא בסדר – פונים לגורם דרך ערוץ אחר.</p>'
      },
      {
        id: 'a3', category: 'startups', featured: true, status: 'published', views: 960,
        title: 'אקוסיסטם הסטארטאפים הישראלי: לאן הולך הכסף השנה',
        subtitle: 'תשתיות AI, סייבר וכלים למפתחים מובילים את גיוסי ההון. סקירה של המגמות',
        author: 'עומרי', date: now - 9 * H, cover: null, tags: ['הון סיכון', 'ישראל'],
        body: '<p>משקיעים ממשיכים להמר על חברות שבונות את "האתים והמכושים" של עולם ה-AI: תשתיות, אבטחת מודלים וכלים לניהול נתונים.</p><h2>שלוש מגמות</h2><p>חברות קטנות יותר עם צוותים רזים, מעבר מהירה להכנסות, ויותר חברות שנולדות גלובליות מהיום הראשון.</p>'
      },
      {
        id: 'a4', category: 'gadgets', featured: false, status: 'published', views: 730,
        title: 'משקפיים חכמים: האם הפעם זה באמת יתפוס?',
        subtitle: 'מסכים זעירים, מצלמה ועוזר קולי – הדור החדש נראה כמו משקפיים רגילים',
        author: 'עומרי', date: now - 20 * H, cover: null, tags: ['Wearables', 'AR'],
        body: '<p>אחרי כמה ניסיונות שנכשלו, יצרנים חוזרים לקטגוריית המשקפיים החכמים – והפעם הם קלים, אופנתיים ומחוברים לעוזר AI.</p><p>השאלה הגדולה נשארת פרטיות: מצלמה על הפנים של כל אחד ברחוב מעוררת לא מעט שאלות.</p>'
      },
      {
        id: 'a5', category: 'dev', featured: false, status: 'published', views: 655,
        title: 'מדריך: לפרוס אתר סטטי ל-Azure בעשר דקות',
        subtitle: 'Static Web Apps, דומיין מותאם ו-HTTPS בחינם – צעד אחר צעד',
        author: 'עומרי', date: now - 28 * H, cover: null, tags: ['Azure', 'DevOps', 'מדריך'],
        body: '<p>Azure Static Web Apps מאפשר לפרוס אתר ישירות מ-GitHub, עם תעודת SSL ו-CDN מובנים.</p><h2>השלבים</h2><ol><li>יוצרים ריפו ב-GitHub.</li><li>יוצרים משאב Static Web App בפורטל.</li><li>מחברים את הריפו – וה-Workflow נוצר אוטומטית.</li></ol><pre>az staticwebapp create --name project-geek --source .</pre><p>כל push ל-main מעלה גרסה חדשה לאוויר.</p>'
      },
      {
        id: 'a6', category: 'space', featured: false, status: 'published', views: 540,
        title: 'הטלסקופ שמצא אטמוספרה סביב כוכב לכת רחוק',
        subtitle: 'ניתוח ספקטרלי חושף סימנים למים ופחמן דו-חמצני – אבל זה עוד לא אומר חיים',
        author: 'עומרי', date: now - 40 * H, cover: null, tags: ['אסטרונומיה'],
        body: '<p>בעזרת ניתוח האור שעובר דרך האטמוספרה של כוכב לכת, מדענים יכולים לזהות אילו מולקולות נמצאות בה.</p><p>זה צעד חשוב, אבל הדרך לזיהוי חיים עוד ארוכה.</p>'
      },
      {
        id: 'a7', category: 'ai', featured: false, status: 'published', views: 488,
        title: 'סוכני AI בעבודה: חמישה שימושים שכבר חוסכים שעות',
        subtitle: 'מסיכום פגישות ועד כתיבת קוד – איפה סוכנים באמת עוזרים, ואיפה עדיף לוותר',
        author: 'עומרי', date: now - 52 * H, cover: null, tags: ['Agents', 'פרודקטיביות'],
        body: '<p>סוכני AI כבר לא רק עונים על שאלות – הם מבצעים משימות: פותחים קבצים, מריצים פקודות ומחזירים תוצאה.</p><p>הטריק הוא לתת להם משימות מוגדרות היטב, ולבדוק את התוצאה.</p>'
      },
      {
        id: 'a8', category: 'cyber', featured: false, status: 'published', views: 402,
        title: 'Passkeys במקום סיסמאות: המדריך המלא',
        subtitle: 'למה מפתחות גישה בטוחים יותר, ואיך מפעילים אותם בחשבונות שלכם',
        author: 'עומרי', date: now - 70 * H, cover: null, tags: ['סיסמאות', 'אבטחה'],
        body: '<p>Passkeys מחליפים סיסמה במפתח קריפטוגרפי שנשמר במכשיר. אין מה לגנוב בפישינג ואין סיסמה לשכוח.</p>'
      },
      {
        id: 'a9', category: 'gadgets', featured: false, status: 'draft', views: 0,
        title: 'טיוטה: סקירת אוזניות חדשות',
        subtitle: 'כתבה בעבודה',
        author: 'עומרי', date: now - 1 * H, cover: null, tags: [],
        body: '<p>טיוטה…</p>'
      }
    ],
    projects: [
      {
        id: 'p1', title: 'GeekBot', status: 'live', featured: true, palette: ['#6a5cff', '#00c2ff'],
        short: 'בוט טלגרם שמסכם חדשות טכנולוגיה בעברית כל בוקר בעזרת מודל שפה.',
        body: '<p>GeekBot סורק מקורות חדשות, מסנן כפילויות ומסכם את הכתבות החשובות לפסקה אחת בעברית. נבנה ב-Python עם תזמון יומי.</p><h2>מה למדתי</h2><p>עבודה עם APIs, ניהול עלויות של מודלי שפה וכתיבת פרומפטים יציבים.</p>',
        stack: ['Python', 'Telegram API', 'LLM', 'Azure Functions'],
        github: 'https://github.com/', demo: '', cover: null, files: [], date: now - 10 * 24 * H
      },
      {
        id: 'p2', title: 'HomeLab Dashboard', status: 'wip', featured: false, palette: ['#05261c', '#00c98a'],
        short: 'דשבורד ביתי שמציג מצב שרתים, רשת וצריכת חשמל בזמן אמת.',
        body: '<p>פרויקט שמרכז את כל המידע מהשרתים בבית למסך אחד, עם התראות כשמשהו נופל.</p>',
        stack: ['React', 'Node.js', 'Docker', 'Grafana'],
        github: 'https://github.com/', demo: '', cover: null, files: [], date: now - 25 * 24 * H
      },
      {
        id: 'p3', title: 'Project Geek', status: 'live', featured: false, palette: ['#ff5a36', '#ffb347'],
        short: 'האתר הזה – מערכת חדשות ופרויקטים עם ממשק ניהול מלא.',
        body: '<p>אתר חדשות טכנולוגיה עם ממשק ניהול לכתיבת כתבות, העלאת קבצים וניהול פרויקטים. מיועד לפריסה ב-Azure.</p>',
        stack: ['HTML', 'CSS', 'JavaScript', 'Azure'],
        github: 'https://github.com/', demo: '', cover: null, files: [], date: now - 3 * 24 * H
      },
      {
        id: 'p4', title: 'PixelSort', status: 'done', featured: false, palette: ['#ff2e7e', '#7a3dff'],
        short: 'כלי אמנות גנרטיבית שממיין פיקסלים בתמונה לפי בהירות וצבע.',
        body: '<p>ניסוי קטן בעיבוד תמונה בדפדפן עם Canvas – ויוצא ממנו משהו די יפה.</p>',
        stack: ['JavaScript', 'Canvas'],
        github: 'https://github.com/', demo: '', cover: null, files: [], date: now - 60 * 24 * H
      }
    ],
    media: []
  };
})();
