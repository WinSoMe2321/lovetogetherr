let localStream;
let peerConnection;
let socket;
let username;

function initVideoCall(socketConnection, userName) {
    socket = socketConnection;
    username = userName;
    
    const localVideo = document.getElementById('localVideo');
    const remoteVideo = document.getElementById('remoteVideo');
    
    // Get user media
    navigator.mediaDevices.getUserMedia({ video: true, audio: true })
        .then(stream => {
            localStream = stream;
            localVideo.srcObject = stream;
            
            // Create peer connection
            createPeerConnection();
            
            // Signal that we're ready for call
            socket.emit('readyForCall', { username });
        })
        .catch(error => {
            console.error('Error accessing media devices:', error);
        });
    
    // Handle incoming ICE candidates
    socket.on('iceCandidate', candidate => {
        if (peerConnection) {
            peerConnection.addIceCandidate(new RTCIceCandidate(candidate))
                .catch(e => console.error('Error adding ICE candidate:', e));
        }
    });
    
    // Handle incoming offer
    socket.on('offer', async (offer) => {
        if (!peerConnection) createPeerConnection();
        
        await peerConnection.setRemoteDescription(new RTCSessionDescription(offer));
        const answer = await peerConnection.createAnswer();
        await peerConnection.setLocalDescription(answer);
        
        socket.emit('answer', { answer, username });
    });
    
    // Handle incoming answer
    socket.on('answer', answer => {
        if (peerConnection) {
            peerConnection.setRemoteDescription(new RTCSessionDescription(answer))
                .catch(e => console.error('Error setting remote description:', e));
        }
    });
}

function createPeerConnection() {
    const configuration = {
        iceServers: [
            { urls: 'stun:stun.l.google.com:19302' },
            { urls: 'stun:stun1.l.google.com:19302' }
        ]
    };
    
    peerConnection = new RTCPeerConnection(configuration);
    const remoteVideo = document.getElementById('remoteVideo');
    
    // Add local stream to connection
    localStream.getTracks().forEach(track => {
        peerConnection.addTrack(track, localStream);
    });
    
    // Handle remote stream
    peerConnection.ontrack = event => {
        remoteVideo.srcObject = event.streams[0];
    };
    
    // Handle ICE candidates
    peerConnection.onicecandidate = event => {
        if (event.candidate) {
            socket.emit('iceCandidate', { 
                candidate: event.candidate,
                username 
            });
        }
    };
    
    // For the first user to join, they'll create an offer
    socket.on('userJoined', async (joinedUsername) => {
        if (peerConnection.signalingState !== 'stable') return;
        
        const offer = await peerConnection.createOffer();
        await peerConnection.setLocalDescription(offer);
        
        socket.emit('offer', { offer, username });
    });
}