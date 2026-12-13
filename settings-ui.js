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
})();

