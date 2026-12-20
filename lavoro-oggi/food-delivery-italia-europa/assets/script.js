(() => {
  const story = document.querySelector('.story');
  const progress = document.querySelector('#progress');
  const chapters = [...document.querySelectorAll('.chapter')];
  const links = [...document.querySelectorAll('.contents nav a')];
  const time = document.querySelector('#reading-time');
  const readingText = [...story.querySelectorAll('.article-introduction, .chapter')]
    .map(section => {
      const walker = document.createTreeWalker(section, NodeFilter.SHOW_TEXT);
      const parts = [];
      while (walker.nextNode()) {
        if (!walker.currentNode.parentElement.closest('.table-hint')) parts.push(walker.currentNode.textContent);
      }
      return parts.join(' ');
    }).join(' ') || story.textContent;
  const wordCount = readingText.trim().split(/\s+/).length;
  time.textContent = `${Math.ceil(wordCount / 210)} min di lettura`;
  let scheduled = false;
  function updateProgress() {
    const start = story.getBoundingClientRect().top + window.scrollY - 110;
    const distance = Math.max(1, story.offsetHeight - window.innerHeight + 110);
    const value = Math.max(0, Math.min(1, (window.scrollY - start) / distance));
    progress.style.width = `${value * 100}%`;
    const current = chapters.filter(chapter => chapter.getBoundingClientRect().top <= 160).at(-1) || chapters[0];
    links.forEach(link => {
      const active = link.hash === `#${current.id}`;
      link.classList.toggle('active', active);
      if (active) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    });
    scheduled = false;
  }
  window.addEventListener('scroll', () => {
    if (!scheduled) { requestAnimationFrame(updateProgress); scheduled = true; }
  }, { passive: true });
  window.addEventListener('resize', updateProgress);
  updateProgress();
  document.querySelectorAll('a[href^="#fonte-"]').forEach(link => {
    link.addEventListener('click', () => {
      document.querySelector('.source-details').open = true;
      const target = document.querySelector(link.hash);
      requestAnimationFrame(() => target?.scrollIntoView({ block: 'start' }));
    });
  });
  function revealSource() {
    if (location.hash.startsWith('#fonte-')) {
      document.querySelector('.source-details').open = true;
    }
  }
  window.addEventListener('hashchange', revealSource);
  revealSource();

  // Keep the App Store link usable even if measurement is unavailable.
  const article = location.pathname.split('/')[2];
  function recordStoreClick(event) {
    if (event.defaultPrevented || (event.type === 'auxclick' && event.button !== 1)) return;
    const placement = event.currentTarget.dataset.store;
    fetch('/api/store-click', {
      method: 'POST',
      body: JSON.stringify({ article, placement }),
      headers: { 'Content-Type': 'application/json' },
      credentials: 'omit',
      referrerPolicy: 'origin',
      keepalive: true
    }).catch(() => {});
  }
  document.querySelectorAll('a[data-store]').forEach(link => {
    link.addEventListener('click', recordStoreClick);
    link.addEventListener('auxclick', recordStoreClick);
  });
})();
