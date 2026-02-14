/* ========================================
   CYBERWOLF GAME - GAME LOGIC
   ======================================== */

class Game {
    constructor() {
        this.gameId = null;
        this.players = [];
        this.roles = {};
        this.currentPhase = CONFIG.PHASES.LOBBY;
        this.currentDay = 1;
        this.gameStatus = 'waiting';
        this.discussionTime = CONFIG.GAME.DEFAULT_DISCUSSION_TIME;
        this.votingTime = CONFIG.GAME.DEFAULT_VOTING_TIME;
        this.votes = {};
        this.aliveVillagers = 0;
        this.aliveWerewolves = 0;
        this.currentVotes = {};
        this.gameHistory = [];
        this.isHost = false;
    }

    /**
     * Initialize a new game
     */
    initGame(playerName, maxPlayers = 10) {
        this.gameId = this.generateGameCode();
        this.players = [{
            id: this.generatePlayerId(),
            name: playerName,
            role: null,
            isAlive: true,
            isHost: true,
        }];
        this.isHost = true;
        this.maxPlayers = maxPlayers;
        
        if (CONFIG.DEBUG) {
            console.log('Game initialized:', this.gameId, this.players);
        }

        return {
            gameId: this.gameId,
            maxPlayers: maxPlayers,
            players: this.players,
        };
    }

    /**
     * tambah pemain ke game
     */
    addPlayer(playerId, playerName) {
        if (this.players.length >= this.maxPlayers) {
            return { success: false, message: 'Game is full' };
        }

        const newPlayer = {
            id: playerId,
            name: playerName,
            role: null,
            isAlive: true,
            isHost: false,
        };

        this.players.push(newPlayer);

        if (CONFIG.DEBUG) {
            console.log('Player added:', newPlayer);
        }

        return { success: true, player: newPlayer };
    }

    /**
     * Remove player from game
     */
    removePlayer(playerId) {
        this.players = this.players.filter(p => p.id !== playerId);

        if (CONFIG.DEBUG) {
            console.log('Player removed:', playerId);
        }

        // Auto end game if not enough players
        if (this.currentPhase !== CONFIG.PHASES.LOBBY && this.players.length < CONFIG.GAME.MIN_PLAYERS) {
            this.currentPhase = CONFIG.PHASES.GAME_OVER;
            return { success: true, gameEnded: true };
        }

        return { success: true, gameEnded: false };
    }

    /**
     * Assign roles to all players
     */
    assignRoles() {
        const playerCount = this.players.length;
        // For small games, adjust role distribution
        const werewolfCount = Math.max(1, Math.ceil(playerCount / 3));
        const seerCount = playerCount >= 5 ? 1 : 0;
        const doctorCount = playerCount >= 5 ? 1 : 0;
        const villagerCount = playerCount - werewolfCount - seerCount - doctorCount;

        const rolesToAssign = [
            ...Array(werewolfCount).fill(CONFIG.ROLES.WEREWOLF),
            ...Array(seerCount).fill(CONFIG.ROLES.SEER),
            ...Array(doctorCount).fill(CONFIG.ROLES.DOCTOR),
            ...Array(Math.max(0, villagerCount)).fill(CONFIG.ROLES.VILLAGER),
        ];

        // Shuffle roles
        rolesToAssign.sort(() => Math.random() - 0.5);

        // Assign roles to players
        this.players.forEach((player, index) => {
            if (index < rolesToAssign.length) {
                player.role = rolesToAssign[index];
                this.roles[player.id] = player.role;
            }
        });

        this.aliveWerewolves = werewolfCount;
        this.aliveVillagers = playerCount - werewolfCount;

        if (CONFIG.DEBUG) {
            console.log('Roles assigned:', this.roles);
            console.log(`Werewolves: ${werewolfCount}, Villagers: ${this.aliveVillagers}`);
        }

        return this.roles;
    }

    /**
     * Start the game
     */
    startGame() {
        if (this.players.length < CONFIG.GAME.MIN_PLAYERS) {
            return { success: false, message: 'Not enough players' };
        }

        this.assignRoles();
        this.currentPhase = CONFIG.PHASES.NIGHT;
        this.currentDay = 1;
        this.gameStatus = 'running';
        this.gameHistory = [];

        if (CONFIG.DEBUG) {
            console.log('Game started!');
            console.log('Players:', this.players.map(p => ({ name: p.name, role: p.role })));
        }

        return { 
            success: true, 
            roles: this.roles,
            phase: this.currentPhase,
            day: this.currentDay
        };
    }

