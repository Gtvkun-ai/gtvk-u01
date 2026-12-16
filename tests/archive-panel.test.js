import test from 'node:test';
import assert from 'node:assert/strict';
import { createMemoryPanel } from '../src/runtime/memory-panel.js';
import { ARCHIVE, CONTENT_REGISTRY } from '../src/content/registry.js';
import { MEMORIES } from '../src/content/memories.js';

// DOM giả cực nhỏ: kiểm thử thật hàm render và event, không cần cài jsdom.
// Chỉ mô phỏng API mà memory-panel đang gọi; không giả rằng đây là browser visual test.
class FakeElement {
  constructor(tag = 'div') {
    this.tagName = tag.toLowerCase(); this.children = []; this.listeners = {};
    this.attributes = {}; this.className = ''; this.dataset = {}; this.textContent = '';
    this.style = {}; this.value = ''; this.hidden = false;
    this.classList = {
      toggle: (klass, enabled) => {
        const found = this.className.split(' ').filter(Boolean).filter((v) => v !== klass);
        if (enabled) found.push(klass);
        this.className = found.join(' ');
      },
    };
  }
  append(...nodes) { this.children.push(...nodes); }
  replaceChildren(...nodes) { this.children = [...nodes]; }
  setAttribute(key, value) { this.attributes[key] = String(value); }
  getClientRects() { return [{ width: 1 }]; }
  focus() { globalThis.document.activeElement = this; }
  addEventListener(type, listener) { (this.listeners[type] ??= []).push(listener); }
  dispatch(type) { for (const handler of this.listeners[type] ?? []) handler({ type, target: this }); }
  walk() { return [this, ...this.children.flatMap((child) => child.walk())]; }
  querySelectorAll(selector) {
    if (selector === 'button') return this.walk().filter((node) => node.tagName === 'button');
    return this.walk().filter((node) => node.className.split(' ').includes(selector.slice(1)));
  }
  querySelector(selector) {
    if (selector === '[data-memory-content]') return this.memoryContent;
    if (selector === '[data-memory-close]') return this.memoryClose;
    if (selector.startsWith('.')) return this.walk().find((node) => selector.slice(1).split('.').every((cls) => node.className.split(' ').includes(cls))) ?? null;
    return null;
  }
  get visibleText() { return [this.textContent, ...this.children.map((child) => child.visibleText)].join(' '); }
}

function fakePanelRoot() {
  const root = new FakeElement();
  root.hidden = true;
  root.memoryContent = new FakeElement();
  root.memoryClose = new FakeElement('button');
  root.append(root.memoryContent, root.memoryClose);
  return root;
}

test('archive panel thực sự render, tìm kiếm, lọc và chọn item mà không chuyển world', () => {
  const oldDocument = globalThis.document;
  globalThis.document = { createElement: (tag) => new FakeElement(tag), activeElement: new FakeElement('button') };
  try {
    const root = fakePanelRoot();
    let enterCount = 0;
    const panel = createMemoryPanel({ root, onEnter: () => { enterCount += 1; } });
    assert.equal(panel.open(ARCHIVE, { id: 'memory-archive', memoryId: 'archive' }), true);
    assert.equal(root.hidden, false);

    const search = root.memoryContent.querySelector('.archive-search');
    const list = root.memoryContent.querySelector('.archive-entries');
    assert.equal(list.children.length, CONTENT_REGISTRY.length);
    search.value = 'khong ton tai 123';
    search.dispatch('input');
    // Có thể lọc cả khi không có kết quả.
    assert.equal(list.children.length, 1);
    assert.match(list.children[0].visibleText, /Không tìm thấy/);
    search.value = 'ashes'; search.dispatch('input');
    assert.equal(list.children.length, 1);
    assert.match(list.children[0].visibleText, /Ashes/);

    search.value = ''; search.dispatch('input');
    const journalButton = root.memoryContent.walk().find((node) => node.dataset.kind === 'journal');
    journalButton.dispatch('click');
    assert.equal(list.children.length, 3);
    assert.ok(list.children.every((item) => item.visibleText.includes('GHI CHÉP')));
    list.children[0].dispatch('click');
    assert.equal(globalThis.document.activeElement.dataset.id, list.children[0].dataset.id);
    assert.match(root.memoryContent.querySelector('.archive-detail').visibleText, /Một cánh cửa|Dấu chân|Một khoảng trắng/);

    panel.close();
    assert.equal(root.hidden, true);
    assert.equal(enterCount, 0);
  } finally { globalThis.document = oldDocument; }
});

test('mở dự án từ cửa mới có CTA vào demo, nhưng mở từ kho thì không', () => {
  const oldDocument = globalThis.document;
  globalThis.document = { createElement: (tag) => new FakeElement(tag), activeElement: new FakeElement('button') };
  try {
    const root = fakePanelRoot();
    let enteredTarget = null;
    const panel = createMemoryPanel({ root, onEnter: (target) => { enteredTarget = target; } });
    panel.open(ARCHIVE, { id: 'memory-archive', memoryId: 'archive' });
    assert.equal(root.memoryContent.querySelector('.memory-primary'), null);
    panel.close();

    const target = { id: 'ashes-door', memoryId: 'ashes', action: { type: 'enter-world' } };
    panel.open(MEMORIES.ashes, target);
    const cta = root.memoryContent.querySelector('.memory-primary');
    assert.ok(cta);
    cta.dispatch('click');
    assert.equal(enteredTarget, target);
    assert.equal(root.hidden, true);
  } finally { globalThis.document = oldDocument; }
});
