/* ========================================
   CYBERWOLF GAME - UI MANAGER
   ======================================== */

class UIManager {
    constructor() {
        this.currentScreen = 'loading';
        this.init();
    }

    /**
     * Initialize UI
     */
    init() {
        this.cacheElements();
        this.attachEventListeners();
        this.loadPlayerName();
    }

    /**
     * Cache DOM elements
     */
    cacheElements() {
        // Screens
        this.screens = {
            loading: document.getElementById('loading-screen'),
            menu: document.getElementById('menu-screen'),
            lobby: document.getElementById('lobby-screen'),
            room: document.getElementById('room-screen'),
            game: document.getElementById('game-screen'),
            results: document.getElementById('results-screen'),
        };

        // Menu buttons
        this.buttons = {
            newGame: document.getElementById('btn-new-game'),
            joinGame: document.getElementById('btn-join-game'),
            rules: document.getElementById('btn-rules'),
            settings: document.getElementById('btn-settings'),
            create: document.getElementById('btn-create'),
            join: document.getElementById('btn-join'),
            backMenu: document.getElementById('btn-back-menu'),
            startGame: document.getElementById('btn-start-game'),
            leaveRoom: document.getElementById('btn-leave-room'),
            sendMessage: document.getElementById('btn-send-message'),
            playAgain: document.getElementById('btn-play-again'),
            backMenuResults: document.getElementById('btn-back-menu-results'),
            closeRules: document.getElementById('btn-close-rules'),
            closeRulesBottom: document.getElementById('btn-close-rules-bottom'),
        };

        // Input fields
        this.inputs = {
            playerName: document.getElementById('player-name'),
            maxPlayers: document.getElementById('max-players'),
            gameCode: document.getElementById('game-code'),
            discussionTime: document.getElementById('discussion-time'),
            hardMode: document.getElementById('hard-mode'),
            chatInput: document.getElementById('chat-input'),
        };

        // Display elements
        this.displays = {
            activePlayers: document.getElementById('active-players'),
            activeGames: document.getElementById('active-games'),
            roomCode: document.getElementById('room-code'),
            playerCount: document.getElementById('player-count'),
            maxPlayerCount: document.getElementById('max-player-count'),
            playersContainer: document.getElementById('players-container'),
            gameDay: document.getElementById('game-day'),
            gamePhase: document.getElementById('game-phase'),
            countdownTimer: document.getElementById('countdown-timer'),
            gameStatusText: document.getElementById('game-status-text'),
            roleDisplay: document.getElementById('role-display'),
            chatMessages: document.getElementById('chat-messages'),
            playersGameStatus: document.getElementById('players-game-status'),
            votingOptions: document.getElementById('voting-options'),
            resultTitle: document.getElementById('result-title'),
            winnerText: document.getElementById('winner-text'),
            gameStatsDisplay: document.getElementById('game-stats-display'),
            availableGames: document.getElementById('available-games'),
        };

        // Modals
        this.modals = {
            rules: document.getElementById('rules-modal'),
        };
    }

