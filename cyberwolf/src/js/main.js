/* ========================================
   CYBERWOLF GAME - MAIN APPLICATION
   ======================================== */

// Global game state
window.gameState = {
    currentPhaseTimer: null,
    phaseTimeRemaining: 0,
    isAutoPlayEnabled: true,
};

/**
 * Initialize the application
 */
function initApp() {
    if (CONFIG.DEBUG) {
        console.log('Initializing Cyberwolf Game Application...');
    }

    // Connect to server
    socket.connect().then(() => {
        // Show main menu after short delay (simulate loading)
        setTimeout(() => {
            ui.showScreen('menu');
            updateServerStats();
            setupMenuInteractions();
        }, 1500);
    }).catch(error => {
        console.error('Failed to connect:', error);
        // Still show menu for offline mode
        setTimeout(() => {
            ui.showScreen('menu');
            setupMenuInteractions();
        }, 1500);
    });

    // Setup periodic server stat updates
    setInterval(updateServerStats, 5000);

    // Setup game timers
    setupGameTimers();
}

/**
 * Update server statistics
 */
function updateServerStats() {
    // In real app, fetch from server
    // For now, show simulated data
    const activePlayers = Math.floor(Math.random() * 100) + 10;
    const activeGames = Math.floor(Math.random() * 20) + 5;

    ui.displays.activePlayers.textContent = activePlayers;
    ui.displays.activeGames.textContent = activeGames;
}

/**
 * Setup game timers with auto-transitions
 */
function setupGameTimers() {
    setInterval(() => {
        if (game.currentPhase !== CONFIG.PHASES.LOBBY && window.gameState.phaseTimeRemaining > 0) {
            window.gameState.phaseTimeRemaining--;
            ui.displays.countdownTimer.textContent = window.gameState.phaseTimeRemaining;

            if (window.gameState.phaseTimeRemaining === 0) {
                autoTransitionPhase();
            }
        }
    }, 1000);
}

/**
 * Auto-transition to next game phase
 */
function autoTransitionPhase() {
    switch (game.currentPhase) {
        case CONFIG.PHASES.NIGHT:
            game.transitionToDay();
            window.gameState.phaseTimeRemaining = CONFIG.GAME.DEFAULT_DISCUSSION_TIME;
            if (window.gameState.isAutoPlayEnabled) autoAddVotes();
            break;
        case CONFIG.PHASES.DAY:
            game.transitionToVoting();
            window.gameState.phaseTimeRemaining = CONFIG.GAME.DEFAULT_VOTING_TIME;
            if (window.gameState.isAutoPlayEnabled) autoExecuteVoting();
            break;
        case CONFIG.PHASES.VOTING:
            const eliminated = game.executeVoting();
            const winCondition = game.checkWinCondition();
            
            if (winCondition.gameEnded) {
                ui.showResults(winCondition.winner, {});
                socket.emit('game_ended', { 
                    winner: winCondition.winner,
                    reason: winCondition.reason
                });
            } else {
                game.transitionToNight();
                window.gameState.phaseTimeRemaining = CONFIG.GAME.NIGHT_TIME;
            }
            break;
    }
    ui.updateGameDisplay();
}

/**
 * Auto add votes for demo purposes
 */
function autoAddVotes() {
    setTimeout(() => {
        const alivePlayers = game.getAlivePlayers();
        if (alivePlayers.length > 1) {
            // Each player votes for a random other alive player
            alivePlayers.forEach(player => {
                const otherPlayers = alivePlayers.filter(p => p.id !== player.id);
                const randomTarget = otherPlayers[Math.floor(Math.random() * otherPlayers.length)];
                game.recordVote(player.id, randomTarget.id);
            });
        }
    }, 500);
}

/**
 * Auto execute voting and eliminate player
 */
function autoExecuteVoting() {
    setTimeout(() => {
        window.gameState.phaseTimeRemaining = 0;
    }, CONFIG.GAME.DEFAULT_VOTING_TIME - 2000);
}

/**
 * Setup game event handlers
 */
