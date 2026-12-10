document.getElementById('system-nav').addEventListener('click', loadUsers);
async function loadUsers() {
  const error = document.getElementById('users-error');
  error.hidden = true;
  try {
    const response = await fetch('/api/admin/users');
    if (!response.ok) throw new Error('Unable to load demo accounts. Please check your session.');
    const { users } = await response.json();
    const list = document.getElementById('demo-users');
    list.replaceChildren();
    for (const user of users) {
      const row = document.createElement('div'); row.className = 'user-row';
      const info = document.createElement('div');
      const name = document.createElement('strong'); name.textContent = user.name;
      const email = document.createElement('span'); email.textContent = user.email;
      const status = document.createElement('small'); status.textContent = (user.role === 'super_admin' ? 'Super administrator' : 'Payroll viewer') + ' · ' + (user.mustChangePassword ? 'Password change required' : 'Password set');
      info.append(name, email, status); row.append(info);
      if (user.id !== window.demoUser?.id) {
        const button = document.createElement('button'); button.className = 'plain'; button.type = 'button'; button.textContent = 'Reset temporary password';
        button.onclick = async () => {
          if (!window.confirm('Reset the password for ' + user.email + '? Their active sessions will be signed out.')) return;
          button.disabled = true;
          try {
            const reset = await fetch('/api/admin/reset-password', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ userId: user.id }) });
            const data = await reset.json();
            if (!reset.ok) throw new Error(data.error || 'Password reset failed.');
            document.getElementById('reset-email').textContent = data.email;
            document.getElementById('reset-password').textContent = data.temporaryPassword;
            document.getElementById('reset-expiry').textContent = 'Expires: ' + new Date(data.expiresAt).toLocaleString();
            document.getElementById('reset-result').hidden = false;
            await loadUsers();
          } catch (failure) { error.textContent = failure.message; error.hidden = false; } finally { button.disabled = false; }
        };
        row.append(button);
      }
      list.append(row);
    }
  } catch (failure) { error.textContent = failure.message; error.hidden = false; }
}
document.getElementById('dismiss-password').onclick = () => {
  document.getElementById('reset-password').textContent = '';
  document.getElementById('reset-result').hidden = true;
};
