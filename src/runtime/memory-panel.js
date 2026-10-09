import { findJournalEntry } from '../content/journal.js';

// Bộ dựng UI DOM an toàn: nội dung được chèn bằng textContent, không dùng innerHTML.
// Panel độc lập với Canvas và có thể thay style mà không sửa logic của world.
const el = (tag, className, text) => {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
};

function linkIsSafe(url) {
  try {
    const parsed = new URL(url);
    return ['https:', 'http:'].includes(parsed.protocol);
  } catch { return false; }
}

export function createMemoryPanel({ root, onEnter = () => {}, onClose = () => {} }) {
  const content = root.querySelector('[data-memory-content]');
  const closeButton = root.querySelector('[data-memory-close]');
  let activeContent = null;
  let activeTarget = null;
  let lastFocus = null;
  let currentEntryId = null;

  function makeCover(item) {
    const cover = el('div', `memory-art memory-art--${item.cover?.kind ?? 'empty'}`);
    cover.setAttribute('aria-label', item.cover?.alt ?? '');
    if (item.cover?.kind === 'image' && item.cover.src) {
      const img = document.createElement('img');
      img.src = item.cover.src;
      img.alt = item.cover.alt ?? item.title;
      img.loading = 'lazy';
      cover.append(img);
    } else if (item.cover?.kind === 'constellation') {
      const stars = [[15,20],[54,16],[78,43],[39,66],[68,82],[27,39]];
      for (const [x,y] of stars) {
        const star = el('span', 'memory-star');
        star.style.left = `${x}%`;
        star.style.top = `${y}%`;
        cover.append(star);
      }
    } else {
      cover.append(el('span', 'memory-art-symbol', '▢'));
    }
    cover.append(el('span', 'memory-art-caption', item.id === 'author' ? 'STILL BECOMING' : 'FRAGMENT / ' + item.id.toUpperCase()));
    return cover;
  }

  function makeDetails(item) {
    const details = el('div', 'memory-copy');
    details.append(el('p', 'memory-eyebrow', item.edition), el('h2', 'memory-title', item.title), el('p', 'memory-subtitle', item.subtitle), el('p', 'memory-summary', item.summary));
    if (item.details?.length) {
      const list = el('ul', 'memory-details');
      for (const line of item.details) list.append(el('li', '', line));
      details.append(list);
    }
    if (item.mediums?.length) {
      const tags = el('div', 'memory-tags');
      for (const tag of item.mediums) tags.append(el('span', '', tag));
      details.append(tags);
    }
    const footer = el('div', 'memory-actions');
    if (item.worldId) {
      const btn = el('button', 'memory-primary', 'Bước vào demo  ↗');
      btn.type = 'button';
      btn.addEventListener('click', () => { const target = activeTarget; close(); onEnter(target); });
      footer.append(btn);
    }
    for (const link of item.links ?? []) {
      if (!linkIsSafe(link.url)) continue;
      const a = el('a', 'memory-link', link.label ?? 'Xem thêm');
      a.href = link.url;
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      footer.append(a);
    }
    const back = el('button', 'memory-secondary', 'Quay lại White Space');
    back.type = 'button';
    back.addEventListener('click', close);
    footer.append(back);
    details.append(footer);
    return details;
  }

  function renderJournal(entryId) {
    const item = activeContent;
    const entry = findJournalEntry(entryId) ?? item.entries[0] ?? null;
    currentEntryId = entry?.id ?? null;
    content.replaceChildren();
    const section = el('section', 'journal-layout');
    const sidebar = el('div', 'journal-sidebar');
    sidebar.append(el('p', 'memory-eyebrow', item.edition), el('h2', 'memory-title', 'Nhật ký'), el('p', 'journal-intro', 'Những mảnh ghi chép trong quá trình làm thế giới này.'));
    const options = el('div', 'journal-entries');
    for (const note of item.entries) {
      const btn = el('button', 'journal-entry' + (entry?.id === note.id ? ' is-current' : ''));
      btn.type = 'button';
      btn.setAttribute('aria-pressed', String(entry?.id === note.id));
      btn.append(el('span', 'journal-entry-index', `${note.index} / ${note.tag}`), el('strong', '', note.title), el('small', '', note.excerpt));
      btn.addEventListener('click', () => {
        renderJournal(note.id);
        content.querySelector('.journal-entry.is-current')?.focus();
      });
      options.append(btn);
    }
    sidebar.append(options);
    const article = el('article', 'journal-paper');
    if (entry) {
      article.append(el('p', 'memory-eyebrow', `${entry.index} / ${entry.tag}`), el('h3', '', entry.title));
      for (const paragraph of entry.paragraphs) article.append(el('p', '', paragraph));
    } else article.append(el('p', '', 'Chưa có bài ghi chép nào.'));
    section.append(sidebar, article);
    content.append(section);
  }

  function open(item, target) {
    if (!item) return false;
    lastFocus = document.activeElement;
    activeContent = item;
    activeTarget = target;
    root.hidden = false;
    if (item.type === 'journal') renderJournal(currentEntryId);
    else {
      const layout = el('div', 'memory-layout');
      layout.append(makeCover(item), makeDetails(item));
      content.replaceChildren(layout);
    }
    closeButton.focus();
    return true;
  }

  function close() {
    if (root.hidden) return;
    root.hidden = true;
    activeContent = null;
    activeTarget = null;
    content.replaceChildren();
    if (lastFocus && typeof lastFocus.focus === 'function') lastFocus.focus();
    onClose();
  }

  // Click lên nền ngoài panel được phép đóng, click trong panel không đóng.
  root.addEventListener('pointerdown', (event) => { if (event.target === root) close(); });
  closeButton.addEventListener('click', close);
  // Giữ focus trong panel để keyboard accessibility đúng khi game ở dưới vẫn chạy RAF.
  root.addEventListener('keydown', (event) => {
    if (event.key !== 'Tab') return;
    const selectors = 'button:not([disabled]), a[href]';
    const focusable = [...root.querySelectorAll(selectors)].filter((node) => !node.hidden);
    if (!focusable.length) return;
    const first = focusable[0], last = focusable[focusable.length - 1];
    if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
    else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
  });

  return { open, close, get isOpen() { return !root.hidden; }, get activeContent() { return activeContent; } };
}
