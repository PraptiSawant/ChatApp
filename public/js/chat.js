

let currentUserId = null;

let activeGroupId = null;

const groupList = document.getElementById('group-list');
const groupModal = document.getElementById('group-modal');
const openGroupModalBtn = document.getElementById('open-group-modal-btn');
const closeGroupModalBtn = document.getElementById('close-group-modal-btn');
const createGroupForm = document.getElementById('create-group-form');
const groupNameInput = document.getElementById('group-name-input');
const groupMembersList = document.getElementById('group-members-list');

const socket = io('http://localhost:3000', {
    auth: {
        token: localStorage.getItem('token'),
    },
});

document.addEventListener('DOMContentLoaded', () => {
    loadSidebarUsers();
    loadUserGroups();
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

let selectedReceiverId = null;

chatForm.addEventListener('submit', async (e) => {
    e.preventDefault();

    const message = messageInput.value.trim();
    if (!message) return;

    // 1. Group Chat Flow
    if (activeGroupId) {
        socket.emit('group-message', { groupId: activeGroupId, message });
        messageInput.value = '';
        predictiveBar.innerHTML = '';
        smartRepliesBar.innerHTML = '';
        return;
    }

    if (!selectedReceiverId) return;

    try {
        socket.emit('new-message', { message, roomName: window.roomName });
        
        const token = localStorage.getItem('token');

        const response = await axios.post(
            'http://localhost:3000/chat/send-message',
            { message, receiverId: selectedReceiverId },
            { headers: { Authorization: token } }
        );

        if (response.status === 201) {
            messageInput.value = '';
            predictiveBar.innerHTML = '';
            smartRepliesBar.innerHTML = '';
        }
    } catch (error) {
        console.error('Error sending message:', error);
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

    const senderName = msgObj.Sender?.name || msgObj.senderName;
    const senderHTML =
        !isMine && senderName
            ? `<span class="sender-name" style="display: block; font-size: 11px; font-weight: 600; color: #818cf8; margin-bottom: 3px;">${senderName}</span>`
            : '';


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
    ${senderHTML}
    ${mediaHTML}
    ${textHTML}
    <span class="timestamp">${timeString}</span>
  `;

    msgDiv.append(bubbleDiv);
    chatContainer.appendChild(msgDiv);
    chatContainer.scrollTop = chatContainer.scrollHeight;
}


const searchInput = document.getElementById('contact-search');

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


const chatList = document.getElementById('chat-list');
const activeAvatar = document.getElementById('active-avatar');
const activeName = document.getElementById('active-name');
const activeStatus = document.getElementById('active-status');

let allUsers = [];

// Helper to get 2-letter initials (e.g., "Aarav Sharma" -> "AS")
function getInitials(name = '') {
    return name
        .trim()
        .split(/\s+/)
        .map((part) => part[0]?.toUpperCase() || '')
        .slice(0, 2)
        .join('') || '?';
}

// 1. Fetch & display all users in the sidebar
async function loadSidebarUsers() {
    const token = localStorage.getItem('token');
    if (!token) return;

    try {
        const res = await axios.get('http://localhost:3000/user/all', {
            headers: { Authorization: token },
        });

        allUsers = res.data.data || [];

        // Update top-left current user avatar initial
        if (res.data.currentUser?.name) {
            const currentUserAvatar = document.querySelector('.avatar.current-user');
            if (currentUserAvatar) {
                currentUserAvatar.textContent = getInitials(res.data.currentUser.name);
            }
        }

        renderSidebarList(allUsers);
    } catch (error) {
        console.error('Error loading sidebar users:', error);
    }
}

// 2. Render user items using your exact .chat-item CSS classes
function renderSidebarList(users) {
    chatList.innerHTML = '';

    if (users.length === 0) {
        chatList.innerHTML = '<li style="padding: 16px; color: #94a3b8;">No users found</li>';
        return;
    }

    users.forEach((user) => {
        const li = document.createElement('li');
        li.className = 'chat-item';
        li.dataset.userId = user.id;
        li.dataset.email = user.email;

        const initials = getInitials(user.name);

        li.innerHTML = `
      <div class="avatar">${initials}</div>
      <div class="chat-meta">
        <div class="chat-top">
          <span class="chat-name">${user.name}</span>
          <span class="chat-time"></span>
        </div>
        <p class="chat-preview">${user.email}</p>
      </div>
    `;

        li.addEventListener('click', () => handleSelectUser(user, li));
        chatList.appendChild(li);
    });
}

async function handleSelectUser(user, clickedLi) {
    activeGroupId = null;
    document.querySelectorAll('.chat-item').forEach((item) => item.classList.remove('active'));
    if (clickedLi) clickedLi.classList.add('active');

    activeAvatar.textContent = getInitials(user.name);
    activeName.textContent = user.name;
    activeStatus.textContent = user.email;

    selectedReceiverId = user.id;

    const currentUserEmail = localStorage.getItem('email');


    const roomName = [currentUserEmail, user.email].sort().join('-');
    window.roomName = roomName;
    socket.emit('join-room', roomName);

    await getMessagesForUser(selectedReceiverId);
}

async function getMessagesForUser(receiverId) {
    const token = localStorage.getItem('token');
    if (!token) {
        window.location.href = '/login';
        return;
    }

    try {
        const response = await axios.get('http://localhost:3000/chat/messages', {
            params: { receiverId },
            headers: { Authorization: token },
        });

        const { data: messages, userId } = response.data;
        currentUserId = userId;

        chatContainer.innerHTML = ''; // Clears welcome screen
        messages.forEach((msg) => {
            const isMine = msg.userId === currentUserId;
            appendMessageToUI(msg, isMine);
        });
    } catch (error) {
        console.error('Error loading messages:', error);
    }
}


// 4. Live filter sidebar list when typing in search bar
searchInput.addEventListener('input', (e) => {
    const query = e.target.value.trim().toLowerCase();
    const filtered = allUsers.filter(
        (u) => u.name.toLowerCase().includes(query) || u.email.toLowerCase().includes(query)
    );
    renderSidebarList(filtered);
});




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



// 1. Load user's groups on startup (call inside DOMContentLoaded alongside loadSidebarUsers())
async function loadUserGroups() {
    const token = localStorage.getItem('token');
    if (!token) return;

    try {
        const res = await axios.get('http://localhost:3000/group/my-groups', {
            headers: { Authorization: token },
        });

        const groups = res.data.data || [];
        groupList.innerHTML = '';

        groups.forEach((group) => {
            const li = document.createElement('li');
            li.className = 'chat-item';
            li.innerHTML = `
        <div class="avatar" style="background: #4f46e5;">${getInitials(group.name)}</div>
        <div class="chat-meta">
          <div class="chat-top">
            <span class="chat-name">${group.name}</span>
          </div>
          <p class="chat-preview">Group Chat</p>
        </div>
      `;

            li.addEventListener('click', () => handleSelectGroup(group, li));
            groupList.appendChild(li);
        });
    } catch (error) {
        console.error('Error loading groups:', error);
    }
}

// 2. Open modal & populate checkboxes from allUsers
openGroupModalBtn.addEventListener('click', () => {
    groupMembersList.innerHTML = '';

    if (allUsers.length === 0) {
        groupMembersList.innerHTML = '<p style="color: #94a3b8; font-size: 13px;">No other users available</p>';
    } else {
        allUsers.forEach((user) => {
            const label = document.createElement('label');
            label.style.cssText = 'display: flex; align-items: center; gap: 8px; padding: 6px 4px; cursor: pointer;';
            label.innerHTML = `
        <input type="checkbox" value="${user.id}" />
        <span>${user.name} <small style="color: #94a3b8;">(${user.email})</small></span>
      `;
            groupMembersList.appendChild(label);
        });
    }

    groupModal.style.display = 'flex';
});

closeGroupModalBtn.addEventListener('click', () => {
    groupModal.style.display = 'none';
});

// 3. Create group on form submit
createGroupForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const name = groupNameInput.value.trim();
    if (!name) return;

    const memberIds = Array.from(groupMembersList.querySelectorAll('input:checked')).map((cb) =>
        Number(cb.value)
    );

    try {
        const token = localStorage.getItem('token');
        await axios.post(
            'http://localhost:3000/group/create',
            { name, memberIds },
            { headers: { Authorization: token } }
        );

        groupNameInput.value = '';
        groupModal.style.display = 'none';
        await loadUserGroups(); // Refresh sidebar group list immediately
    } catch (error) {
        console.error('Error creating group:', error);
        alert(error.response?.data?.message || 'Failed to create group');
    }
});

// 4. Clicking a group in the sidebar loads its messages & joins its Socket.IO room
async function handleSelectGroup(group, clickedLi) {
    document.querySelectorAll('.chat-item').forEach((item) => item.classList.remove('active'));
    if (clickedLi) clickedLi.classList.add('active');

    // Switch state from 1-on-1 chat to group chat
    selectedReceiverId = null;
    window.roomName = null;
    activeGroupId = group.id;

    activeAvatar.textContent = getInitials(group.name);
    activeName.textContent = group.name;
    activeStatus.textContent = 'Group Conversation';

    socket.emit('join-group', group.id);

    try {
        const token = localStorage.getItem('token');
        const res = await axios.get(`http://localhost:3000/group/${group.id}/messages`, {
            headers: { Authorization: token },
        });

        const { data: messages, userId } = res.data;
        currentUserId = userId;

        chatContainer.innerHTML = '';
        messages.forEach((msg) => {
            const isMine = msg.userId === currentUserId;
            appendMessageToUI(msg, isMine);
        });
    } catch (error) {
        console.error('Error loading group messages:', error);
    }
}

// 5. Listen for live incoming group messages
socket.on('group-message', (msg) => {
    if (Number(msg.groupId) !== Number(activeGroupId)) return;
    const isMine = msg.userId === currentUserId;
    appendMessageToUI(msg, isMine);
});
