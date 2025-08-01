let socket;
let isHost = false;
let videoPlayer;

function initVideoSync(socketConnection) {
    socket = socketConnection;
    videoPlayer = document.getElementById('moviePlayer');
    
    // Check if we're the first to join (host)
    socket.on('roomJoined', () => {
        const uploadForm = document.getElementById('uploadForm');
        const uploadSection = document.getElementById('uploadSection');
        
        // Only show upload section for the host
        socket.emit('checkHost', {}, (response) => {
            isHost = response.isHost;
            uploadSection.style.display = isHost ? 'block' : 'none';
        });
        
        if (isHost) {
            uploadForm.addEventListener('submit', handleUpload);
        }
    });
    
    // Handle video actions from host
    socket.on('videoAction', (action) => {
        if (!isHost) {
            switch (action.type) {
                case 'play':
                    videoPlayer.play().catch(e => console.log('Auto-play prevented'));
                    break;
                case 'pause':
                    videoPlayer.pause();
                    break;
                case 'seek':
                    if (Math.abs(videoPlayer.currentTime - action.time) > 0.5) {
                        videoPlayer.currentTime = action.time;
                    }
                    break;
            }
        }
    });
    
    // Get initial video state if available
    socket.on('videoState', (state) => {
        if (state.src) {
            videoPlayer.src = state.src;
            if (state.playing) {
                videoPlayer.play().catch(e => console.log('Auto-play prevented'));
            } else {
                videoPlayer.pause();
            }
            videoPlayer.currentTime = state.time;
        }
    });
    
    // Event listeners for host controls
    if (isHost) {
        videoPlayer.addEventListener('play', () => {
            socket.emit('videoAction', { type: 'play' });
        });
        
        videoPlayer.addEventListener('pause', () => {
            socket.emit('videoAction', { type: 'pause' });
        });
        
        videoPlayer.addEventListener('seeked', () => {
            socket.emit('videoAction', { 
                type: 'seek', 
                time: videoPlayer.currentTime 
            });
        });
    }
}

function handleUpload(e) {
    e.preventDefault();
    const fileInput = document.getElementById('movieUpload');
    const file = fileInput.files[0];
    
    if (!file) return;
    
    const formData = new FormData();
    formData.append('movie', file);
    
    fetch('/upload', {
        method: 'POST',
        body: formData
    })
    .then(response => response.json())
    .then(data => {
        videoPlayer.src = data.filePath;
        videoPlayer.load();
        
        // Notify all clients about the new video
        socket.emit('videoAction', { 
            type: 'load', 
            src: data.filePath 
        });
        
        // Enable controls for host
        videoPlayer.controls = true;
    })
    .catch(error => {
        console.error('Upload error:', error);
    });
}