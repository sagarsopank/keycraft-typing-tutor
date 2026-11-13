(function () {
  var MODE_COLORS = { light: '#FAFAFA', dark: '#111113' };
  var LEGACY_MODES = {
    'obsidian-gold': 'dark',
    'dark-neon': 'dark',
    claymorphism: 'light',
    'porcelain-violet': 'light',
    'glass-light': 'light'
  };
  var resolved = 'light';
  try {
    if (window.matchMedia('(prefers-color-scheme: dark)').matches) resolved = 'dark';
  } catch (e) {
    // Light is the fallback when device appearance is unavailable.
  }
  try {
    var stored = localStorage.getItem('keycraft_color_mode_v1');
    if (stored === 'light' || stored === 'dark') {
      resolved = stored;
    } else {
      var legacy = localStorage.getItem('keycraft_ui_theme_v1');
      if (Object.prototype.hasOwnProperty.call(LEGACY_MODES, legacy)) {
        resolved = LEGACY_MODES[legacy];
        localStorage.setItem('keycraft_color_mode_v1', resolved);
      }
    }
  } catch (e) {
    // Device appearance remains usable when browser storage is unavailable.
  }
  var root = document.documentElement;
  var highContrast = false;
  try {
    var appearanceSettings = JSON.parse(localStorage.getItem('typing_tutor_settings_v1') || 'null');
    highContrast = !!(appearanceSettings && appearanceSettings.highContrast === true);
  } catch (e) {
    // Keep the selected theme usable when saved settings are unavailable or malformed.
  }
  root.setAttribute('data-high-contrast', String(highContrast));
  var isHome = false;
  if (typeof location !== 'undefined') {
    var path = (location.pathname || '/').toLowerCase().replace(/\/+$/, '') || '/';
    var hash = (location.hash || '').replace(/^#/, '').toLowerCase();
    var appHashes = ['practice', 'lessons', 'passages', 'typing-test', 'stats', 'settings', 'about', 'privacy', 'terms', 'contact', 'admin', 'reset-password'];
    var recovery = ((location.search || '') + (location.hash || '')).toLowerCase().indexOf('type=recovery') !== -1;
    isHome = (path === '/' || path === '/index.html') && appHashes.indexOf(hash) === -1 && !recovery;
  }
  root.setAttribute('data-page', isHome ? 'home' : 'app');
  root.setAttribute('data-color-mode', resolved);
  var isDark = resolved === 'dark';
  root.style.colorScheme = resolved;
  root.classList.toggle('dark', isDark);
  var meta = document.querySelector('meta[name="theme-color"]');
  if (meta) {
    meta.setAttribute('content', highContrast ? (isDark ? '#000000' : '#FFFFFF') : MODE_COLORS[resolved]);
  }

  // Pre-paint site-wide Font Face bootstrap to avoid FOUC on reload
  // Map entry format: [cssFamily, googleFamilyQueryOrNull, hasBold]
  var FONT_BOOT_MAP = {
    'droid-sans-mono': ["'Droid Sans Mono', monospace", 'Droid+Sans+Mono', false],
    amarante: ["'Amarante', serif", 'Amarante', false],
    'anonymous-pro': ["'Anonymous Pro', monospace", 'Anonymous+Pro', true],
    'aref-ruqaa': ["'Aref Ruqaa', serif", 'Aref+Ruqaa', true],
    cagliostro: ["'Cagliostro', sans-serif", 'Cagliostro', false],
    'cantata-one': ["'Cantata One', serif", 'Cantata+One', false],
    comfortaa: ["'Comfortaa', sans-serif", 'Comfortaa', true],
    'cutive-mono': ["'Cutive Mono', monospace", 'Cutive+Mono', false],
    'fredericka-the-great': ["'Fredericka the Great', serif", 'Fredericka+the+Great', false],
    'fredoka-one': ["'Fredoka One', sans-serif", 'Fredoka+One', false],
    'gloria-hallelujah': ["'Gloria Hallelujah', cursive", 'Gloria+Hallelujah', false],
    gruppo: ["'Gruppo', sans-serif", 'Gruppo', false],
    'happy-monkey': ["'Happy Monkey', sans-serif", 'Happy+Monkey', false],
    imprima: ["'Imprima', sans-serif", 'Imprima', false],
    inder: ["'Inder', sans-serif", 'Inder', false],
    limelight: ["'Limelight', sans-serif", 'Limelight', false],
    mitr: ["'Mitr', sans-serif", 'Mitr', true],
    monoton: ["'Monoton', sans-serif", 'Monoton', false],
    'montserrat-alternates': ["'Montserrat Alternates', sans-serif", 'Montserrat+Alternates', true],
    'mystery-quest': ["'Mystery Quest', cursive", 'Mystery+Quest', false],
    'nova-mono': ["'Nova Mono', monospace", 'Nova+Mono', false],
    opendyslexic: ["'OpenDyslexic', sans-serif", null, true],
    'patrick-hand': ["'Patrick Hand', cursive", 'Patrick+Hand', false],
    'paytone-one': ["'Paytone One', sans-serif", 'Paytone+One', false],
    'primary-penmanship': [
      "'KG Primary Penmanship', 'Primary Penmanship', 'Playpen Sans', cursive, sans-serif",
      'Playpen+Sans',
      true
    ],
    questrial: ["'Questrial', sans-serif", 'Questrial', false],
    raleway: ["'Raleway', sans-serif", 'Raleway', true],
    'ravi-prakash': ["'Ravi Prakash', cursive", 'Ravi+Prakash', false],
    'reem-kufi': ["'Reem Kufi', sans-serif", 'Reem+Kufi', true],
    righteous: ["'Righteous', sans-serif", 'Righteous', false],
    rufina: ["'Rufina', serif", 'Rufina', true],
    sarpanch: ["'Sarpanch', sans-serif", 'Sarpanch', true],
    'share-tech-mono': ["'Share Tech Mono', monospace", 'Share+Tech+Mono', false],
    slackey: ["'Slackey', cursive", 'Slackey', false],
    'source-code-pro': ["'Source Code Pro', monospace", 'Source+Code+Pro', true],
    'space-mono': ["'Space Mono', monospace", 'Space+Mono', true],
    'ubuntu-mono': ["'Ubuntu Mono', monospace", 'Ubuntu+Mono', true],
    'vast-shadow': ["'Vast Shadow', serif", 'Vast+Shadow', false],
    wallpoet: ["'Wallpoet', monospace", 'Wallpoet', false]
  };

  try {
    var fontId = 'raleway';
    var settingsRaw = localStorage.getItem('typing_tutor_settings_v1');
    var isDyslexic = false;
    if (settingsRaw) {
      var settingsObj = JSON.parse(settingsRaw);
      var savedFontId =
        settingsObj && typeof settingsObj.fontFamily === 'string' ? settingsObj.fontFamily : '';
      isDyslexic =
        (settingsObj && settingsObj.dyslexicFont === true) || savedFontId === 'opendyslexic';
      if (savedFontId && savedFontId !== 'default' && FONT_BOOT_MAP[savedFontId]) {
        fontId = savedFontId;
      } else if (isDyslexic) {
        fontId = 'opendyslexic';
      }
    }
    root.setAttribute('data-dyslexic', isDyslexic ? 'true' : 'false');
    var fontSpec = FONT_BOOT_MAP[fontId] || FONT_BOOT_MAP.raleway;
    if (fontSpec && document.head) {
      root.setAttribute('data-font', fontId);
      root.setAttribute('data-custom-font', 'true');
      root.setAttribute('data-font-bold', fontSpec[2] ? 'true' : 'false');
      root.style.setProperty('--kc-font-site', fontSpec[0]);
      if (fontSpec[1] && fontId !== 'raleway') {
        var link = document.createElement('link');
        link.rel = 'stylesheet';
        link.setAttribute('data-kc-font-full', fontId);
        link.href =
          'https://fonts.googleapis.com/css2?family=' +
          fontSpec[1] +
          (fontSpec[2] ? ':wght@400;700' : '') +
          '&display=swap';
        document.head.appendChild(link);
      }
    }
  } catch (e) {
    // Ignore malformed settings JSON cleanly
  }
})();
