function initChat(socket, username) {
    const messageInput = document.getElementById('messageInput');
    const sendButton = document.getElementById('sendMessage');
    const chatMessages = document.getElementById('chatMessages');
    
    function sendMessage() {
        const messageText = messageInput.value.trim();
        if (messageText) {
            const message = {
                text: messageText,
                sender: username,
                timestamp: new Date().getTime()
            };
            
            socket.emit('sendMessage', message);
            displayMessage(message, true);
            messageInput.value = '';
        }
    }
    
    sendButton.addEventListener('click', sendMessage);
    messageInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') {
            sendMessage();
        }
    });
    
    socket.on('newMessage', (message) => {
        displayMessage(message, false);
    });
    
    function displayMessage(message, isOwnMessage) {
        const messageElement = document.createElement('div');
        messageElement.className = 'chat-message';
        messageElement.textContent = `${message.sender}: ${message.text}`;
        
        if (isOwnMessage) {
            messageElement.style.marginLeft = 'auto';
            messageElement.style.backgroundColor = 'rgba(255, 20, 147, 0.3)';
        }
        
        chatMessages.appendChild(messageElement);
        
        // Show message
        setTimeout(() => {
            messageElement.classList.add('show');
        }, 10);
        
        // Remove message after 5 seconds
        setTimeout(() => {
            messageElement.classList.add('fade-out');
            setTimeout(() => {
                messageElement.remove();
            }, 300);
        }, 5000);
    }
}