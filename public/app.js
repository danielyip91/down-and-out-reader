// Down and Out in Paris and London — Parisian Ink & Watercolor Reader

const STORAGE_KEY = 'down_and_out_reader_prefs_v1';

const MODE_HINTS = {
  'side-by-side': '左右並排閱讀，滑鼠移至段落會輕柔對應。',
  interleaved: '單欄逐段中英交錯，適合窄視窗與平板慢讀。',
  'en-focus': '純粹英文沉浸閱讀——點擊任意段落即可展開中文譯文。',
  'zh-only': '純中文流暢閱讀——點擊任意段落即可對照英文原文。'
};

// Delicate hand-drawn Parisian ink vignettes for chapters without a full plate
const VIGNETTES = {
  pawnshop: `<svg viewBox="0 0 80 80" fill="none" stroke="currentColor" stroke-width="1.35" stroke-linecap="round" stroke-linejoin="round">
    <circle cx="40" cy="44" r="20"/>
    <circle cx="40" cy="44" r="15.5" stroke-dasharray="2 3"/>
    <path d="M40 44V34M40 44l7 4"/>
    <path d="M35 20h10M40 20v4"/>
    <path d="M33 17c2-4 12-4 14 0"/>
    <path d="M18 68c14-3 30-3 44 0" opacity="0.5"/>
  </svg>`,
  emigre: `<svg viewBox="0 0 80 80" fill="none" stroke="currentColor" stroke-width="1.35" stroke-linecap="round" stroke-linejoin="round">
    <path d="M24 58h32M28 58l3-24h18l3 24"/>
    <path d="M25 34h30"/>
    <path d="M34 26c0-4 3-5 3-9M44 26c0-4 3-5 3-9" opacity="0.65"/>
    <path d="M51 39h6a5 5 0 0 1 0 10h-5"/>
    <path d="M20 64c12-2 28-2 40 0" opacity="0.5"/>
  </svg>`,
  bureau: `<svg viewBox="0 0 80 80" fill="none" stroke="currentColor" stroke-width="1.35" stroke-linecap="round" stroke-linejoin="round">
    <path d="M40 66V26"/>
    <path d="M30 26h20l-3-10H33l-3 10z"/>
    <path d="M36 16c0-3 8-3 8 0"/>
    <path d="M32 66h16"/>
    <path d="M22 36c4-2 8-2 10 0M48 36c4-2 8-2 10 0" opacity="0.45"/>
    <path d="M35 21h10" opacity="0.55"/>
  </svg>`,
  nib: `<svg viewBox="0 0 80 80" fill="none" stroke="currentColor" stroke-width="1.35" stroke-linecap="round" stroke-linejoin="round">
    <path d="M54 20L26 48l-4 14 14-4 28-28-10-10z"/>
    <path d="M46 28l10 10"/>
    <path d="M22 62l12-12"/>
    <circle cx="35" cy="49" r="1.6" fill="currentColor"/>
    <path d="M18 68c16-2 30-2 46 0" opacity="0.45"/>
  </svg>`
};

const state = {
  book: null,
  currentChapterNum: null,
  activePartFilter: 'all',
  chapterCache: new Map(),
  glossaryMap: new Map(),
  glossaryRegex: null,
  activeGlossBtn: null,
  prefs: loadPrefs()
};

