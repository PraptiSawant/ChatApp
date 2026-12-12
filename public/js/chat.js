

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

    bubbleDiv.innerHTML = `<p>${msgObj.message}</p>
    <span class="timestamp">${timeString}</span>`;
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


socket.on('connect', () => console.log('✅ socket connected', socket.id));
socket.on('connect_error', (err) => console.log('❌ socket error:', err.message));
socket.onAny((event, ...args) => console.log('📩 received event:', event, args));

socket.on('new-message', (msg) => {
    const isMine = msg.userId === currentUserId;
    appendMessageToUI(msg, isMine);
});
