(() => {
  const bar = document.querySelector('#roomInviteBar');
  const codeEl = document.querySelector('#inviteCodeText');
  const previousAlert = window.alert.bind(window);
  const show = code => {
    if (!code) return;
    codeEl.textContent = code;
    bar.hidden = false;
    localStorage.setItem('winternet.last-invite-code', code);
  };
  window.alert = message => {
    const match = String(message).match(/\b[A-F0-9]{32}\b/);
    if (match) show(match[0]);
    else previousAlert(message);
  };
  document.querySelector('#copyInviteCode').addEventListener('click', async () => {
    const code = codeEl.textContent;
    try {
      await navigator.clipboard.writeText(code);
    } catch {
      const field = document.createElement('textarea');
      field.value = code;
      field.style.position = 'fixed';
      field.style.opacity = '0';
      document.body.append(field);
      field.select();
      document.execCommand('copy');
      field.remove();
    }
    document.querySelector('#copyInviteCode').textContent = '복사했어요 ✓';
  });
  document.querySelector('#hideInviteCode').addEventListener('click', () => {
    bar.hidden = true;
    localStorage.removeItem('winternet.last-invite-code');
  });
  const saved = localStorage.getItem('winternet.last-invite-code');
  if (saved) show(saved);
})();