const els = {
  readingProgress: document.getElementById('readingProgress'),
  homeBtn: document.getElementById('homeBtn'),
  guideNavBtn: document.getElementById('guideNavBtn'),
  tocTrigger: document.getElementById('tocTrigger'),
  currentChapterLabel: document.getElementById('currentChapterLabel'),
  fontDec: document.getElementById('fontDec'),
  fontReset: document.getElementById('fontReset'),
  fontInc: document.getElementById('fontInc'),
  fontScaleLabel: document.getElementById('fontScaleLabel'),
  settingsTrigger: document.getElementById('settingsTrigger'),
  settingsPopover: document.getElementById('settingsPopover'),
  modeHint: document.getElementById('modeHint'),
  tocBackdrop: document.getElementById('tocBackdrop'),
  tocDrawer: document.getElementById('tocDrawer'),
  tocClose: document.getElementById('tocClose'),
  tocList: document.getElementById('tocList'),
  coverView: document.getElementById('coverView'),
  coverImage: document.getElementById('coverImage'),
  startReadingBtn: document.getElementById('startReadingBtn'),
  openGuideBtn: document.getElementById('openGuideBtn'),
  authorNoteGuideLink: document.getElementById('authorNoteGuideLink'),
  browseGalleryBtn: document.getElementById('browseGalleryBtn'),
  gallerySection: document.getElementById('gallerySection'),
  partFilter: document.getElementById('partFilter'),
  chapterGallery: document.getElementById('chapterGallery'),
  upcomingGrid: document.getElementById('upcomingGrid'),
  guideView: document.getElementById('guideView'),
  guideBackHomeBtn: document.getElementById('guideBackHomeBtn'),
  guideStartCh1Btn: document.getElementById('guideStartCh1Btn'),
  readerView: document.getElementById('readerView'),
  chapterArticle: document.getElementById('chapterArticle'),
  chapterPager: document.getElementById('chapterPager'),
  glossPopover: document.getElementById('glossPopover'),
  glossTerm: document.getElementById('glossTerm'),
  glossTag: document.getElementById('glossTag'),
  glossNote: document.getElementById('glossNote'),
  lightbox: document.getElementById('lightbox'),
  lightboxClose: document.getElementById('lightboxClose'),
  lightboxImg: document.getElementById('lightboxImg'),
  lightboxCaption: document.getElementById('lightboxCaption')
};

function loadPrefs() {
  const defaults = {
    theme: 'parchment',
    mode: 'side-by-side',
    fontScale: 1,
    lastChapter: null
  };
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
    return { ...defaults, ...saved };
  } catch {
    return defaults;
  }
}

function savePrefs() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state.prefs));
  } catch {
    // Ignore storage quota errors
  }
}

function applyPrefs() {
  const root = document.documentElement;
  root.dataset.theme = state.prefs.theme;
  root.dataset.mode = state.prefs.mode;

  const clamped = Math.min(1.6, Math.max(0.85, Math.round((Number(state.prefs.fontScale) || 1) * 100) / 100));
  state.prefs.fontScale = clamped;
  root.style.setProperty('--reading-scale', String(clamped));

  const pct = `${Math.round(clamped * 100)}%`;
  if (els.fontScaleLabel) els.fontScaleLabel.textContent = pct;
  if (els.fontDec) els.fontDec.disabled = clamped <= 0.85;
  if (els.fontInc) els.fontInc.disabled = clamped >= 1.6;
  if (els.fontReset) els.fontReset.title = `重設字體大小（目前 ${pct}）`;

  els.modeHint.textContent = MODE_HINTS[state.prefs.mode] || '';

  document.querySelectorAll('.seg-btn[data-mode]').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.mode === state.prefs.mode);
  });
  document.querySelectorAll('.swatch-btn[data-theme]').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.theme === state.prefs.theme);
  });

  updateModeBanner();
}

function adjustFontScale(action) {
  const current = Number(state.prefs.fontScale) || 1;
  if (action === 'dec') state.prefs.fontScale = current - 0.1;
  else if (action === 'inc') state.prefs.fontScale = current + 0.1;
  else state.prefs.fontScale = 1;
  savePrefs();
  applyPrefs();
}

function updateModeBanner() {
  const banner = document.getElementById('modeBanner');
  if (!banner) return;
  if (state.prefs.mode === 'en-focus') {
    banner.textContent = '輕點任意英文段落，即可於下方展開中文譯文';
    banner.classList.remove('hidden');
  } else if (state.prefs.mode === 'zh-only') {
    banner.textContent = '輕點任意中文段落，即可對照英文原文';
    banner.classList.remove('hidden');
  } else {
    banner.classList.add('hidden');
  }
}

