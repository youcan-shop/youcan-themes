document.querySelectorAll('[data-tabs]').forEach((root) => {
  const tabs = [...root.querySelectorAll('[role="tab"]')];

  const select = (tab) => {
    tabs.forEach((item) => {
      const isActive = item === tab;

      item.setAttribute('aria-selected', isActive);
      item.tabIndex = isActive ? 0 : -1;
      document.getElementById(item.getAttribute('aria-controls')).hidden = !isActive;
    });
  };

  root.addEventListener('click', (event) => {
    const tab = event.target.closest('[role="tab"]');

    if (tab) select(tab);
  });

  root.addEventListener('keydown', (event) => {
    const index = tabs.indexOf(event.target);

    if (index < 0 || !['ArrowRight', 'ArrowLeft'].includes(event.key)) return;

    const isForward = (event.key === 'ArrowRight') === (document.documentElement.dir !== 'rtl');
    const next = tabs[(index + (isForward ? 1 : -1) + tabs.length) % tabs.length];

    event.preventDefault();
    select(next);
    next.focus();
  });
});
