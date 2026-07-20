async function handleInvite(btn, action) {
  const notifId = btn.dataset.id;
  const url = `/notifications/${notifId}/${action}-invite`;
  const container = btn.closest('.notif-invite-actions');
  const notifItem = btn.closest('.notif-item');

  btn.disabled = true;

  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
    });
    const data = await res.json();

    if (data.ok) {
      const label = document.createElement('span');
      label.className = action === 'accept'
        ? 'invite-result-accepted'
        : 'invite-result-declined';
      label.textContent = action === 'accept' ? '✔ Accepted' : '✘ Declined';
      container.replaceWith(label);

      notifItem.classList.remove('notif-unread');

      const badge = document.querySelector('#notif-badge');
      if (badge) {
        const count = parseInt(badge.textContent || '0') - 1;
        if (count > 0) {
          badge.textContent = count;
        } else {
          badge.style.display = 'none';
        }
      }
    } else {
      alert(data.error || 'Something went wrong. Please try again.');
      btn.disabled = false;
    }
  } catch (e) {
    alert('Network error. Please try again.');
    btn.disabled = false;
  }
}

function getCheckedBoxes() {
  return Array.from(document.querySelectorAll('.notif-checkbox:checked'));
}

function updateDeleteBtn() {
  const btn = document.getElementById('delete-selected-btn');
  const selectAll = document.getElementById('select-all-cb');
  if (!btn) return;

  const checked = getCheckedBoxes();
  const all = document.querySelectorAll('.notif-checkbox');

  btn.disabled = checked.length === 0;
  btn.textContent = checked.length > 0
    ? `✕ Delete selected (${checked.length})`
    : '✕ Delete selected';

  if (selectAll) {
    selectAll.checked = all.length > 0 && checked.length === all.length;
    selectAll.indeterminate = checked.length > 0 && checked.length < all.length;
  }
}

function toggleSelectAll(masterCb) {
  document.querySelectorAll('.notif-checkbox').forEach(cb => {
    cb.checked = masterCb.checked;
  });
  updateDeleteBtn();
}

async function deleteSelected() {
  const checked = getCheckedBoxes();
  if (!checked.length) return;

  const ids = checked.map(cb => parseInt(cb.value));
  const btn = document.getElementById('delete-selected-btn');
  btn.disabled = true;
  btn.textContent = 'Deleting…';

  try {
    const res = await fetch('/notifications/delete-selected', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ids }),
    });
    const data = await res.json();

    if (data.ok) {
      checked.forEach(cb => {
        cb.closest('.notif-item').remove();
      });

      const list = document.getElementById('notif-list');
      if (list && !list.querySelector('.notif-item')) {
        list.remove();
        const empty = document.createElement('p');
        empty.className = 'empty-state';
        empty.textContent = 'No notifications yet.';
        document.querySelector('.app-content').appendChild(empty);

        const toolbar = document.querySelector('.notif-toolbar');
        if (toolbar) toolbar.style.display = 'none';
      }

      const selectAll = document.getElementById('select-all-cb');
      if (selectAll) selectAll.checked = false;
      updateDeleteBtn();
    } else {
      alert(data.error || 'Delete failed. Please try again.');
      btn.disabled = false;
      btn.textContent = `✕ Delete selected (${ids.length})`;
    }
  } catch (e) {
    alert('Network error. Please try again.');
    btn.disabled = false;
    btn.textContent = `✕ Delete selected (${ids.length})`;
  }
}