function escapeHtml(str) {
  return String(str)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

async function init() {
  applyPrefs();
  bindEvents();

  const res = await fetch('./data/book.json');
  state.book = await res.json();
  buildGlossaryMatcher(state.book.glossary || []);
  for (const ch of state.book.chapters) {
    if (ch.available) state.chapterCache.set(ch.number, ch);
  }

  if (state.book.meta?.coverIllustration) {
    els.coverImage.src = state.book.meta.coverIllustration;
  }

  renderToc();
  renderGallery();
  renderUpcomingRoadmap();
  updateStartButton();

  // Check URL hash (#guide or #ch-3)
  if (window.location.hash === '#guide') {
    showGuide({ pushHash: false });
    return;
  }
  const hashMatch = window.location.hash.match(/^#ch-(\d+)$/);
  if (hashMatch) {
    const chNum = Number(hashMatch[1]);
    const target = state.book.chapters.find((c) => c.number === chNum && c.available);
    if (target) {
      await openChapter(chNum, { pushHash: false });
      return;
    }
  }
  showCover({ pushHash: false });
}

function updateStartButton() {
  const last = state.prefs.lastChapter;
  if (last && state.book?.chapters.some((c) => c.number === last && c.available)) {
    const ch = state.book.chapters.find((c) => c.number === last);
    els.startReadingBtn.textContent = `繼續閱讀・第 ${ch.roman} 章 ${ch.title_zh}`;
  } else {
    els.startReadingBtn.textContent = '開始閱讀第一章';
  }
}

function renderToc() {
  const parisChapters = state.book.chapters.filter((c) => c.part === 'paris');
  const londonChapters = state.book.chapters.filter((c) => c.part === 'london');

  const renderGroup = (label, list) => {
    const items = list.map((ch) => {
      const isCurrent = state.currentChapterNum === ch.number;
      const badge = ch.available
        ? (ch.illustration ? '<span class="toc-badge">插畫</span>' : '')
        : '<span class="toc-badge">待續</span>';
      return `
        <button class="toc-item ${isCurrent ? 'active' : ''}" data-chapter="${ch.number}" ${ch.available ? '' : 'disabled'}>
          <span class="toc-roman">${ch.roman}</span>
          <span class="toc-titles">
            <span class="toc-zh">${escapeHtml(ch.title_zh)}</span>
            <span class="toc-en">${escapeHtml(ch.title_en)}</span>
          </span>
          ${badge}
        </button>
      `;
    }).join('');
    return `<div class="toc-part-label">${label}</div>${items}`;
  };

  els.tocList.innerHTML =
    renderGroup('Part I · 巴黎篇（Ch. I – XXII）', parisChapters) +
    renderGroup('Part II · 倫敦篇（Ch. XXIII – XXXVIII）', londonChapters);
}

function renderGallery() {
  const available = state.book.chapters.filter(
    (c) => c.available && (state.activePartFilter === 'all' || c.part === state.activePartFilter)
  );
  els.chapterGallery.innerHTML = available.map((ch) => {
    const artHtml = ch.illustration
      ? `<img src="${escapeHtml(ch.illustration.src)}" alt="${escapeHtml(ch.illustration.caption_zh)}" loading="lazy" />`
      : `<div class="card-vignette">${VIGNETTES[ch.vignette] || VIGNETTES.nib}</div>`;
    const cityTag = ch.part === 'paris' ? 'PARIS' : 'LONDON';
    return `
      <button class="chapter-card" data-chapter="${ch.number}">
        <div class="card-art">${artHtml}</div>
        <div class="card-body">
          <div class="card-meta">
            <span>${cityTag} · CH. ${ch.roman}</span>
            <span>約 ${ch.readingMinutes} 分鐘</span>
          </div>
          <h3 class="card-title-zh">${escapeHtml(ch.title_zh)}</h3>
          <p class="card-title-en">${escapeHtml(ch.title_en)}</p>
        </div>
      </button>
    `;
  }).join('');
}

function escapeRegex(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function buildGlossaryMatcher(entries) {
  state.glossaryMap.clear();
  const patterns = [];
  for (const entry of entries) {
    state.glossaryMap.set(entry.id, entry);
    for (const m of entry.match || [entry.term]) {
      patterns.push({ text: m, id: entry.id });
    }
  }
  patterns.sort((a, b) => b.text.length - a.text.length);
  if (!patterns.length) {
    state.glossaryRegex = null;
    return;
  }
  const alternation = patterns.map((p) => escapeRegex(p.text)).join('|');
  // Match whole words (Unicode-aware boundary for accented French letters)
  state.glossaryRegex = new RegExp(`(?<![\\p{L}\\p{N}])(${alternation})(?![\\p{L}\\p{N}])`, 'giu');
  state.glossaryLookup = new Map(patterns.map((p) => [p.text.toLowerCase(), p.id]));
}

function annotateEnglishText(text) {
  if (!state.glossaryRegex) return escapeHtml(text);
  let out = '';
  let lastIndex = 0;
  state.glossaryRegex.lastIndex = 0;
  let match;
  while ((match = state.glossaryRegex.exec(text)) !== null) {
    const start = match.index;
    const matchedText = match[0];
    const id = state.glossaryLookup.get(matchedText.toLowerCase());
    if (!id) continue;
    out += escapeHtml(text.slice(lastIndex, start));
    out += `<button type="button" class="gloss-term" data-gloss-id="${escapeHtml(id)}" title="點擊查看詞彙小註">${escapeHtml(matchedText)}</button>`;
    lastIndex = start + matchedText.length;
  }
  out += escapeHtml(text.slice(lastIndex));
  return out;
}

function renderUpcomingRoadmap() {
  if (!els.upcomingGrid) return;
  const parisUpcoming = state.book.chapters.filter((c) => !c.available && c.part === 'paris');
  const londonUpcoming = state.book.chapters.filter((c) => !c.available && c.part === 'london');

  const renderCol = (title, rangeLabel, list) => `
    <div class="upcoming-col">
      <div class="upcoming-col-head">
        <h3>${title}</h3>
        <span>${rangeLabel}</span>
      </div>
      <ul class="upcoming-list">
        ${list.map((ch) => `
          <li class="upcoming-row">
            <span class="upcoming-roman">${ch.roman}</span>
            <span class="upcoming-titles">
              <span class="upcoming-zh">${escapeHtml(ch.title_zh)}</span>
              <span class="upcoming-en">${escapeHtml(ch.title_en)}</span>
            </span>
            <span class="upcoming-pill">建構中</span>
          </li>
        `).join('')}
      </ul>
    </div>
  `;

  const cols = [];
  if (parisUpcoming.length) cols.push(renderCol('Part I · 巴黎篇續卷', 'Ch. XI – XXII', parisUpcoming));
  if (londonUpcoming.length) cols.push(renderCol('Part II · 倫敦篇全卷', 'Ch. XXIII – XXXVIII', londonUpcoming));
  els.upcomingGrid.innerHTML = cols.join('');
}

function showCover({ pushHash = true } = {}) {
  closeGlossPopover();
  state.currentChapterNum = null;
  els.coverView.classList.remove('hidden');
  els.guideView.classList.add('hidden');
  els.readerView.classList.add('hidden');
  els.guideNavBtn?.classList.remove('active');
  els.currentChapterLabel.textContent = '封面與目錄';
  els.readingProgress.style.width = '0%';
  updateStartButton();
  renderToc();
  if (pushHash) {
    history.pushState(null, '', '#');
  }
  window.scrollTo({ top: 0, behavior: 'instant' });
}

function showGuide({ pushHash = true } = {}) {
  closeToc();
  closeSettings();
  closeGlossPopover();
  state.currentChapterNum = null;
  els.coverView.classList.add('hidden');
  els.readerView.classList.add('hidden');
  els.guideView.classList.remove('hidden');
  els.guideNavBtn?.classList.add('active');
  els.currentChapterLabel.textContent = '全書導讀';
  els.readingProgress.style.width = '0%';
  renderToc();
  if (pushHash) {
    history.pushState(null, '', '#guide');
  }
  window.scrollTo({ top: 0, behavior: 'instant' });
}

async function openChapter(num, { pushHash = true } = {}) {
  closeToc();
  closeSettings();

  let chapter = state.chapterCache.get(num);
  if (!chapter) {
    chapter = state.book?.chapters.find((c) => c.number === num && c.available);
    if (!chapter) return;
    state.chapterCache.set(num, chapter);
  }

  state.currentChapterNum = num;
  state.prefs.lastChapter = num;
  savePrefs();

  els.coverView.classList.add('hidden');
  els.guideView.classList.add('hidden');
  els.readerView.classList.remove('hidden');
  els.guideNavBtn?.classList.remove('active');
  els.currentChapterLabel.textContent = `第 ${chapter.roman} 章・${chapter.title_zh}`;
  renderToc();

  renderChapterArticle(chapter);
  renderChapterPager(num);

  if (pushHash) {
    history.pushState(null, '', `#ch-${num}`);
  }
  window.scrollTo({ top: 0, behavior: 'instant' });
  updateReadingProgress();
}

function renderChapterArticle(ch) {
  const partLabel = ch.part === 'paris' ? 'PART I · PARIS' : 'PART II · LONDON';

  const illustrationHtml = ch.illustration
    ? `
      <figure class="illustration-plate">
        <img
          src="${escapeHtml(ch.illustration.src)}"
          alt="${escapeHtml(ch.illustration.caption_zh)}"
          data-lightbox-src="${escapeHtml(ch.illustration.src)}"
          data-lightbox-caption="${escapeHtml(ch.illustration.caption_zh)} — ${escapeHtml(ch.illustration.caption_en)}"
        />
        <figcaption>
          ${escapeHtml(ch.illustration.caption_zh)}
          <span class="cap-en">${escapeHtml(ch.illustration.caption_en)}</span>
        </figcaption>
      </figure>
    `
    : `<div class="chapter-vignette-wrap">${VIGNETTES[ch.vignette] || VIGNETTES.nib}</div>`;

  const pairsHtml = ch.paragraphs.map((p, idx) => `
    <div class="para-pair" data-index="${idx}">
      <p class="para-en">${annotateEnglishText(p.en)}</p>
      <p class="para-zh">${escapeHtml(p.zh)}</p>
    </div>
  `).join('');

  els.chapterArticle.innerHTML = `
    <header class="chapter-header">
      <div class="chapter-kicker">${partLabel}</div>
      <div class="chapter-roman">${ch.roman}</div>
      <h1 class="chapter-title-zh">${escapeHtml(ch.title_zh)}</h1>
      <p class="chapter-title-en">${escapeHtml(ch.title_en)}</p>
      <div class="chapter-meta-line">
        <span>約 ${ch.readingMinutes} 分鐘閱讀</span>
        <span>·</span>
        <span>${ch.paragraphs.length} 段</span>
      </div>
    </header>
    ${illustrationHtml}
    <div id="modeBanner" class="mode-banner hidden"></div>
    <section class="paragraphs-flow">
      ${pairsHtml}
    </section>
    <div class="chapter-end-ornament" aria-hidden="true">· ✦ ·</div>
  `;

  updateModeBanner();
}

function renderChapterPager(currentNum) {
  const available = state.book.chapters.filter((c) => c.available);
  const idx = available.findIndex((c) => c.number === currentNum);
  const prev = idx > 0 ? available[idx - 1] : null;
  const next = idx >= 0 && idx < available.length - 1 ? available[idx + 1] : null;

  const prevHtml = prev
    ? `
      <button class="pager-btn prev" data-chapter="${prev.number}">
        <span class="pager-dir">← 上一章</span>
        <span class="pager-title">第 ${prev.roman} 章・${escapeHtml(prev.title_zh)}</span>
        <span class="pager-sub">${escapeHtml(prev.title_en)}</span>
      </button>
    `
    : `
      <button class="pager-btn prev" data-action="cover">
        <span class="pager-dir">← 返回</span>
        <span class="pager-title">封面與巴黎篇目錄</span>
        <span class="pager-sub">Cover & Illustrated Gallery</span>
      </button>
    `;

  const nextHtml = next
    ? `
      <button class="pager-btn next" data-chapter="${next.number}">
        <span class="pager-dir">下一章 →</span>
        <span class="pager-title">第 ${next.roman} 章・${escapeHtml(next.title_zh)}</span>
        <span class="pager-sub">${escapeHtml(next.title_en)}</span>
      </button>
    `
    : `
      <button class="pager-btn next" data-action="cover">
        <span class="pager-dir">全書三十八章完 →</span>
        <span class="pager-title">回到封面與全書畫廊</span>
        <span class="pager-sub">Back to Cover & Complete Gallery</span>
      </button>
    `;

  els.chapterPager.innerHTML = prevHtml + nextHtml;
}

function openToc() {
  closeSettings();
  els.tocBackdrop.classList.remove('hidden');
  els.tocDrawer.classList.remove('hidden');
  els.tocTrigger.setAttribute('aria-expanded', 'true');
}

function closeToc() {
  els.tocBackdrop.classList.add('hidden');
  els.tocDrawer.classList.add('hidden');
  els.tocTrigger.setAttribute('aria-expanded', 'false');
}

function toggleSettings() {
  const isHidden = els.settingsPopover.classList.contains('hidden');
  closeToc();
  els.settingsPopover.classList.toggle('hidden', !isHidden);
  els.settingsTrigger.setAttribute('aria-expanded', String(isHidden));
}

function closeSettings() {
  els.settingsPopover.classList.add('hidden');
  els.settingsTrigger.setAttribute('aria-expanded', 'false');
}

function openGlossPopover(btn) {
  const entry = state.glossaryMap.get(btn.dataset.glossId);
  if (!entry) return;

  if (state.activeGlossBtn === btn && !els.glossPopover.classList.contains('hidden')) {
    closeGlossPopover();
    return;
  }

  closeGlossPopover();
  state.activeGlossBtn = btn;
  btn.classList.add('active');

  els.glossTerm.textContent = entry.term;
  els.glossTag.textContent = entry.tag;
  els.glossNote.textContent = entry.note;
  els.glossPopover.classList.remove('hidden');

  // Position cleanly near the clicked word without overflowing viewport
  const rect = btn.getBoundingClientRect();
  const popRect = els.glossPopover.getBoundingClientRect();
  const margin = 12;
  let left = rect.left + rect.width / 2 - popRect.width / 2;
  left = Math.max(margin, Math.min(window.innerWidth - popRect.width - margin, left));

  let top = rect.bottom + 10;
  if (top + popRect.height > window.innerHeight - margin) {
    top = Math.max(margin, rect.top - popRect.height - 10);
  }

  els.glossPopover.style.left = `${Math.round(left)}px`;
  els.glossPopover.style.top = `${Math.round(top)}px`;
}

function closeGlossPopover() {
  if (state.activeGlossBtn) {
    state.activeGlossBtn.classList.remove('active');
    state.activeGlossBtn = null;
  }
  els.glossPopover.classList.add('hidden');
}

function openLightbox(src, caption) {
  els.lightboxImg.src = src;
  els.lightboxImg.alt = caption;
  els.lightboxCaption.textContent = caption;
  els.lightbox.classList.remove('hidden');
}

function closeLightbox() {
  els.lightbox.classList.add('hidden');
  els.lightboxImg.src = '';
}

function updateReadingProgress() {
  if (state.currentChapterNum === null) {
    els.readingProgress.style.width = '0%';
    return;
  }
  const scrollTop = window.scrollY;
  const docHeight = document.documentElement.scrollHeight - window.innerHeight;
  const pct = docHeight > 0 ? Math.min(100, Math.max(0, (scrollTop / docHeight) * 100)) : 0;
  els.readingProgress.style.width = `${pct.toFixed(1)}%`;
}

function bindEvents() {
  els.homeBtn.addEventListener('click', () => showCover());
  els.guideNavBtn?.addEventListener('click', () => showGuide());
  els.openGuideBtn?.addEventListener('click', () => showGuide());
  els.authorNoteGuideLink?.addEventListener('click', () => showGuide());
  els.guideBackHomeBtn?.addEventListener('click', () => showCover());
  els.guideStartCh1Btn?.addEventListener('click', () => openChapter(1));

  els.startReadingBtn.addEventListener('click', () => {
    const target = state.prefs.lastChapter || 1;
    openChapter(target);
  });

  els.browseGalleryBtn.addEventListener('click', () => {
    els.gallerySection.scrollIntoView({ behavior: 'smooth' });
  });

  els.coverImage.addEventListener('click', () => {
    openLightbox(els.coverImage.src, '1929 年巴黎左岸・金雞街黃昏 — Dusk on Rue du Coq d’Or');
  });

  els.partFilter?.addEventListener('click', (e) => {
    const tab = e.target.closest('[data-part]');
    if (!tab) return;
    state.activePartFilter = tab.dataset.part;
    els.partFilter.querySelectorAll('.part-tab').forEach((btn) => {
      btn.classList.toggle('active', btn === tab);
    });
    renderGallery();
  });

  els.tocTrigger.addEventListener('click', () => {
    if (els.tocDrawer.classList.contains('hidden')) openToc();
    else closeToc();
  });
  els.tocClose.addEventListener('click', closeToc);
  els.tocBackdrop.addEventListener('click', closeToc);

  els.fontDec.addEventListener('click', () => adjustFontScale('dec'));
  els.fontReset.addEventListener('click', () => adjustFontScale('reset'));
  els.fontInc.addEventListener('click', () => adjustFontScale('inc'));

  els.settingsTrigger.addEventListener('click', (e) => {
    e.stopPropagation();
    toggleSettings();
  });

  document.addEventListener('click', (e) => {
    if (!els.settingsPopover.classList.contains('hidden') &&
        !els.settingsPopover.contains(e.target) &&
        !els.settingsTrigger.contains(e.target)) {
      closeSettings();
    }
    if (!els.glossPopover.classList.contains('hidden') &&
        !els.glossPopover.contains(e.target) &&
        !e.target.closest('.gloss-term')) {
      closeGlossPopover();
    }
  });

  // Settings controls
  els.settingsPopover.addEventListener('click', (e) => {
    const modeBtn = e.target.closest('[data-mode]');
    if (modeBtn) {
      state.prefs.mode = modeBtn.dataset.mode;
      savePrefs();
      applyPrefs();
      return;
    }
    const themeBtn = e.target.closest('[data-theme]');
    if (themeBtn) {
      state.prefs.theme = themeBtn.dataset.theme;
      savePrefs();
      applyPrefs();
      return;
    }
    const fontBtn = e.target.closest('[data-font-action]');
    if (fontBtn) {
      adjustFontScale(fontBtn.dataset.fontAction);
    }
  });

  // Chapter clicks from TOC, gallery, and pager
  const handleChapterClick = (e) => {
    const btn = e.target.closest('[data-chapter]');
    if (btn && !btn.disabled) {
      openChapter(Number(btn.dataset.chapter));
      return;
    }
    const coverBtn = e.target.closest('[data-action="cover"]');
    if (coverBtn) {
      showCover();
    }
  };
  els.tocList.addEventListener('click', handleChapterClick);
  els.chapterGallery.addEventListener('click', handleChapterClick);
  els.chapterPager.addEventListener('click', handleChapterClick);

  // Click-to-reveal translation in focus modes + inline glossaries + lightbox
  els.chapterArticle.addEventListener('click', (e) => {
    const glossBtn = e.target.closest('.gloss-term');
    if (glossBtn) {
      e.stopPropagation();
      openGlossPopover(glossBtn);
      return;
    }
    const plateImg = e.target.closest('[data-lightbox-src]');
    if (plateImg) {
      openLightbox(plateImg.dataset.lightboxSrc, plateImg.dataset.lightboxCaption || '');
      return;
    }
    if (state.prefs.mode === 'en-focus' || state.prefs.mode === 'zh-only') {
      const pair = e.target.closest('.para-pair');
      if (pair) {
        pair.classList.toggle('revealed');
      }
    }
  });

  // Lightbox close
  els.lightboxClose.addEventListener('click', closeLightbox);
  els.lightbox.addEventListener('click', (e) => {
    if (e.target === els.lightbox) closeLightbox();
  });

  // Hash navigation
  window.addEventListener('hashchange', () => {
    if (window.location.hash === '#guide') {
      showGuide({ pushHash: false });
      return;
    }
    const match = window.location.hash.match(/^#ch-(\d+)$/);
    if (match) {
      const num = Number(match[1]);
      if (num !== state.currentChapterNum) openChapter(num, { pushHash: false });
    } else {
      showCover({ pushHash: false });
    }
  });

  // Keyboard shortcuts
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      closeGlossPopover();
      closeLightbox();
      closeToc();
      closeSettings();
      return;
    }
    if (state.currentChapterNum === null) return;
    if (e.key === 'ArrowLeft' && state.currentChapterNum > 1) {
      openChapter(state.currentChapterNum - 1);
    } else if (e.key === 'ArrowRight') {
      const next = state.book?.chapters.find(
        (c) => c.number === state.currentChapterNum + 1 && c.available
      );
      if (next) openChapter(next.number);
    }
  });

  window.addEventListener('scroll', updateReadingProgress, { passive: true });
}

init().catch((err) => {
  console.error('Failed to initialize reader:', err);
});
