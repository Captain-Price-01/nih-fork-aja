/* ========================================
   CYBERWOLF GAME SERVER - MAIN FILE
   ======================================== */

const express = require('express');
const http = require('http');
const socketIO = require('socket.io');
const cors = require('cors');
const path = require('path');
require('dotenv').config();

const GameManager = require('./gameManager');
const GameRoom = require('./gameRoom');

// Configuration
const PORT = process.env.PORT || 3000;
const NODE_ENV = process.env.NODE_ENV || 'development';

// Initialize Express app
const app = express();
const server = http.createServer(app);
const io = socketIO(server, {
    cors: {
        origin: process.env.CLIENT_URL || 'http://localhost:5000',
        methods: ['GET', 'POST'],
    },
});

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, '../public')));

// Initialize game manager
const gameManager = new GameManager(io);

// ============ REST API ENDPOINTS ============

/**
 * Get server health
 */
app.get('/api/health', (req, res) => {
    res.json({
        status: 'ok',
        uptime: process.uptime(),
        timestamp: new Date().toISOString(),
    });
});

/**
 * Get server statistics
 */
app.get('/api/stats', (req, res) => {
    res.json({
        activePlayers: gameManager.getActivePlayers(),
        activeGames: gameManager.getActiveGameCount(),
        totalGames: gameManager.getTotalGames(),
    });
});

/**
 * Create a new game
 */
app.post('/api/games/create', (req, res) => {
    const { playerName, maxPlayers } = req.body;

    if (!playerName) {
        return res.status(400).json({ error: 'Player name required' });
    }

    try {
        const gameId = gameManager.createGame(playerName, maxPlayers);
        res.json({
            success: true,
            gameId: gameId,
        });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

/**
 * Get available games
 */
app.get('/api/games', (req, res) => {
    const games = gameManager.getAvailableGames();
    res.json(games);
});

/**
 * Get game info
 */
app.get('/api/games/:gameId', (req, res) => {
    const game = gameManager.getGame(req.params.gameId);

    if (!game) {
        return res.status(404).json({ error: 'Game not found' });
    }

    res.json(game.getPublicState());
});

// ============ WEBSOCKET HANDLERS ============

io.on('connection', (socket) => {
    console.log(`[${new Date().toISOString()}] Player connected: ${socket.id}`);

    // Handle client disconnect
    socket.on('disconnect', () => {
        console.log(`[${new Date().toISOString()}] Player disconnected: ${socket.id}`);
        gameManager.handlePlayerDisconnection(socket.id);
    });

    // Handle create game
    socket.on('create_game', (data) => {
        try {
            const gameId = gameManager.createGame(data.playerName, data.maxPlayers);
            gameManager.addPlayerToGame(gameId, socket.id, data.playerName);
            
            socket.join(`game_${gameId}`);
            io.to(`game_${gameId}`).emit('game_created', { gameId });
            
            console.log(`[CREATE] Game ${gameId} created by ${data.playerName}`);
        } catch (error) {
            socket.emit('error', { message: error.message });
        }
    });

    // Handle join game
    socket.on('join_game', (data) => {
        try {
            const gameId = data.gameCode;
            gameManager.addPlayerToGame(gameId, socket.id, data.playerName);
            
            socket.join(`game_${gameId}`);
            io.to(`game_${gameId}`).emit('player_joined', {
                playerId: socket.id,
                playerName: data.playerName,
            });
            
            console.log(`[JOIN] ${data.playerName} joined game ${gameId}`);
        } catch (error) {
            socket.emit('error', { message: error.message });
        }
    });

    // Handle start game
    socket.on('start_game', (data) => {
        try {
            const gameId = data.gameId;
            const game = gameManager.getGame(gameId);
            
            if (!game.canStart()) {
                throw new Error('Not enough players to start game');
            }

            game.start();
            io.to(`game_${gameId}`).emit('game_started', {
                roles: game.getRolesForPlayers(),
            });
            
            console.log(`[START] Game ${gameId} started`);
        } catch (error) {
            socket.emit('error', { message: error.message });
        }
    });

    // Handle chat message
    socket.on('chat_message', (data) => {
        const gameId = data.gameId;
        io.to(`game_${gameId}`).emit('chat_message', {
            sender: data.sender,
            message: data.message,
            timestamp: new Date().toISOString(),
        });
    });

    // Handle vote
    socket.on('vote', (data) => {
        try {
            const gameId = data.gameId;
            const game = gameManager.getGame(gameId);
            game.recordVote(socket.id, data.target);
            
            io.to(`game_${gameId}`).emit('vote_recorded', {
                voterId: socket.id,
                voteCount: game.getVoteCount(),
            });
        } catch (error) {
            socket.emit('error', { message: error.message });
        }
    });

    // Handle request game state
    socket.on('request_state', (data) => {
        try {
            const gameId = data.gameId;
            const game = gameManager.getGame(gameId);
            const state = game.getPlayerState(socket.id);
            socket.emit('game_state', state);
        } catch (error) {
            socket.emit('error', { message: error.message });
        }
    });

    // Handle leave game
    socket.on('leave_game', (data) => {
        try {
            const gameId = data.gameId;
            gameManager.removePlayerFromGame(gameId, socket.id);
            
            socket.leave(`game_${gameId}`);
            io.to(`game_${gameId}`).emit('player_left', {
                playerId: socket.id,
            });
            
            console.log(`[LEAVE] Player ${socket.id} left game ${gameId}`);
        } catch (error) {
            socket.emit('error', { message: error.message });
        }
    });
});

// ============ ERROR HANDLING ============

// 404 handler
app.use((req, res) => {
    res.status(404).json({ error: 'Not found' });
});

// Error handler
app.use((err, req, res, next) => {
    console.error('Error:', err);
    res.status(500).json({ error: 'Internal server error' });
});

// ============ START SERVER ============

server.listen(PORT, () => {
    console.log(`
    🐺 ========================================= 🐺
    Cyberwolf Game Server Started
    Environment: ${NODE_ENV}
    Port: ${PORT}
    URL: http://localhost:${PORT}
    🐺 ========================================= 🐺
    `);
});

// Handle graceful shutdown
process.on('SIGTERM', () => {
    console.log('SIGTERM received, shutting down gracefully...');
    server.close(() => {
        console.log('Server closed');
        process.exit(0);
    });
});

module.exports = app;