    /**
     * Transition to day phase
     */
    transitionToDay() {
        this.currentPhase = CONFIG.PHASES.DAY;
        this.currentVotes = {};

        if (CONFIG.DEBUG) {
            console.log('Transitioned to day phase, day:', this.currentDay);
        }
    }

    /**
     * Transition to voting phase
     */
    transitionToVoting() {
        this.currentPhase = CONFIG.PHASES.VOTING;

        if (CONFIG.DEBUG) {
            console.log('Transitioned to voting phase');
        }
    }

    /**
     * Transition to night phase
     */
    transitionToNight() {
        this.currentDay++;
        this.currentPhase = CONFIG.PHASES.NIGHT;
        this.currentVotes = {};

        if (CONFIG.DEBUG) {
            console.log('Transitioned to night phase, day:', this.currentDay);
        }
    }

    /**
     * Record a vote
     */
    recordVote(voterId, targetId) {
        this.currentVotes[voterId] = targetId;

        if (CONFIG.DEBUG) {
            console.log(`Vote recorded: ${voterId} -> ${targetId}`);
        }

        return this.currentVotes;
    }

    /**
     * Execute voting - find the player with most votes
     */
    executeVoting() {
        // Count votes
        const voteCount = {};
        Object.values(this.currentVotes).forEach(targetId => {
            voteCount[targetId] = (voteCount[targetId] || 0) + 1;
        });

        // Find player with most votes
        let maxVotes = 0;
        let votedOutPlayer = null;

        Object.entries(voteCount).forEach(([playerId, votes]) => {
            if (votes > maxVotes) {
                maxVotes = votes;
                votedOutPlayer = playerId;
            }
        });

        // Remove the voted-out player
        if (votedOutPlayer) {
            const player = this.players.find(p => p.id === votedOutPlayer);
            if (player) {
                player.isAlive = false;
                if (player.role === CONFIG.ROLES.WEREWOLF) {
                    this.aliveWerewolves--;
                } else {
                    this.aliveVillagers--;
                }

                if (CONFIG.DEBUG) {
                    console.log(`Player voted out: ${player.name} (${player.role})`);
                }

                return {
                    success: true,
                    eliminatedPlayer: player,
                    voteCount: voteCount,
                };
            }
        }

        return {
            success: true,
            eliminatedPlayer: null,
            voteCount: voteCount,
        };
    }

    /**
     * Check win condition
     */
    checkWinCondition() {
        if (this.aliveWerewolves === 0) {
            return {
                gameEnded: true,
                winner: 'Villagers',
                reason: 'All werewolves eliminated',
            };
        }

        if (this.aliveWerewolves >= this.aliveVillagers) {
            return {
                gameEnded: true,
                winner: 'Werewolves',
                reason: 'Werewolves outnumber villagers',
            };
        }

        return { gameEnded: false };
    }

    /**
     * Get alive players
     */
    getAlivePlayers() {
        return this.players.filter(p => p.isAlive);
    }

    /**
     * Get dead players
     */
    getDeadPlayers() {
        return this.players.filter(p => !p.isAlive);
    }

    /**
     * Generate random game code
     */
    generateGameCode() {
        return Math.random().toString(36).substring(2, 8).toUpperCase();
    }

    /**
     * Generate random player ID
     */
    generatePlayerId() {
        return 'player_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
    }

    /**
     * Get game state for a specific player
     */
    getGameState(playerId) {
        const player = this.players.find(p => p.id === playerId);
        const alivePlayers = this.getAlivePlayers();

        return {
            gameId: this.gameId,
            phase: this.currentPhase,
            day: this.currentDay,
            players: alivePlayers.map(p => ({
                id: p.id,
                name: p.name,
                role: p.id === playerId ? p.role : null, // Only show own role
                isAlive: p.isAlive,
            })),
            yourRole: player ? player.role : null,
            aliveWerewolves: this.aliveWerewolves,
            aliveVillagers: this.aliveVillagers,
        };
    }

    /**
     * Reset game
     */
    reset() {
        this.gameId = null;
        this.players = [];
        this.roles = {};
        this.currentPhase = CONFIG.PHASES.LOBBY;
        this.currentDay = 1;
        this.gameStatus = 'waiting';
        this.currentVotes = {};
        this.aliveVillagers = 0;
        this.aliveWerewolves = 0;
    }
}

// Create global game instance
const game = new Game();
