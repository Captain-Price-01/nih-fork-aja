/* ========================================
   CYBERWOLF GAME - SOCKET COMMUNICATION
   ======================================== */

class SocketManager {
    constructor() {
        this.connected = false;
        this.socket = null;
        this.listeners = {};
        this.reconnectAttempts = 0;
        this.maxReconnectAttempts = 5;
    }

    /**
     * Connect to server via WebSocket
     */
    connect() {
        try {
            // Simulated WebSocket connection
            // In production, replace with actual WebSocket
            this.connected = true;

            if (CONFIG.DEBUG) {
                console.log('Socket connected to:', CONFIG.SOCKET_URL);
            }

            this.emit('connected');
            return Promise.resolve();
        } catch (error) {
            console.error('Connection error:', error);
            this.reconnect();
            return Promise.reject(error);
        }
    }

    /**
     * Disconnect from server
     */
    disconnect() {
        this.connected = false;
        if (this.socket) {
            this.socket.close();
        }

        if (CONFIG.DEBUG) {
            console.log('Socket disconnected');
        }
    }

    /**
     * Reconnect to server
     */
    reconnect() {
        if (this.reconnectAttempts < this.maxReconnectAttempts) {
            this.reconnectAttempts++;
            console.log(`Reconnecting... (attempt ${this.reconnectAttempts}/${this.maxReconnectAttempts})`);

            setTimeout(() => {
                this.connect();
            }, 1000 * this.reconnectAttempts);
        } else {
            console.error('Max reconnection attempts reached');
        }
    }

    /**
     * Emit (send) event to server
     */
    emit(event, data = {}) {
        if (!this.connected) {
            console.warn('Socket not connected, queuing message:', event);
            return;
        }

        if (CONFIG.DEBUG) {
            console.log('Emitting event:', event, data);
        }

        // Simulated emit - in production, send via WebSocket
        // socket.emit(event, data);
    }

    /**
     * Listen (receive) for events from server
     */
    on(event, callback) {
        if (!this.listeners[event]) {
            this.listeners[event] = [];
        }

        this.listeners[event].push(callback);

        if (CONFIG.DEBUG) {
            console.log('Listening for:', event);
        }
    }

    /**
     * Emit local event
     */
    emit(event, data = {}) {
        if (this.listeners[event]) {
            this.listeners[event].forEach(callback => {
                callback(data);
            });
        }
    }

    /**
     * Remove listener
     */
    off(event, callback) {
        if (this.listeners[event]) {
            this.listeners[event] = this.listeners[event].filter(cb => cb !== callback);
        }
    }

    /**
     * Send game action to server
     */
    sendGameAction(action, payload = {}) {
        const message = {
            type: action,
            gameId: game.gameId,
            playerId: game.players[0]?.id,
            timestamp: Date.now(),
            ...payload,
        };

        this.emit('action', message);

        if (CONFIG.DEBUG) {
            console.log('Game action sent:', action, payload);
        }
    }

    /**
     * Send chat message
     */
    sendChatMessage(message) {
        this.sendGameAction('chat_message', {
            message: message,
            sender: game.players[0]?.name,
        });
    }

    /**
     * Send vote
     */
    sendVote(targetPlayerId) {
        this.sendGameAction('vote', {
            target: targetPlayerId,
        });
    }

    /**
     * Create game
     */
    createGame(playerName, maxPlayers) {
        this.sendGameAction('create_game', {
            playerName: playerName,
            maxPlayers: maxPlayers,
        });
    }

    /**
     * Join game
     */
    joinGame(gameCode, playerName) {
        this.sendGameAction('join_game', {
            gameCode: gameCode,
            playerName: playerName,
        });
    }

    /**
     * Start game
     */
    startGame() {
        this.sendGameAction('start_game', {});
    }

    /**
     * Leave game
     */
    leaveGame() {
        this.sendGameAction('leave_game', {});
    }

    /**
     * Request game state
     */
    requestGameState() {
        this.sendGameAction('request_state', {});
    }
}

// Create global socket manager instance
const socket = new SocketManager();

// Setup server-to-client message handlers (simulated)
socket.on('game_created', (data) => {
    if (CONFIG.DEBUG) console.log('Game created:', data);
    game.gameId = data.gameId;
});

socket.on('player_joined', (data) => {
    if (CONFIG.DEBUG) console.log('Player joined:', data);
    game.addPlayer(data.playerId, data.playerName);
    ui.updatePlayersList();
});

socket.on('player_left', (data) => {
    if (CONFIG.DEBUG) console.log('Player left:', data);
    game.removePlayer(data.playerId);
    ui.updatePlayersList();
});

socket.on('game_started', (data) => {
    if (CONFIG.DEBUG) console.log('Game started:', data);
    game.startGame();
    ui.updateGameDisplay();
    ui.showScreen('game');
});

socket.on('phase_changed', (data) => {
    if (CONFIG.DEBUG) console.log('Phase changed:', data);
    game.currentPhase = data.phase;
    if (data.phase === CONFIG.PHASES.NIGHT) {
        game.transitionToNight();
    } else if (data.phase === CONFIG.PHASES.DAY) {
        game.transitionToDay();
    } else if (data.phase === CONFIG.PHASES.VOTING) {
        game.transitionToVoting();
    }
    ui.updateGameDisplay();
});

socket.on('chat_message', (data) => {
    if (CONFIG.DEBUG) console.log('Chat message received:', data);
    ui.addChatMessage(data.sender, data.message);
});

socket.on('player_eliminated', (data) => {
    if (CONFIG.DEBUG) console.log('Player eliminated:', data);
    const player = game.players.find(p => p.id === data.playerId);
    if (player) {
        player.isAlive = false;
    }
    ui.updateGameDisplay();
});

socket.on('game_ended', (data) => {
    if (CONFIG.DEBUG) console.log('Game ended:', data);
    game.currentPhase = CONFIG.PHASES.GAME_OVER;
    ui.showResults(data.winner, data.stats);
});

socket.on('error', (data) => {
    console.error('Socket error:', data);
    alert(data.message || 'An error occurred');
});
