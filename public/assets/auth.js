const form = document.getElementById('auth-form');
const message = document.getElementById('auth-error');
async function post(path, data) {
  const response = await fetch(path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
  const result = await response.json();
  if (!response.ok) throw new Error(response.status === 429 ? 'Too many attempts. Please wait a minute before trying again.' : result.message || result.error || 'Unable to sign in. Please try again.');
  return result;
}
form.addEventListener('submit', async event => {
  event.preventDefault();
  const submit = document.getElementById('auth-submit');
  message.hidden = true;
  submit.disabled = true;
  try {
    if (form.dataset.mode === 'login') {
      await post('/api/auth/sign-in/email', { email: document.getElementById('email').value.trim(), password: document.getElementById('password').value, rememberMe: false });
    } else {
      const currentPassword = document.getElementById('password').value;
      const newPassword = document.getElementById('new-password').value;
      if (newPassword !== document.getElementById('confirm-password').value) throw new Error('The new passwords do not match.');
      if (currentPassword === newPassword) throw new Error('Choose a password different from your temporary password.');
      await post('/api/auth/change-password', { currentPassword, newPassword, revokeOtherSessions: true });
    }
    window.location.assign('/');
  } catch (error) { message.textContent = error.message; message.hidden = false; } finally { submit.disabled = false; }
});
document.getElementById('auth-submit').disabled = false;
if (form.dataset.mode === 'password') {
  fetch('/api/session').then(async response => {
    if (!response.ok) { window.location.replace('/login.html'); return; }
    const { user } = await response.json();
    document.getElementById('account-email').textContent = user.email;
    if (!user.mustChangePassword) document.getElementById('password-intro').textContent = 'Choose a new password with at least 12 characters. Your other sessions will be signed out.';
  }).catch(() => { message.textContent = 'Unable to load your account. Please refresh the page.'; message.hidden = false; });
  document.getElementById('auth-signout').onclick = async () => {
    try { await post('/api/auth/sign-out', {}); window.location.assign('/login.html'); }
    catch (error) { message.textContent = error.message; message.hidden = false; }
  };
}
