document.addEventListener('DOMContentLoaded', () => {
    const loginForm = document.getElementById('loginForm');
    const loginOverlay = document.getElementById('loginOverlay');
    const mainContainer = document.getElementById('mainContainer');
    const errorMessage = document.getElementById('errorMessage');
    const currentUserElement = document.getElementById('currentUser');
    const otherUserElement = document.getElementById('otherUser');
    
    // Initialize particles.js
    particlesJS('particles-js', {
        particles: {
            number: { value: 30, density: { enable: true, value_area: 800 } },
            color: { value: "#ff69b4" },
            shape: { type: "circle" },
            opacity: { value: 0.5, random: true },
            size: { value: 5, random: true },
            line_linked: { enable: true, distance: 150, color: "#ff69b4", opacity: 0.4, width: 1 },
            move: { enable: true, speed: 2, direction: "none", random: true, straight: false, out_mode: "out" }
        },
        interactivity: {
            detect_on: "canvas",
            events: {
                onhover: { enable: true, mode: "repulse" },
                onclick: { enable: true, mode: "push" }
            }
        }
    });

    loginForm.addEventListener('submit', (e) => {
        e.preventDefault();
        
        const username = document.getElementById('username').value.trim();
        const password = document.getElementById('password').value;
        
        if (!username) {
            errorMessage.textContent = 'Please enter your name';
            return;
        }
        
        // Connect to Socket.IO
        const socket = io();
        
        socket.on('connect', () => {
            socket.emit('joinRoom', { 
                password: password, 
                username: username 
            });
        });
        
        socket.on('passwordError', (message) => {
            errorMessage.textContent = message;
        });
        
        socket.on('roomJoined', (data) => {
            // Successfully joined the room
            currentUserElement.textContent = `You: ${data.username}`;
            loginOverlay.style.display = 'none';
            mainContainer.style.display = 'flex';
            
            // Initialize other components
            initVideoSync(socket);
            initVideoCall(socket, data.username);
            initChat(socket, data.username);
        });
        
        socket.on('userJoined', (username) => {
            otherUserElement.textContent = `Partner: ${username}`;
        });
    });
});