function setupGameEventHandlers() {
    // Menu button handlers
    ui.buttons.newGame.addEventListener('click', () => {
        ui.showScreen('lobby');
    });

    ui.buttons.joinGame.addEventListener('click', () => {
        ui.showScreen('lobby');
    });

    // Lobby handlers
    ui.buttons.create.addEventListener('click', handleCreateGame);
    ui.buttons.join.addEventListener('click', handleJoinGame);
    ui.buttons.backMenu.addEventListener('click', () => {
        ui.showScreen('menu');
    });

    // Room handlers
    ui.buttons.leaveRoom.addEventListener('click', () => {
        socket.leaveGame();
        game.reset();
        ui.showScreen('menu');
    });

    ui.buttons.startGame.addEventListener('click', handleStartGame);

    // Game handlers
    ui.buttons.sendMessage.addEventListener('click', handleSendMessage);
    ui.inputs.chatInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') handleSendMessage();
    });

    // Results handlers
    ui.buttons.playAgain.addEventListener('click', () => {
        game.reset();
        ui.showScreen('lobby');
    });

    ui.buttons.backMenuResults.addEventListener('click', () => {
        game.reset();
        ui.showScreen('menu');
    });
}

/**
 * Setup menu interactions
 */
function setupMenuInteractions() {
    // Add demo button for testing
    const demoBtn = document.createElement('button');
    demoBtn.className = 'btn btn-tertiary';
    demoBtn.textContent = '▶ Mode Demo';
    demoBtn.style.marginTop = '10px';
    demoBtn.addEventListener('click', startDemoGame);
    ui.buttons.newGame.parentElement.appendChild(demoBtn);
}

/**
 * Start demo game with AI players
 */
function startDemoGame() {
    const playerNames = ['Anda', 'Bot-1', 'Bot-2', 'Bot-3', 'Bot-4'];
    game.initGame(playerNames[0], 5);
    
    // Add AI players
    for (let i = 1; i < playerNames.length; i++) {
        game.addPlayer(
            'ai_' + i,
            playerNames[i]
        );
    }
    
    ui.updateRoomDisplay();
    ui.showScreen('room');
    
    // Auto-start after 3 seconds
    setTimeout(() => {
        handleStartGame();
    }, 3000);
}

/**
 * Handle create game
 */
function handleCreateGame() {
    const playerName = ui.inputs.playerName.value.trim();
    const maxPlayers = parseInt(ui.inputs.maxPlayers.value) || 10;

    if (!playerName) {
        alert('Masukkan nama pemain');
        return;
    }

    if (maxPlayers < CONFIG.GAME.MIN_PLAYERS || maxPlayers > CONFIG.GAME.MAX_PLAYERS) {
        alert(`Jumlah pemain harus antara ${CONFIG.GAME.MIN_PLAYERS} dan ${CONFIG.GAME.MAX_PLAYERS}`);
        return;
    }

    game.initGame(playerName, maxPlayers);
    ui.savePlayerName(playerName);
    ui.updateRoomDisplay();
    ui.showScreen('room');
}

/**
 * Handle join game
 */
function handleJoinGame() {
    const gameCode = ui.inputs.gameCode.value.trim().toUpperCase();
    const playerName = ui.inputs.playerName.value.trim();

    if (!gameCode) {
        alert('Masukkan kode permainan');
        return;
    }

    if (!playerName) {
        alert('Masukkan nama pemain');
        return;
    }

    // In real app, this would connect to server
    // For demo, we'll show the room
    ui.savePlayerName(playerName);
    ui.showScreen('room');
    ui.updateRoomDisplay();
}

/**
 * Handle start game
 */
function handleStartGame() {
    const result = game.startGame();
    if (result.success) {
        // Start with night phase
        window.gameState.phaseTimeRemaining = CONFIG.GAME.NIGHT_TIME;
        ui.updateGameDisplay();
        ui.showScreen('game');
        ui.addChatMessage('System', '⭐ Permainan dimulai!');
        ui.addChatMessage('System', `🌙 Fase Malam dimulai... Werewolf memilih korban.`);
    } else {
        alert(result.message || 'Gagal memulai permainan');
    }
}

/**
 * Handle send message
 */
