

let currentUserId = null;

const socket = io('http://localhost:3000', {
    auth: {
        token: localStorage.getItem('token'),
    },
});


document.addEventListener('DOMContentLoaded', () => {
    getAllmessages();
});

async function getAllmessages() {
    const token = localStorage.getItem('token');
    if (!token) {
        window.location.href = '/login';
        return;
    }

    try {
        const response = await axios.get('http://localhost:3000/chat/messages', {
            headers: { Authorization: token },
        });

        const { data: messages, userId } = response.data;
        currentUserId = userId;

        chatContainer.innerHTML = '';
        messages.forEach((msg) => {
            const isMine = msg.userId === currentUserId;
            appendMessageToUI(msg, isMine);
        });
    } catch (error) {
        console.error('Error loading chat history:', error);
        if (error.response?.status === 401) {
            window.location.href = '/login';
        }
    }
}


const chatForm = document.getElementById('message-form');
const messageInput = document.getElementById('message-input');
const chatContainer = document.getElementById('messages-container');

chatForm.addEventListener('submit', async (e) => {
    e.preventDefault();

    const message = messageInput.value.trim();
    if (!message) return;

    const token = localStorage.getItem('token');

    try {

        socket.emit('new-message', { message, roomName: window.roomName })

        const response = await axios.post(
            'http://localhost:3000/chat/send-message',
            { message: message },
            { headers: { Authorization: token } }
        );

        if (response.status === 201) {
            // Clear input and render the new message in your UI
            messageInput.value = '';
        }
    } catch (error) {
        console.error('Error sending message:', error);
        alert(error.response?.data?.message || 'Could not send message.');
    }
});

function appendMessageToUI(msgObj, isMine = true) {
  const msgDiv = document.createElement('div');
  msgDiv.classList.add('message', isMine ? 'sent' : 'received');
  const bubbleDiv = document.createElement('div');
  bubbleDiv.className = 'bubble';
  const timeString = new Date(msgObj.createdAt || Date.now()).toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
  });

  let mediaHTML = '';
  if (msgObj.mediaUrl) {
    if (msgObj.mediaType?.startsWith('image/')) {
      mediaHTML = `<img src="${msgObj.mediaUrl}" alt="shared image" style="max-width: 220px; border-radius: 8px; display: block; margin-bottom: 4px;" />`;
    } else if (msgObj.mediaType?.startsWith('video/')) {
      mediaHTML = `<video src="${msgObj.mediaUrl}" controls style="max-width: 240px; border-radius: 8px; display: block; margin-bottom: 4px;"></video>`;
    } else {
      mediaHTML = `<a href="${msgObj.mediaUrl}" target="_blank" rel="noopener noreferrer">📄 Download Attachment</a>`;
    }
  }

  const textHTML = msgObj.message ? `<p>${msgObj.message}</p>` : '';

  bubbleDiv.innerHTML = `
    ${mediaHTML}
    ${textHTML}
    <span class="timestamp">${timeString}</span>
  `;

  msgDiv.append(bubbleDiv);
  chatContainer.appendChild(msgDiv);
  chatContainer.scrollTop = chatContainer.scrollHeight;
}


const searchInput = document.getElementById('contact-search');

searchInput.addEventListener('keydown', async (e) => {
    if (e.key === 'Enter') {
        e.preventDefault();
        const currentUserEmail = localStorage.getItem('email');
        const email = e.target.value.trim();

        try {
            const response = await axios.get('http://localhost:3000/chat/verify-email', {
                params: { email },
                headers: { Authorization: localStorage.getItem('token') },
            });

            const roomName = [currentUserEmail, email].sort().join('-');
            window.roomName = roomName;
            socket.emit('join-room', roomName);
            alert('room we join' + email);

        }
        catch (error) {
            window.roomName = null;
            alert(error.response?.data?.message || 'Could not verify email.');
        }
    }
});


const attachBtn = document.getElementById('attach-btn');
const mediaInput = document.getElementById('media-input');

attachBtn.addEventListener('click', () => mediaInput.click());

mediaInput.addEventListener('change', async (e) => {
  const file = e.target.files[0];
  if (!file) return;

  const formData = new FormData();
  formData.append('media', file);
  if (window.roomName) formData.append('roomName', window.roomName);
  if (typeof activeGroupId !== 'undefined' && activeGroupId) {
    formData.append('groupId', activeGroupId);
  }

  try {
    const token = localStorage.getItem('token');
    await axios.post('http://localhost:3000/chat/send-media', formData, {
      headers: {
        Authorization: token,
        'Content-Type': 'multipart/form-data',
      },
    });
    mediaInput.value = ''; // Reset file picker
  } catch (error) {
    console.error('Media upload failed:', error);
    alert(error.response?.data?.message || 'Failed to upload file');
  }
});


const smartRepliesBar = document.getElementById('ai-smart-replies');
const predictiveBar = document.getElementById('ai-predictive-bar');

let typingTimer = null;

// 1. Debounced Predictive Typing while user types
messageInput.addEventListener('input', () => {
  clearTimeout(typingTimer);
  const text = messageInput.value;

  if (text.trim().length < 3) {
    predictiveBar.innerHTML = '';
    return;
  }

  typingTimer = setTimeout(async () => {
    try {
      const token = localStorage.getItem('token');
      const res = await axios.post(
        'http://localhost:3000/ai/predict',
        { text },
        { headers: { Authorization: token } }
      );

      renderPredictiveChips(res.data.suggestions || []);
    } catch (err) {
      console.error('Predictive typing error:', err);
    }
  }, 400); // Wait 400ms after user pauses typing
});

function renderPredictiveChips(suggestions) {
  predictiveBar.innerHTML = '';
  suggestions.forEach((phrase) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'ai-chip predictive-chip';
    btn.textContent = phrase;

    btn.addEventListener('click', () => {
      const needsSpace = messageInput.value.length > 0 && !messageInput.value.endsWith(' ');
      messageInput.value += (needsSpace ? ' ' : '') + phrase + ' ';
      predictiveBar.innerHTML = '';
      messageInput.focus();
    });

    predictiveBar.appendChild(btn);
  });
}

// 2. Smart Replies when receiving a message from another user
async function fetchSmartReplies(incomingText) {
  if (!incomingText) return;
  try {
    const token = localStorage.getItem('token');
    const res = await axios.post(
      'http://localhost:3000/ai/smart-replies',
      { incomingMessage: incomingText },
      { headers: { Authorization: token } }
    );

    renderSmartReplyChips(res.data.replies || []);
  } catch (err) {
    console.error('Smart replies error:', err);
  }
}

function renderSmartReplyChips(replies) {
  smartRepliesBar.innerHTML = '';
  replies.forEach((replyText) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'ai-chip reply-chip';
    btn.textContent = replyText;

    btn.addEventListener('click', () => {
      messageInput.value = replyText;
      smartRepliesBar.innerHTML = '';
      // Auto-submit the quick reply immediately
      chatForm.dispatchEvent(new Event('submit'));
    });

    smartRepliesBar.appendChild(btn);
  });
}



socket.on('connect', () => console.log('✅ socket connected', socket.id));
socket.on('connect_error', (err) => console.log('❌ socket error:', err.message));
socket.onAny((event, ...args) => console.log('📩 received event:', event, args));

socket.on('new-message', (msg) => {
  const isMine = msg.userId === currentUserId;
  appendMessageToUI(msg, isMine);

  if (!isMine && msg.message) {
    fetchSmartReplies(msg.message);
  } else {
    smartRepliesBar.innerHTML = ''; 
  }
});
