(() => {
  const $ = selector => document.querySelector(selector);
  const appShell = $('.app-shell');
  const welcomePage = $('#welcomePage');
  const helpPage = $('#helpPage');
  const seenKey = 'winternet.seen-intro';

  function route() {
    const name = location.hash.slice(1).toLowerCase();
    const isWelcome = name === 'welcome';
    const isHelp = name === 'help';
    const showGuide = isWelcome || isHelp;
    document.title = isWelcome ? '처음 방문 안내 — Winternet' : isHelp ? '도움말 — Winternet' : 'Winternet — 겨울처럼 고요한 대화';
    appShell.hidden = showGuide;
    welcomePage.hidden = !isWelcome;
    helpPage.hidden = !isHelp;

    if (showGuide) {
      window.scrollTo(0, 0);
      if (isWelcome) welcomePage.scrollTop = 0;
      if (isHelp) helpPage.scrollTop = 0;
      return;
    }

    localStorage.setItem(seenKey, '1');
    if (!window.winternetBootStarted) {
      window.winternetBootStarted = true;
      boot();
    }
  }

  function startChat() {
    localStorage.setItem(seenKey, '1');
    history.replaceState(null, '', location.pathname + location.search + '#chat');
    route();
  }

  $('#welcomeStart').addEventListener('click', startChat);
  $('#helpBack').addEventListener('click', startChat);
  $('#helpLink').addEventListener('click', () => { location.hash = 'help'; });
  $('#showWelcomeAgain').addEventListener('click', () => { location.hash = 'welcome'; });
  $('#helpPrivacy').addEventListener('click', () => $('#privacyDialog').showModal());
  window.addEventListener('hashchange', route);
  route();
})();