    /**
     * Attach event listeners
     */
    attachEventListeners() {
        // Menu events
        this.buttons.newGame.addEventListener('click', () => this.showScreen('lobby'));
        this.buttons.joinGame.addEventListener('click', () => this.showScreen('lobby'));
        this.buttons.rules.addEventListener('click', () => this.showModal('rules'));
        this.buttons.backMenu.addEventListener('click', () => this.showScreen('menu'));
        this.buttons.closeRules.addEventListener('click', () => this.hideModal('rules'));
        this.buttons.closeRulesBottom.addEventListener('click', () => this.hideModal('rules'));

        // Lobby events
        this.buttons.create.addEventListener('click', () => this.handleCreateGame());
        this.buttons.join.addEventListener('click', () => this.handleJoinGame());

        // Room events
        this.buttons.leaveRoom.addEventListener('click', () => this.showScreen('menu'));
        this.buttons.startGame.addEventListener('click', () => this.handleStartGame());

        // Game events
        this.buttons.sendMessage.addEventListener('click', () => this.handleSendMessage());
        this.inputs.chatInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') this.handleSendMessage();
        });

        // Results events
        this.buttons.playAgain.addEventListener('click', () => this.showScreen('lobby'));
        this.buttons.backMenuResults.addEventListener('click', () => this.showScreen('menu'));
    }

    /**
     * Show a screen
     */
    showScreen(screenName) {
        // Hide all screens
        Object.values(this.screens).forEach(screen => {
            screen.classList.remove('active');
        });

        // Show selected screen
        if (this.screens[screenName]) {
            this.screens[screenName].classList.add('active');
            this.currentScreen = screenName;

            if (CONFIG.DEBUG) {
                console.log('Screen shown:', screenName);
            }
        }
    }

    /**
     * Show modal
     */
    showModal(modalName) {
        if (this.modals[modalName]) {
            this.modals[modalName].classList.add('active');
        }
    }

    /**
     * Hide modal
     */
    hideModal(modalName) {
        if (this.modals[modalName]) {
            this.modals[modalName].classList.remove('active');
        }
    }

    /**
     * Handle create game
     */
    handleCreateGame() {
        const playerName = this.inputs.playerName.value.trim();
        const maxPlayers = parseInt(this.inputs.maxPlayers.value) || 10;

        if (!playerName) {
            alert('Masukkan nama pemain');
            return;
        }

        if (maxPlayers < CONFIG.GAME.MIN_PLAYERS || maxPlayers > CONFIG.GAME.MAX_PLAYERS) {
            alert(`Jumlah pemain harus antara ${CONFIG.GAME.MIN_PLAYERS} dan ${CONFIG.GAME.MAX_PLAYERS}`);
            return;
        }

        // Initialize game
        game.initGame(playerName, maxPlayers);
        this.updateRoomDisplay();
        this.showScreen('room');
    }

    /**
     * Handle join game
     */
    handleJoinGame() {
        const gameCode = this.inputs.gameCode.value.trim().toUpperCase();
        const playerName = this.inputs.playerName.value.trim();

        if (!gameCode) {
            alert('Masukkan kode permainan');
            return;
        }

        if (!playerName) {
            alert('Masukkan nama pemain');
            return;
        }

        // In real app, this would connect to server
        // For now, we'll show the room
        this.showScreen('room');
        this.updateRoomDisplay();
    }

    /**
     * Handle start game
     */
    handleStartGame() {
        const result = game.startGame();
        if (result.success) {
            this.updateGameDisplay();
            this.showScreen('game');
        }
    }

    /**
     * Handle send message
     */
    handleSendMessage() {
        const message = this.inputs.chatInput.value.trim();
        if (message) {
            this.addChatMessage('You', message);
            this.inputs.chatInput.value = '';
        }
    }

    /**
     * Add chat message to display
     */
    addChatMessage(sender, message) {
        const messageEl = document.createElement('div');
        messageEl.className = 'chat-message';
        messageEl.innerHTML = `
            <div class="sender">${sender}</div>
            <div class="text">${message}</div>
        `;
        this.displays.chatMessages.appendChild(messageEl);
        this.displays.chatMessages.scrollTop = this.displays.chatMessages.scrollHeight;
    }

    /**
     * Update room display
     */
    updateRoomDisplay() {
        this.displays.roomCode.textContent = game.gameId;
        this.displays.maxPlayerCount.textContent = game.maxPlayers;
        this.updatePlayersList();

        // Enable start button if enough players
        if (game.players.length >= CONFIG.GAME.MIN_PLAYERS) {
            this.buttons.startGame.disabled = false;
            this.buttons.startGame.textContent = '▶ Mulai Permainan';
        } else {
            this.buttons.startGame.disabled = true;
            this.buttons.startGame.textContent = `Tunggu ${CONFIG.GAME.MIN_PLAYERS - game.players.length} pemain lagi`;
        }
    }

    /**
     * Update players list
     */
    updatePlayersList() {
        this.displays.playerCount.textContent = game.players.length;
        this.displays.playersContainer.innerHTML = '';

        game.players.forEach(player => {
            const playerEl = document.createElement('div');
            playerEl.className = 'player-item';
            playerEl.innerHTML = `
                <div class="player-status"></div>
                <span>${player.name} ${player.isHost ? '👑' : ''}</span>
            `;
            this.displays.playersContainer.appendChild(playerEl);
        });
    }

    /**
     * Update game display
     */
    updateGameDisplay() {
        const alivePlayers = game.getAlivePlayers();
        const deadPlayers = game.getDeadPlayers();

        // Update header info
        this.displays.gameDay.textContent = game.currentDay;
        
        let phaseText = 'Lobby';
        if (game.currentPhase === CONFIG.PHASES.NIGHT) {
            phaseText = 'Malam 🌙';
        } else if (game.currentPhase === CONFIG.PHASES.DAY) {
            phaseText = 'Siang ☀️';
        } else if (game.currentPhase === CONFIG.PHASES.VOTING) {
            phaseText = 'Voting 🗳️';
        }
        
        this.displays.gamePhase.textContent = phaseText;
        this.displays.gameStatusText.textContent = this.getPhaseText(game.currentPhase);

        // Update role card
        const currentPlayer = game.players[0]; // In real app, get current player
        if (currentPlayer && currentPlayer.role) {
            this.displayRole(currentPlayer.role);
        }

        // Update players status including dead players
        this.updatePlayersGameStatus(alivePlayers, deadPlayers);

        // Only show voting options during voting phase
        if (game.currentPhase === CONFIG.PHASES.VOTING) {
            this.updateVotingOptions(alivePlayers);
            this.displays.votingOptions.style.display = 'grid';
        } else {
            this.displays.votingOptions.style.display = 'none';
        }
    }

    /**
     * Display role to player
     */
    displayRole(role) {
        const roleEmojis = {
            [CONFIG.ROLES.WEREWOLF]: '🐺',
            [CONFIG.ROLES.VILLAGER]: '👨‍🌾',
            [CONFIG.ROLES.SEER]: '🔮',
            [CONFIG.ROLES.DOCTOR]: '⚕️',
        };

        const roleDescriptions = {
            [CONFIG.ROLES.WEREWOLF]: 'Bunuh villager setiap malam',
            [CONFIG.ROLES.VILLAGER]: 'Temukan dan voting out werewolves',
            [CONFIG.ROLES.SEER]: 'Lihat role orang lain di malam hari',
            [CONFIG.ROLES.DOCTOR]: 'Lindungi seseorang dari pembunuhan',
        };

        this.displays.roleDisplay.innerHTML = `
            <div style="font-size: 3em; margin-bottom: 10px;">${roleEmojis[role] || '❓'}</div>
            <div style="font-size: 1.2em; font-weight: bold; color: #f4a742; margin-bottom: 5px;">${role}</div>
            <div style="font-size: 0.9em; color: #ccc;">${roleDescriptions[role] || ''}</div>
        `;
    }

    /**
     * Update players game status
     */
    updatePlayersGameStatus(alivePlayers, deadPlayers = []) {
        this.displays.playersGameStatus.innerHTML = '';

        // Show alive players
        alivePlayers.forEach(player => {
            const playerEl = document.createElement('div');
            playerEl.className = 'player-item';
            playerEl.innerHTML = `
                <span>✓ ${player.name}</span>
                <span class="player-status"></span>
            `;
            this.displays.playersGameStatus.appendChild(playerEl);
        });

        // Show dead players
        deadPlayers.forEach(player => {
            const playerEl = document.createElement('div');
            playerEl.className = 'player-item';
            playerEl.style.opacity = '0.5';
            playerEl.innerHTML = `
                <span>✕ ${player.name} (${player.role})</span>
                <span class="player-status offline"></span>
            `;
            this.displays.playersGameStatus.appendChild(playerEl);
        });
    }

    /**
     * Update voting options
     */
    updateVotingOptions(players) {
        this.displays.votingOptions.innerHTML = '';

        if (players.length === 0) {
            this.displays.votingOptions.innerHTML = '<p style="color: #ddd;">Tidak ada pemain yang tersisa</p>';
            return;
        }

        // Add "Skip" option
        const skipBtn = document.createElement('button');
        skipBtn.className = 'vote-btn';
        skipBtn.textContent = '⊘ Skip';
        skipBtn.addEventListener('click', () => {
            document.querySelectorAll('.vote-btn').forEach(btn => btn.classList.remove('selected'));
            skipBtn.classList.add('selected');
            game.recordVote('current-player', null);
        });
        this.displays.votingOptions.appendChild(skipBtn);

        // Add player options
        players.forEach(player => {
            const voteBtn = document.createElement('button');
            voteBtn.className = 'vote-btn';
            voteBtn.textContent = player.name;
            voteBtn.addEventListener('click', () => {
                document.querySelectorAll('.vote-btn').forEach(btn => {
                    btn.classList.remove('selected');
                });
                voteBtn.classList.add('selected');
                game.recordVote('current-player', player.id);
                
                if (CONFIG.DEBUG) {
                    console.log(`Voted for: ${player.name}`);
                }
            });
            this.displays.votingOptions.appendChild(voteBtn);
        });
    }

    /**
     * Show results screen
     */
    showResults(winner, stats) {
        const isVillagersWon = winner === 'Villagers';
        
        this.displays.resultTitle.textContent = isVillagersWon ? '🎉 Villagers Won! 🎉' : '🎉 Cyberwolves Won! 🎉';
        this.displays.winnerText.textContent = isVillagersWon 
            ? '✓ Semua cyberwolf telah diisolasi!' 
            : '✗ Cyberwolves sudah mengontrol desa!';

        const werewolves = game.players.filter(p => p.role === CONFIG.ROLES.WEREWOLF);
        const gameStats = `
            <div class="stat-item">
                <span>Total Pemain:</span>
                <span>${game.players.length}</span>
            </div>
            <div class="stat-item">
                <span>Total Hari:</span>
                <span>${game.currentDay}</span>
            </div>
            <div class="stat-item">
                <span>Cyberwolves:</span>
                <span>${werewolves.length}</span>
            </div>
            <div class="stat-item">
                <span>Villagers:</span>
                <span>${game.players.length - werewolves.length}</span>
            </div>
        `;
        
        this.displays.gameStatsDisplay.innerHTML = gameStats;
        this.showScreen('results');
    }

    /**
     * Get phase text
     */
    getPhaseText(phase) {
        const phaseTexts = {
            [CONFIG.PHASES.NIGHT]: '🌙 Cyberwolves Memilih Korban',
            [CONFIG.PHASES.DAY]: '☀️ Diskusi & Investigasi',
            [CONFIG.PHASES.VOTING]: '🗳️ Voting - Keluarkan Suspect!',
            [CONFIG.PHASES.RESULTS]: 'Hasil Permainan',
        };
        return phaseTexts[phase] || 'Menunggu...';
    }

    /**
     * Load player name from storage
     */
    loadPlayerName() {
        const savedName = localStorage.getItem(CONFIG.STORAGE.PLAYER_NAME);
        if (savedName) {
            this.inputs.playerName.value = savedName;
        }
    }

    /**
     * Save player name to storage
     */
    savePlayerName(name) {
        localStorage.setItem(CONFIG.STORAGE.PLAYER_NAME, name);
    }
}

// Create global UI manager instance
const ui = new UIManager();
