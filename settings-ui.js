(() => {
  const $ = selector => document.querySelector(selector);
  const sidebar = $('.sidebar');
  const shell = $('.app-shell');
  const details = $('.details-panel');

  function setSidebarOpen(open) {
    sidebar.classList.toggle('mobile-open', open);
    $('#sidebarBackdrop').hidden = !open;
  }

  function setDetailsOpen(open) {
    details.classList.toggle('is-hidden', !open);
    details.classList.toggle('open', open);
    shell.classList.toggle('details-hidden', !open);
  }

  function detailsAreOpen() {
    if (details.classList.contains('is-hidden')) return false;
    return !window.matchMedia('(max-width: 1050px)').matches || details.classList.contains('open');
  }

  function showDialog(id) {
    const dialog = $('#' + id);
    if (dialog && !dialog.open) dialog.showModal();
  }

  const allowedThemes = ['default', 'dark', 'snowy', 'starry'];
  function applyTheme(theme) {
    if (!allowedThemes.includes(theme)) theme = 'default';
    model.theme = theme;
    document.documentElement.dataset.theme = theme;
    document.querySelectorAll('input[name="winternetTheme"]').forEach(input => {
      input.checked = input.value === theme;
    });

    const effects = $('#themeEffects');
    effects.replaceChildren();
    if (theme === 'snowy') {
      for (let i = 0; i < 32; i++) {
        const flake = document.createElement('span');
        flake.className = 'snowflake';
        flake.textContent = '❄';
        const duration = 9 + Math.random() * 13;
        flake.style.setProperty('--left', `${Math.random() * 100}%`);
        flake.style.setProperty('--rest-top', `${Math.random() * 100}vh`);
        flake.style.setProperty('--size', `${8 + Math.random() * 12}px`);
        flake.style.setProperty('--opacity', `${0.25 + Math.random() * 0.55}`);
        flake.style.setProperty('--drift', `${-12 + Math.random() * 24}vw`);
        flake.style.setProperty('--duration', `${duration}s`);
        flake.style.setProperty('--delay', `${-Math.random() * duration}s`);
        effects.append(flake);
      }
    } else if (theme === 'starry') {
      for (let i = 0; i < 7; i++) {
        const star = document.createElement('span');
        star.className = 'shooting-star';
        const duration = 5 + Math.random() * 5;
        star.style.setProperty('--left', `${8 + Math.random() * 78}%`);
        star.style.setProperty('--top', `${Math.random() * 40}%`);
        star.style.setProperty('--length', `${55 + Math.random() * 80}px`);
        star.style.setProperty('--duration', `${duration}s`);
        star.style.setProperty('--delay', `${-Math.random() * duration}s`);
        effects.append(star);
      }
    }
    save();
  }

  async function clearAllLocalData() {
    const confirmButton = $('#confirmClearLocal');
    confirmButton.disabled = true;
    confirmButton.textContent = '삭제 중…';
    const projectRef = new URL(WINTERNET_CONFIG.supabaseUrl).hostname.split('.')[0];
    const authStorageKey = `sb-${projectRef}-auth-token`;
    try {
      const { error } = await db.auth.signOut({ scope: 'local' });
      if (error) console.warn('Local sign-out completed with a server response:', error.message);
    } catch (error) {
      console.warn('Local sign-out could not contact Supabase:', error);
    }

    for (const storage of [window.localStorage, window.sessionStorage]) {
      for (const key of Object.keys(storage)) {
        if (key.startsWith('winternet.') || key === authStorageKey) storage.removeItem(key);
      }
    }
    window.location.replace(location.pathname + location.search + '#welcome');
  }

  $('#menuToggle').addEventListener('click', () => setSidebarOpen(true));
  $('#closeSidebar').addEventListener('click', () => setSidebarOpen(false));
  $('#sidebarBackdrop').addEventListener('click', () => setSidebarOpen(false));
  $('#chatInfo').onclick = () => setDetailsOpen(!detailsAreOpen());
  $('#closeDetails').onclick = () => setDetailsOpen(false);

  $('#settingsOpen').addEventListener('click', () => {
    $('#settingsNickname').textContent = model.nickname || '닉네임을 설정해 주세요';
    showDialog('settingsDialog');
  });
  $('#settingsEditName').addEventListener('click', () => {
    $('#settingsDialog').close();
    $('#editName').click();
  });
  $('#settingsExportAll').addEventListener('click', () => {
    $('#settingsDialog').close();
    $('#exportAll').click();
  });
  document.querySelectorAll('input[name="winternetTheme"]').forEach(input => {
    input.addEventListener('change', () => {
      if (input.checked) applyTheme(input.value);
    });
  });
  $('#clearLocalData').addEventListener('click', () => {
    $('#settingsDialog').close();
    showDialog('clearLocalDialog');
  });
  $('#cancelClearLocal').addEventListener('click', () => $('#clearLocalDialog').close());
  $('#confirmClearLocal').addEventListener('click', clearAllLocalData);

  const openPrivacy = () => showDialog('privacyDialog');
  const openPatchNotes = () => showDialog('patchNotesDialog');
  $('#privacyLink').addEventListener('click', openPrivacy);
  $('#settingsPrivacy').addEventListener('click', openPrivacy);
  $('#patchNotesLink').addEventListener('click', openPatchNotes);
  $('#settingsPatchNotes').addEventListener('click', openPatchNotes);

  document.querySelectorAll('[data-close-dialog]').forEach(button => {
    button.addEventListener('click', () => button.closest('dialog').close());
  });
  document.querySelectorAll('dialog.utility-dialog').forEach(dialog => {
    dialog.addEventListener('click', event => {
      if (event.target === dialog) dialog.close();
    });
  });

  sidebar.addEventListener('click', event => {
    if (event.target.closest('.chat-item, .friend-item, #newChat, #joinChat, #settingsOpen, #exportAll')) {
      setSidebarOpen(false);
    }
  });
  window.addEventListener('resize', () => {
    if (!window.matchMedia('(max-width: 700px)').matches) setSidebarOpen(false);
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && sidebar.classList.contains('mobile-open')) setSidebarOpen(false);
  });
  applyTheme(model.theme || 'default');
})();

