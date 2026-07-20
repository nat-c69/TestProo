function toggleModal(id) {
  const el = document.getElementById(id);
  if (!el) return;
  el.style.display = el.style.display === 'none' ? 'flex' : 'none';
}

document.addEventListener('click', (e) => {
  if (e.target.classList.contains('modal-backdrop')) {
    e.target.style.display = 'none';
  }
});

// Progress bar widths animate in on load
document.querySelectorAll('.bar-fill, .shc-fill, .mini-fill, .inline-fill').forEach(el => {
  const w = el.style.width;
  el.style.width = '0';
  requestAnimationFrame(() => {
    el.style.transition = 'width 0.6s cubic-bezier(0.4,0,0.2,1)';
    el.style.width = w;
  });
});

const chatInput  = document.getElementById('chat-input');
const chatSend   = document.getElementById('chat-send');
const chatWindow = document.getElementById('chat-messages');

if (chatInput && chatSend) {
  function appendBubble(text, role) {
    const bubble = document.createElement('div');
    bubble.className = `chat-bubble ${role}`;
    const content = document.createElement('div');
    content.className = 'bubble-content';
    content.style.whiteSpace = 'pre-wrap';
    content.textContent = text;
    bubble.appendChild(content);
    chatWindow.appendChild(bubble);
    chatWindow.scrollTop = chatWindow.scrollHeight;
  }

  function appendTyping() {
    const bubble = document.createElement('div');
    bubble.className = 'chat-bubble bot typing-bubble';
    bubble.innerHTML = '<div class="bubble-content"><span class="typing-dot"></span><span class="typing-dot"></span><span class="typing-dot"></span></div>';
    chatWindow.appendChild(bubble);
    chatWindow.scrollTop = chatWindow.scrollHeight;
    return bubble;
  }

  async function sendMessage() {
    const text = chatInput.value.trim();
    if (!text) return;

    appendBubble(text, 'user');
    chatInput.value = '';
    chatInput.disabled = true;
    chatSend.disabled = true;

    const typingBubble = appendTyping();

    try {
      const res = await fetch('/chatbot/message', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: text }),
      });
      const data = await res.json();
      typingBubble.remove();
      appendBubble(data.reply, 'bot');
    } catch {
      typingBubble.remove();
      appendBubble('Something went wrong. Please try again.', 'bot');
    } finally {
      chatInput.disabled = false;
      chatSend.disabled = false;
      chatInput.focus();
    }
  }

  chatSend.addEventListener('click', sendMessage);
  chatInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') sendMessage();
  });
}
