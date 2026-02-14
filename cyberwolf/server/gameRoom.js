/* ========================================
   CYBERWOLF GAME - GAME ROOM
   ======================================== */

class GameRoom {
    constructor(gameId, maxPlayers, io) {
        this.gameId = gameId;
        this.maxPlayers = maxPlayers;
        this.io = io;
        
        this.players = [];
        this.playerRoles = new Map();
        this.status = 'waiting'; // waiting, running, ended
        this.phase = 'day';
        this.currentDay = 1;
        this.votes = new Map();
        this.deadPlayers = [];
        this.messages = [];
    }

    /**
     * Add player to room
     */
    addPlayer(playerId, playerName) {
        const player = {
            id: playerId,
            name: playerName,
            role: null,
            alive: true,
            joined: new Date(),
        };

        this.players.push(player);
        return player;
    }

    /**
     * Remove player from room
     */
    removePlayer(playerId) {
        this.players = this.players.filter(p => p.id !== playerId);
    }

    /**
     * Get player by ID
     */
    getPlayer(playerId) {
        return this.players.find(p => p.id === playerId);
    }

    /**
     * Can start game?
     */
    canStart() {
        return this.players.length >= 5; // Minimum players
    }

    /**
     * Start the game
     */
    start() {
        if (!this.canStart()) {
            throw new Error('Not enough players to start');
        }

        this.status = 'running';
        this.assignRoles();
        this.phase = 'night';
        this.currentDay = 1;

        console.log(`Game ${this.gameId} started with ${this.players.length} players`);
    }

    /**
     * Assign roles to players
     */
    assignRoles() {
        const playerCount = this.players.length;
        const werewolfCount = Math.ceil(playerCount / 3);
        const seerCount = 1;
        const doctorCount = Math.floor(playerCount / 5);
        const villagerCount = playerCount - werewolfCount - seerCount - doctorCount;

        // Create role array
        const roles = [];
        for (let i = 0; i < werewolfCount; i++) roles.push('Cyberwolf');
        for (let i = 0; i < seerCount; i++) roles.push('Seer');
        for (let i = 0; i < doctorCount; i++) roles.push('Doctor');
        for (let i = 0; i < villagerCount; i++) roles.push('Villager');

        // Shuffle roles
        roles.sort(() => Math.random() - 0.5);

        // Assign to players
        this.players.forEach((player, index) => {
            player.role = roles[index];
            this.playerRoles.set(player.id, roles[index]);
        });
    }

    /**
     * Record vote
     */
    recordVote(voterId, targetId) {
        this.votes.set(voterId, targetId);
    }

    /**
     * Get vote count
     */
    getVoteCount() {
        const voteCount = {};

        this.votes.forEach((targetId, voterId) => {
            voteCount[targetId] = (voteCount[targetId] || 0) + 1;
        });

        return voteCount;
    }

    /**
     * Execute voting
     */
    executeVoting() {
        const voteCount = this.getVoteCount();
        let maxVotes = 0;
        let eliminated = null;

        Object.entries(voteCount).forEach(([playerId, votes]) => {
            if (votes > maxVotes) {
                maxVotes = votes;
                eliminated = playerId;
            }
        });

        if (eliminated) {
            const player = this.getPlayer(eliminated);
            if (player) {
                player.alive = false;
                this.deadPlayers.push({
                    playerId: player.id,
                    playerName: player.name,
                    role: player.role,
                    eliminatedAt: this.currentDay,
                });
            }
        }

        this.votes.clear();
        return eliminated;
    }

    /**
     * Check win condition
     */
    checkWinCondition() {
        const werewolvesAlive = this.players.filter(p => p.alive && p.role === 'Cyberwolf').length;
        const villagersAlive = this.players.filter(p => p.alive && p.role !== 'Cyberwolf').length;

        if (werewolvesAlive === 0) {
            return { winner: 'Villagers', reason: 'All werewolves eliminated' };
        }

        if (werewolvesAlive >= villagersAlive) {
            return { winner: 'Werewolves', reason: 'Werewolves outnumber villagers' };
        }

        return null;
    }

    /**
     * End game
     */
    endGame() {
        this.status = 'ended';
    }

    /**
     * Add message
     */
    addMessage(sender, message) {
        this.messages.push({
            sender,
            message,
            timestamp: new Date(),
        });
    }

    /**
     * Get roles for players
     */
    getRolesForPlayers() {
        const roles = {};
        this.players.forEach(player => {
            roles[player.id] = player.role;
        });
        return roles;
    }

    /**
     * Get player state
     */
    getPlayerState(playerId) {
        const player = this.getPlayer(playerId);
        const alivePlayers = this.players.filter(p => p.alive);

        return {
            gameId: this.gameId,
            phase: this.phase,
            day: this.currentDay,
            yourRole: player?.role,
            alivePlayers: alivePlayers.map(p => ({
                id: p.id,
                name: p.name,
            })),
            deadPlayers: this.deadPlayers,
            messages: this.messages,
        };
    }

    /**
     * Get public state (no roles revealed)
     */
    getPublicState() {
        return {
            gameId: this.gameId,
            status: this.status,
            playerCount: this.players.length,
            maxPlayers: this.maxPlayers,
            players: this.players.map(p => ({ id: p.id, name: p.name })),
        };
    }

    /**
     * Get full state (for server only)
     */
    getFullState() {
        return {
            gameId: this.gameId,
            status: this.status,
            phase: this.phase,
            day: this.currentDay,
            players: this.players,
            playerRoles: Object.fromEntries(this.playerRoles),
            deadPlayers: this.deadPlayers,
            votes: Object.fromEntries(this.votes),
            messages: this.messages,
        };
    }
}

module.exports = GameRoom;
