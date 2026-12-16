// Điều phối chế độ giữa Hướng A (Editorial Portfolio) và Hướng B (Memory World),
// đồng thời gắn các nút mở Eris Live2D và Memory Panel dùng chung cho cả hai chế độ.
export function createPortfolioShell({
  editorialShell,
  gameShell,
  runtime,
  input,
  memoryPanel,
  erisTerminal,
  terminal,
  getContentForTarget,
  initialMode = 'editorial',
  initialWorld = null,
}) {
  let activeMode = initialMode === 'memory' ? 'memory' : 'editorial';

  function setMode(nextMode, targetWorld = null) {
    activeMode = nextMode === 'memory' ? 'memory' : 'editorial';
    document.body.dataset.mode = activeMode;
    input.clear();

    if (activeMode === 'memory') {
      if (editorialShell) editorialShell.hidden = true;
      if (gameShell) gameShell.hidden = false;
      if (targetWorld && ['museum', 'journey', 'ashes', 'eris'].includes(targetWorld)) {
        if (runtime.getState().worldId !== targetWorld) runtime.enterWorld(targetWorld);
      }
      runtime.start();
      runtime.draw(false);
      window.scrollTo(0, 0);
    } else {
      runtime.stop();
      if (gameShell) gameShell.hidden = true;
      if (editorialShell) editorialShell.hidden = false;
    }
  }

  function openEris() {
    input.clear();
    if (memoryPanel.isOpen) memoryPanel.close();
    erisTerminal.open();
  }

  function openMemory(memoryId) {
    if (!memoryId) return;
    input.clear();
    if (!terminal.hidden) erisTerminal.close();
    const item = getContentForTarget({ memoryId });
    if (item) memoryPanel.open(item, { memoryId });
  }

  document.querySelectorAll('[data-enter-memory]').forEach((btn) => {
    btn.addEventListener('click', (ev) => {
      ev.preventDefault();
      if (memoryPanel.isOpen) memoryPanel.close();
      if (!terminal.hidden) erisTerminal.close();
      setMode('memory', btn.getAttribute('data-enter-memory') || 'museum');
    });
  });

  document.querySelectorAll('[data-exit-memory]').forEach((btn) => {
    btn.addEventListener('click', (ev) => {
      ev.preventDefault();
      if (memoryPanel.isOpen) memoryPanel.close();
      if (!terminal.hidden) erisTerminal.close();
      setMode('editorial');
    });
  });

  document.querySelectorAll('[data-open-eris]').forEach((btn) => {
    btn.addEventListener('click', (ev) => {
      ev.preventDefault();
      openEris();
    });
  });

  document.querySelectorAll('[data-inspect-memory]').forEach((btn) => {
    btn.addEventListener('click', (ev) => {
      ev.preventDefault();
      openMemory(btn.getAttribute('data-inspect-memory'));
    });
  });

  document.querySelectorAll('[data-quick]').forEach((btn) => {
    btn.addEventListener('click', (ev) => {
      ev.preventDefault();
      ev.stopPropagation();
      const mode = btn.getAttribute('data-quick');
      if (mode === 'eris') openEris();
      else openMemory(mode);
    });
  });

  setMode(activeMode, initialWorld);

  return {
    setMode,
    get mode() { return activeMode; },
  };
}
