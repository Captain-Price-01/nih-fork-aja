/* ========================================
   CYBERWOLF GAME - CONFIG
   ======================================== */

const CONFIG = {
    // Server
    SERVER_URL: 'http://localhost:3000',
    SOCKET_URL: 'http://localhost:3000',

    // Game Rules
    GAME: {
        MIN_PLAYERS: 5,
        MAX_PLAYERS: 20,
        DEFAULT_DISCUSSION_TIME: 120, // seconds
        DEFAULT_VOTING_TIME: 90, // seconds
        NIGHT_TIME: 30, // seconds
    },

    // Roles
    ROLES: {
        WEREWOLF: 'Cyberwolf',
        VILLAGER: 'Villager',
        SEER: 'Seer',
        DOCTOR: 'Doctor',
    },

    // Game Phases
    PHASES: {
        LOBBY: 'lobby',
        NIGHT: 'night',
        DAY: 'day',
        VOTING: 'voting',
        RESULTS: 'results',
        GAME_OVER: 'game_over',
    },

    // Endpoints
    ENDPOINTS: {
        CREATE_GAME: '/api/games/create',
        JOIN_GAME: '/api/games/join',
        LEAVE_GAME: '/api/games/leave',
        GET_GAMES: '/api/games/list',
        START_GAME: '/api/games/start',
        VOTE: '/api/games/vote',
        SEND_MESSAGE: '/api/games/message',
        GET_GAME_STATE: '/api/games/:gameId/state',
    },

    // UI Messages
    MESSAGES: {
        WELCOME: 'Selamat datang di Cyberwolf Game!',
        GAME_NOT_FOUND: 'Permainan tidak ditemukan',
        NOT_ENOUGH_PLAYERS: 'Pemain tidak cukup untuk memulai',
        YOU_ARE_OFFLINE: 'Anda sedang offline',
        GAME_STARTED: 'Permainan telah dimulai!',
        GAME_ENDED: 'Permainan telah berakhir!',
        YOUR_ROLE: 'Peran Anda:',
        NIGHT_PHASE: 'Fase Malam - Cyberwolf bertindak...',
        DAY_PHASE: 'Fase Siang - Diskusi dan voting',
        VOTING_PHASE: 'Fase Voting',
        WAITING_FOR_PLAYERS: 'Menunggu pemain lain...',
    },

    // Local Storage Keys
    STORAGE: {
        PLAYER_NAME: 'cyberwolf_player_name',
        LAST_GAME_ID: 'cyberwolf_last_game_id',
        SETTINGS: 'cyberwolf_settings',
    },

    // Debug
    DEBUG: false,
};

// Log configuration if debug enabled
if (CONFIG.DEBUG) {
    console.log('Cyberwolf Game Config Loaded:', CONFIG);
}
