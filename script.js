document.addEventListener('DOMContentLoaded', function() {
    // ========== ELEMENTS ==========
    const modeMicBtn = document.getElementById('modeMic');
    const modeTTSBtn = document.getElementById('modeTTS');
    const panelMic = document.getElementById('panelMic');
    const panelTTS = document.getElementById('panelTTS');
    const recordBtn = document.getElementById('recordBtn');
    const stopBtn = document.getElementById('stopBtn');
    const audioPreview = document.getElementById('audioPreview');
    const textInput = document.getElementById('textInput');
    const generateBtn = document.getElementById('generateBtn');
    const charCards = document.querySelectorAll('.char-card');
    const pitchSlider = document.getElementById('pitchSlider');
    const pitchValue = document.getElementById('pitchValue');
    const playBtn = document.getElementById('playBtn');
    const downloadBtn = document.getElementById('downloadBtn');
    const statusBox = document.getElementById('statusBox');
    const statusText = document.getElementById('statusText');

    // ========== STATE ==========
    let mediaRecorder = null;
    let audioChunks = [];
    let audioBlob = null;
    let currentVoice = 'tsundere';
    let currentAudio = null;
    let isRecording = false;
    let ttsAudioUrl = null; // Untuk menyimpan audio hasil TTS

    // ========== VOICE PRESETS ==========
    const voicePresets = {
        tsundere: {
            pitch: 1.7,
            rate: 1.0,
            lang: 'ja-JP',
            name: 'Tsundere',
            style: "B-baka!"
        },
        kawaii: {
            pitch: 2.2,
            rate: 1.1,
            lang: 'ja-JP',
            name: 'Kawaii',
            style: 'Nyaa~ kawaii!'
        },
        yandere: {
            pitch: 0.9,
            rate:0.9,
            lang: 'ja-JP',
            name: 'Yandere',
            style: 'Aku akan selalu bersamamu...'
        },
        oneesan: {
            pitch: 1.3,
            rate: 0.95,
            lang: 'ja-JP',
            name: 'Oneesan',
            style: 'Ara ara~'
        }
    };

    // ========== MODE SWITCHER ==========
    modeMicBtn.addEventListener('click', () => {
        modeMicBtn.classList.add('active');
        modeTTSBtn.classList.remove('active');
        panelMic.classList.add('active');
        panelTTS.classList.remove('active');
        updateStatus('Mode: Rekam Mikrofon. Tekan REKAM SUARA.');
    });

    modeTTSBtn.addEventListener('click', () => {
        modeTTSBtn.classList.add('active');
        modeMicBtn.classList.remove('active');
        panelTTS.classList.add('active');
        panelMic.classList.remove('active');
        updateStatus('Mode: Text-to-Speech. Ketik teks lalu GENERATE SUARA.');
    });

    // ========== CHARACTER SELECTION ==========
    charCards.forEach(card => {
        card.addEventListener('click', () => {
            charCards.forEach(c => c.classList.remove('active'));
            card.classList.add('active');
            currentVoice = card.dataset.voice;
            updateStatus(`Karakter: ${voicePresets[currentVoice].name}`);
            
            // Update pitch slider sesuai preset
            const presetPitch = voicePresets[currentVoice].pitch;
            pitchSlider.value = presetPitch;
            pitchValue.textContent = presetPitch;
        });
    });

    // ========== PITCH SLIDER ==========
    pitchSlider.addEventListener('input', () => {
        pitchValue.textContent = pitchSlider.value;
    });

    // ========== RECORDING FUNCTIONS ==========
    recordBtn.addEventListener('click', async () => {
        try {
            updateStatus('Mengakses mikrofon...');
            
            const stream = await navigator.mediaDevices.getUserMedia({ 
                audio: true
            });
            
            mediaRecorder = new MediaRecorder(stream);
            audioChunks = [];
            
            mediaRecorder.ondataavailable = (event) => {
                if (event.data.size > 0) {
                    audioChunks.push(event.data);
                }
            };
            
            mediaRecorder.onstop = () => {
                audioBlob = new Blob(audioChunks, { type: 'audio/webm' });
                const audioUrl = URL.createObjectURL(audioBlob);
                audioPreview.src = audioUrl;
                ttsAudioUrl = null; // Reset TTS
                
                playBtn.disabled = false;
                downloadBtn.disabled = false;
                
                updateStatus('✅ Rekaman selesai! Tekan PLAY.');
                
                stream.getTracks().forEach(track => track.stop());
            };
            
            mediaRecorder.start();
            isRecording = true;
            recordBtn.disabled = true;
            stopBtn.disabled = false;
            updateStatus('🎤🔴 REKAMAN BERJALAN... bicara sekarang!');
            
        } catch (error) {
            updateStatus(`❌ Error: ${error.message}`);
            console.error('Recording error:', error);
        }
    });

    stopBtn.addEventListener('click', () => {
        if (mediaRecorder && isRecording) {
            mediaRecorder.stop();
            isRecording = false;
            recordBtn.disabled = false;
            stopBtn.disabled = true;
            updateStatus('⏹️ Mengolah rekaman...');
        }
    });

    // ========== TEXT-TO-SPEECH FIXED ==========
    generateBtn.addEventListener('click', () => {
        const text = textInput.value.trim();
        if (!text) {
            updateStatus('❌ Masukkan teks terlebih dahulu!');
            return;
        }
        
        if (!window.speechSynthesis) {
            updateStatus('❌ Browser tidak mendukung Text-to-Speech!');
            return;
        }
        
        updateStatus('Membuat suara waifu...');
        
        // Gunakan Web Speech API langsung
        speakWithTTS(text);
    });

    function speakWithTTS(text) {
        // Cancel previous speech
        speechSynthesis.cancel();
        
        // Create utterance
        const utterance = new SpeechSynthesisUtterance(text);
        
        // Set properties
        utterance.pitch = parseFloat(pitchSlider.value);
        utterance.rate = voicePresets[currentVoice].rate;
        utterance.lang = voicePresets[currentVoice].lang;
        utterance.volume = 1;
        
        // Try to get Japanese voice
        const voices = speechSynthesis.getVoices();
        let japaneseVoice = voices.find(v => v.lang === 'ja-JP' || v.lang.startsWith('ja'));
        
        if (japaneseVoice) {
            utterance.voice = japaneseVoice;
        }
        
        // Create audio element for playback
        const audio = document.createElement('audio');
        
        // Use MediaRecorder to capture TTS audio
        const mediaStreamDestination = new AudioContext().createMediaStreamDestination();
        const mediaRecorderTTS = new MediaRecorder(mediaStreamDestination.stream);
        const chunks = [];
        
        mediaRecorderTTS.ondataavailable = (e) => chunks.push(e.data);
        mediaRecorderTTS.onstop = () => {
            audioBlob = new Blob(chunks, { type: 'audio/webm' });
            ttsAudioUrl = URL.createObjectURL(audioBlob);
            audioPreview.src = ttsAudioUrl;
            
            playBtn.disabled = false;
            downloadBtn.disabled = false;
            updateStatus('✅ Suara waifu siap! Tekan PLAY.');
        };
        
        mediaRecorderTTS.start();
        
        // When speech ends, stop recording
        utterance.onend = () => {
            setTimeout(() => {
                mediaRecorderTTS.stop();
            }, 500);
        };
        
        utterance.onerror = (event) => {
            console.error('TTS Error:', event);
            updateStatus('❌ Error membuat suara. Coba teks lain.');
        };
        
        // Speak
        speechSynthesis.speak(utterance);
        updateStatus(`🗣️ Membuat suara: "${text.substring(0, 30)}${text.length > 30 ? '...' : ''}"`);
    }

    // ========== PLAYBACK FUNCTION ==========
    playBtn.addEventListener('click', () => {
        if (!audioBlob && !ttsAudioUrl) {
            updateStatus('❌ Belum ada audio! Rekam atau generate dulu.');
            return;
        }
        
        // Stop previous audio
        if (currentAudio) {
            currentAudio.pause();
            currentAudio.currentTime = 0;
        }
        
        // Determine which audio to play
        let audioUrl;
        if (ttsAudioUrl) {
            audioUrl = ttsAudioUrl;
        } else if (audioBlob) {
            audioUrl = URL.createObjectURL(audioBlob);
        } else {
            updateStatus('❌ Tidak ada audio yang tersedia.');
            return;
        }
        
        currentAudio = new Audio(audioUrl);
        currentAudio.playbackRate = parseFloat(pitchSlider.value);
        currentAudio.volume = 0.9;
        
        currentAudio.play();
        
        currentAudio.onended = () => {
            if (!ttsAudioUrl) { // Jangan revoke URL TTS karena dipakai berkali-kali
                URL.revokeObjectURL(audioUrl);
            }
            updateStatus('✅ Pemutaran selesai!');
        };
        
        updateStatus(`▶️ Memutar suara ${voicePresets[currentVoice].name}...`);
    });

    // ========== DOWNLOAD FUNCTION ==========
    downloadBtn.addEventListener('click', () => {
        if (!audioBlob) {
            updateStatus('❌ Tidak ada audio untuk didownload!');
            return;
        }
        
        const url = ttsAudioUrl || URL.createObjectURL(audioBlob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `waifu_${currentVoice}_${Date.now()}.webm`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        
        if (!ttsAudioUrl) {
            URL.revokeObjectURL(url);
        }
        
        updateStatus(`💾 Audio berhasil didownload!`);
    });

    // ========== HELPER FUNCTIONS ==========
    function updateStatus(message) {
        statusText.textContent = message;
        console.log('Status:', message);
    }

    // ========== INITIALIZE TTS VOICES ==========
    // Load voices when available
    let voicesLoaded = false;
    
    function loadVoices() {
        if (voicesLoaded) return;
        
        const voices = speechSynthesis.getVoices();
        if (voices.length > 0) {
            voicesLoaded = true;
            console.log('Voices loaded:', voices.length);
        }
    }
    
    // Event untuk ketika voices siap
    speechSynthesis.onvoiceschanged = loadVoices;
    loadVoices(); // Coba load sekarang

    // ========== INITIAL SETUP ==========
    updateStatus('🎮 WAIFU VOICE CHANGER PRO siap!');
    
    // Check compatibility
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        updateStatus('⚠️ Browser tidak mendukung rekaman audio.');
        modeMicBtn.disabled = true;
    }
    
    // Auto-select first character
    if (charCards.length > 0) {
        charCards[0].click();
    }
});