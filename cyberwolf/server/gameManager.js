/* ========================================
   CYBERWOLF GAME - GAME MANAGER
   ======================================== */

const { v4: uuidv4 } = require('uuid');
const GameRoom = require('./gameRoom');

class GameManager {
    constructor(io) {
        this.io = io;
        this.games = new Map();
        this.players = new Map();
        this.totalGamesCreated = 0;
    }

    /**
     * Create a new game
     */
    createGame(playerName, maxPlayers = 10) {
        const gameId = this.generateGameCode();
        const game = new GameRoom(gameId, maxPlayers, this.io);
        
        this.games.set(gameId, game);
        this.totalGamesCreated++;

        console.log(`Game created: ${gameId} (max: ${maxPlayers})`);
        return gameId;
    }

    /**
     * Get game by ID
     */
    getGame(gameId) {
        if (!this.games.has(gameId)) {
            throw new Error('Game not found');
        }
        return this.games.get(gameId);
    }

    /**
     * Add player to game
     */
    addPlayerToGame(gameId, playerId, playerName) {
        const game = this.getGame(gameId);

        if (game.players.length >= game.maxPlayers) {
            throw new Error('Game is full');
        }

        game.addPlayer(playerId, playerName);
        this.players.set(playerId, gameId);

        console.log(`Player ${playerId} added to game ${gameId}`);
    }

    /**
     * Remove player from game
     */
    removePlayerFromGame(gameId, playerId) {
        const game = this.getGame(gameId);
        game.removePlayer(playerId);
        this.players.delete(playerId);

        // Delete game if empty
        if (game.players.length === 0) {
            this.deleteGame(gameId);
            console.log(`Game ${gameId} deleted (no players)`);
        }
    }

    /**
     * Handle player disconnection
     */
    handlePlayerDisconnection(playerId) {
        if (this.players.has(playerId)) {
            const gameId = this.players.get(playerId);
            try {
                this.removePlayerFromGame(gameId, playerId);
            } catch (error) {
                console.error('Error handling disconnection:', error);
            }
        }
    }

    /**
     * Delete game
     */
    deleteGame(gameId) {
        this.games.delete(gameId);
    }

    /**
     * Get all available games
     */
    getAvailableGames() {
        const available = [];
        
        this.games.forEach((game, gameId) => {
            if (game.status === 'waiting' && game.players.length > 0) {
                available.push(game.getPublicState());
            }
        });

        return available;
    }

    /**
     * Get active players count
     */
    getActivePlayers() {
        return this.players.size;
    }

    /**
     * Get active games count
     */
    getActiveGameCount() {
        let count = 0;
        this.games.forEach(game => {
            if (game.status !== 'ended') {
                count++;
            }
        });
        return count;
    }

    /**
     * Get total games created
     */
    getTotalGames() {
        return this.totalGamesCreated;
    }

    /**
     * Generate random game code
     */
    generateGameCode() {
        return Math.random().toString(36).substring(2, 8).toUpperCase();
    }
}

module.exports = GameManager;