function handleSendMessage() {
    const message = ui.inputs.chatInput.value.trim();
    if (message) {
        const currentPlayer = game.players[0];
        ui.addChatMessage(currentPlayer.name, message);
        ui.inputs.chatInput.value = '';
    }
}

/**
 * Handle keyboard shortcuts
 */
function setupKeyboardShortcuts() {
    document.addEventListener('keydown', (e) => {
        // ESC to close modals
        if (e.key === 'Escape') {
            Object.keys(ui.modals).forEach(modalName => {
                ui.hideModal(modalName);
            });
        }

        // Debug shortcuts
        if (CONFIG.DEBUG) {
            // Ctrl+D to toggle debug info
            if (e.ctrlKey && e.key === 'd') {
                console.log('Current Game State:', game);
                console.log('Game Players:', game.players);
                console.log('Game Phase:', game.currentPhase);
            }

            // Ctrl+R to reset game
            if (e.ctrlKey && e.key === 'r') {
                game.reset();
                ui.showScreen('menu');
                console.log('Game reset');
            }
        }
    });
}

/**
 * Handle responsive design on resize
 */
function setupResizeHandler() {
    let resizeTimer;
    window.addEventListener('resize', () => {
        clearTimeout(resizeTimer);
        resizeTimer = setTimeout(() => {
            if (CONFIG.DEBUG) {
                console.log('Window resized:', window.innerWidth, 'x', window.innerHeight);
            }
        }, 250);
    });
}

/**
 * Handle app visibility changes
 */
function setupVisibilityHandler() {
    document.addEventListener('visibilitychange', () => {
        if (document.hidden) {
            if (CONFIG.DEBUG) console.log('App hidden');
            // Could pause game or send away status
        } else {
            if (CONFIG.DEBUG) console.log('App visible');
            // Resume game
        }
    });
}

/**
 * Setup error handling
 */
function setupErrorHandling() {
    // Global error handler
    window.addEventListener('error', (event) => {
        console.error('Unexpected error:', event.error);
    });

    // Unhandled promise rejection
    window.addEventListener('unhandledrejection', (event) => {
        console.error('Unhandled promise rejection:', event.reason);
    });
}

/**
 * Start the application when DOM is ready
 */
document.addEventListener('DOMContentLoaded', () => {
    if (CONFIG.DEBUG) {
        console.log('DOM Content Loaded');
    }

    // Setup all handlers
    setupGameEventHandlers();
    setupKeyboardShortcuts();
    setupResizeHandler();
    setupVisibilityHandler();
    setupErrorHandling();

    // Initialize the app
    initApp();
});

/**
 * Handle page unload
 */
window.addEventListener('beforeunload', () => {
    if (game.gameStatus === 'running') {
        socket.leaveGame();
    }
    socket.disconnect();
});

/**
 * Utility function to format time
 */
function formatTime(seconds) {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
}

/**
 * Utility function to get role emoji
 */
function getRoleEmoji(role) {
    const emojis = {
        [CONFIG.ROLES.WEREWOLF]: '🐺',
        [CONFIG.ROLES.VILLAGER]: '👨‍🌾',
        [CONFIG.ROLES.SEER]: '🔮',
        [CONFIG.ROLES.DOCTOR]: '⚕️',
    };
    return emojis[role] || '❓';
}

/**
 * Utility function to show notification
 */
function showNotification(title, message, duration = 3000) {
    const notification = document.createElement('div');
    notification.className = 'notification';
    notification.innerHTML = `<strong>${title}</strong><p>${message}</p>`;
    notification.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        background: rgba(0, 0, 0, 0.8);
        color: white;
        padding: 15px 20px;
        border-radius: 5px;
        z-index: 1000;
        animation: slideIn 0.3s ease;
        max-width: 300px;
    `;

    document.body.appendChild(notification);

    setTimeout(() => {
        notification.style.animation = 'slideOut 0.3s ease';
        setTimeout(() => notification.remove(), 300);
    }, duration);
}

// Log app version and status
if (CONFIG.DEBUG) {
    console.log('%c🐺 CYBERWOLF GAME - Debug Mode Enabled 🐺', 'color: #d4444e; font-size: 14px; font-weight: bold;');
    console.log('Configuration:', CONFIG);
}
