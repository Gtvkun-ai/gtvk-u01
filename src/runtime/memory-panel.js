import { findJournalEntry } from '../content/journal.js';
import { queryArchive } from '../content/content-queries.js';
import { getRegistryItem } from '../content/registry.js';
import { isSafeExternalUrl } from '../content/content-schema.js';

// Dựng DOM bằng textContent; không chèn HTML từ nội dung repo/bài viết.
// Khu đọc dùng chung cho cửa nổi bật, profile, nhật ký và kho lưu trữ.
const el = (tag, className = '', text) => {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
};

export function createMemoryPanel({ root, onEnter = () => {}, onClose = () => {}, onOpenEris = null }) {
  const content = root.querySelector('[data-memory-content]');
  const closeButton = root.querySelector('[data-memory-close]');
  let activeContent = null;
  let activeTarget = null;
  let lastFocus = null;
  let currentEntryId = null;

  function makeCover(item) {
    const coverKind = item.cover?.kind ?? 'empty';
    const containClass = item.id === 'eris' && coverKind === 'image' ? ' memory-art--contain' : '';
    const cover = el('div', `memory-art memory-art--${coverKind}${containClass}`);
    cover.setAttribute('aria-label', item.cover?.alt ?? '');
    if (coverKind === 'image' && item.cover.src) {
      const img = el('img');
      img.src = item.cover.src;
      img.alt = item.cover.alt ?? item.title;
      img.loading = 'lazy';
      cover.append(img);
    } else if (coverKind === 'constellation') {
      for (const [x, y] of [[15,20],[54,16],[78,43],[39,66],[68,82],[27,39]]) {
        const star = el('span', 'memory-star');
        star.style.left = `${x}%`;
        star.style.top = `${y}%`;
        cover.append(star);
      }
    } else {
      cover.append(el('span', 'memory-art-symbol', '▢'));
    }
    cover.append(el('span', 'memory-art-caption', item.id === 'author' ? 'CAO NGUYỄN YÊN HOÀ · GTVK' : `FRAGMENT / ${item.id.toUpperCase()}`));
    return cover;
  }

  function makeDetails(item) {
    const details = el('div', 'memory-copy');
    details.append(
      el('p', 'memory-eyebrow', item.edition ?? 'LƯU TRỮ / DỰ ÁN'),
      el('h2', 'memory-title', item.title),
      el('p', 'memory-subtitle', item.subtitle ?? item.status ?? ''),
      el('p', 'memory-summary', item.summary),
    );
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
    // Chỉ cửa đang đứng gần mới được vào demo; Archive KHÔNG mở nhầm demo ở xa.
    if (item.worldId && activeTarget?.memoryId === item.id && activeTarget.action?.type === 'enter-world') {
      const btn = el('button', 'memory-primary', 'Bước vào demo  ↗');
      btn.type = 'button';
      btn.addEventListener('click', () => { const target = activeTarget; close(); onEnter(target); });
      footer.append(btn);
    } else if (item.worldId) {
      details.append(el('p', 'archive-demo-hint', item.featured ? 'Bản demo nằm phía sau cánh cửa của tác phẩm trong White Space.' : 'Bản demo chưa được trưng bày thành cửa trong White Space.')); 
    }
    for (const link of item.links ?? []) {
      if (!isSafeExternalUrl(link.url)) continue;
      const a = el('a', 'memory-link', link.label ?? 'Xem thêm');
      a.href = link.url;
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      footer.append(a);
    }
    if (item.id === 'eris' && typeof onOpenEris === 'function') {
      const erisBtn = el('button', 'memory-secondary', 'Trò chuyện với Eris (Live2D)');
      erisBtn.type = 'button';
      erisBtn.addEventListener('click', () => { close(); onOpenEris(); });
      footer.append(erisBtn);
    }
    const back = el('button', 'memory-secondary', 'Đóng');
    back.type = 'button';
    back.addEventListener('click', close);
    footer.append(back);
    details.append(footer);
    return details;
  }

  function journalArticle(entry) {
    const article = el('article', 'journal-paper');
    if (!entry) {
      article.append(el('p', '', 'Chưa có bài ghi chép nào.'));
      return article;
    }
    article.append(
      el('p', 'memory-eyebrow', `${entry.index ?? '—'} / ${entry.tag ?? 'GHI CHÉP'}${entry.publishedAt ? ` / ${entry.publishedAt}` : ''}`),
      el('h3', '', entry.title),
    );
    for (const paragraph of entry.paragraphs ?? []) article.append(el('p', '', paragraph));
    return article;
  }

  function renderJournal(entryId) {
    const item = activeContent;
    const entry = findJournalEntry(entryId) ?? item.entries[0] ?? null;
    currentEntryId = entry?.id ?? null;
    const section = el('section', 'journal-layout');
    const sidebar = el('div', 'journal-sidebar');
    sidebar.append(
      el('p', 'memory-eyebrow', item.edition),
      el('h2', 'memory-title', 'Nhật ký'),
      el('p', 'journal-intro', 'Những mảnh ghi chép trong quá trình làm thế giới này.'),
    );
    const options = el('div', 'journal-entries');
    for (const note of item.entries) {
      const btn = el('button', `journal-entry${entry?.id === note.id ? ' is-current' : ''}`);
      btn.type = 'button';
      btn.setAttribute('aria-pressed', String(entry?.id === note.id));
      btn.append(el('span', 'journal-entry-index', `${note.index ?? '—'} / ${note.tag ?? 'GHI CHÉP'}`), el('strong', '', note.title), el('small', '', note.excerpt));
      btn.addEventListener('click', () => { renderJournal(note.id); content.querySelector('.journal-entry.is-current')?.focus(); });
      options.append(btn);
    }
    sidebar.append(options);
    section.append(sidebar, journalArticle(entry));
    content.replaceChildren(section);
  }

  function renderArchive() {
    // Chỉ dựng input một lần: gõ tìm kiếm không bị mất focus sau mỗi ký tự.
    const section = el('section', 'archive-layout');
    const sidebar = el('div', 'archive-sidebar');
    const intro = el('p', 'journal-intro', 'Tác phẩm không cần một cánh cửa riêng để được lưu giữ.');
    const searchLabel = el('label', 'archive-label', 'Tìm một mảnh ký ức');
    const search = el('input', 'archive-search');
    search.type = 'search';
    search.placeholder = 'Tên, chủ đề, kỹ năng…';
    search.setAttribute('autocomplete', 'off');
    searchLabel.append(search);
    const filters = el('div', 'archive-filters');
    const types = [ ['all', 'Tất cả'], ['project', 'Tác phẩm'], ['journal', 'Ghi chép'] ];
    const buttons = types.map(([value, label]) => {
      const btn = el('button', 'archive-filter', label);
      btn.type = 'button';
      btn.dataset.kind = value;
      filters.append(btn);
      return btn;
    });
    const orderLabel = el('label', 'archive-label', 'Sắp xếp');
    const order = el('select', 'archive-order');
    for (const [value, label] of [['curated', 'Thứ tự trưng bày'], ['title', 'Theo tên A–Z']]) {
      const option = el('option', '', label);
      option.value = value;
      order.append(option);
    }
    orderLabel.append(order);
    const count = el('p', 'archive-result-count');
    count.setAttribute('aria-live', 'polite');
    const list = el('div', 'archive-entries');
    list.setAttribute('aria-label', 'Các ký ức trong kho');
    sidebar.append(el('p', 'memory-eyebrow', 'KHO LƯU TRỮ / 00'), el('h2', 'archive-heading', 'Kho ký ức'), intro, searchLabel, filters, orderLabel, count, list);
    const detail = el('div', 'archive-detail');
    section.append(sidebar, detail);
    content.replaceChildren(section);

    let filter = 'all';
    let selectedId = null;
    function refresh() {
      const items = queryArchive({ search: search.value, type: filter, order: order.value });
      count.textContent = `${items.length} mảnh ký ức`;
      if (!items.some((item) => item.id === selectedId)) selectedId = items[0]?.id ?? null;
      for (const btn of buttons) {
        const isCurrent = btn.dataset.kind === filter;
        btn.classList.toggle('is-current', isCurrent);
        btn.setAttribute('aria-pressed', String(isCurrent));
      }
      list.replaceChildren();
      if (!items.length) list.append(el('p', 'archive-empty', 'Không tìm thấy ký ức nào. Thử một từ khác nhé.'));
      for (const item of items) {
        const btn = el('button', `archive-entry${selectedId === item.id ? ' is-current' : ''}`);
        btn.type = 'button';
        btn.setAttribute('aria-pressed', String(selectedId === item.id));
        btn.append(
          el('span', 'journal-entry-index', item.archiveKind === 'journal' ? 'GHI CHÉP' : 'TÁC PHẨM'),
          el('strong', '', item.title),
          el('small', '', item.summary ?? ''),
        );
        btn.addEventListener('click', () => {
          selectedId = item.id;
          refresh();
          // Danh sách được dựng lại nên khôi phục focus lên item vừa chọn.
          [...list.querySelectorAll('button')].find((node) => node.dataset.id === item.id)?.focus();
        });
        btn.dataset.id = item.id;
        list.append(btn);
      }
      detail.replaceChildren();
      const selected = getRegistryItem(selectedId);
      if (!selected) {
        detail.append(el('p', 'archive-empty', 'Chưa có nội dung để xem.'));
      } else if (selected.archiveKind === 'journal') {
        detail.append(journalArticle(selected));
      } else {
        const layout = el('div', 'archive-project-detail');
        layout.append(makeCover(selected), makeDetails(selected));
        detail.append(layout);
      }
    }
    search.addEventListener('input', refresh);
    order.addEventListener('change', refresh);
    for (const btn of buttons) btn.addEventListener('click', () => { filter = btn.dataset.kind; refresh(); });
    refresh();
  }

  function open(item, target) {
    if (!item) return false;
    lastFocus = document.activeElement;
    activeContent = item;
    activeTarget = target;
    root.hidden = false;
    if (item.type === 'journal') renderJournal(currentEntryId);
    else if (item.type === 'archive') renderArchive();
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

  root.addEventListener('pointerdown', (event) => { if (event.target === root) close(); });
  closeButton.addEventListener('click', close);
  root.addEventListener('keydown', (event) => {
    if (event.key !== 'Tab') return;
    const focusable = [...root.querySelectorAll('button:not([disabled]), a[href], input:not([disabled]), select:not([disabled])')]
      .filter((node) => !node.hidden && node.getClientRects().length);
    if (!focusable.length) return;
    const first = focusable[0], last = focusable[focusable.length - 1];
    if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
    else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
  });

  return { open, close, get isOpen() { return !root.hidden; }, get activeContent() { return activeContent; } };
}
