#!/bin/bash

# Cyberwolf Game - Installation & Setup Guide
# This file contains step-by-step instructions to get the game running

echo ""
echo "╔════════════════════════════════════════╗"
echo "║  🐺 CYBERWOLF GAME - SETUP CHECKER 🐺  ║"
echo "╚════════════════════════════════════════╝"
echo ""

# Color codes
GREEN='\033[0;32m'
RED='\033[0;31m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Counter
CHECKS_PASSED=0
CHECKS_FAILED=0

# Function to check
check_item() {
    if [ $? -eq 0 ]; then
        echo -e "${GREEN}✓${NC} $1"
        ((CHECKS_PASSED++))
    else
        echo -e "${RED}✗${NC} $1"
        ((CHECKS_FAILED++))
    fi
}

# 1. Check Node.js
echo "📋 Checking System Requirements..."
echo ""
node -v > /dev/null 2>&1
check_item "Node.js installed ($(node -v))"

npm -v > /dev/null 2>&1
check_item "npm installed ($(npm -v))"

# 2. Check project structure
echo ""
echo "📋 Checking Project Structure..."
echo ""

[ -f "package.json" ]
check_item "package.json exists"

[ -d "public" ]
check_item "public/ directory exists"

[ -d "src" ]
check_item "src/ directory exists"

[ -d "server" ]
check_item "server/ directory exists"

[ -f "public/index.html" ]
check_item "public/index.html exists"

[ -f "src/css/style.css" ]
check_item "src/css/style.css exists"

[ -f "src/js/config.js" ]
check_item "src/js/config.js exists"

[ -f "src/js/game.js" ]
check_item "src/js/game.js exists"

[ -f "src/js/ui.js" ]
check_item "src/js/ui.js exists"

[ -f "src/js/socket.js" ]
check_item "src/js/socket.js exists"

[ -f "src/js/main.js" ]
check_item "src/js/main.js exists"

[ -f "server/index.js" ]
check_item "server/index.js exists"

[ -f "server/gameManager.js" ]
check_item "server/gameManager.js exists"

[ -f "server/gameRoom.js" ]
check_item "server/gameRoom.js exists"

[ -f ".env.example" ]
check_item ".env.example exists"

# 3. Check file contents
echo ""
echo "📋 Checking File Contents..."
echo ""

grep -q "CYBERWOLF GAME" public/index.html
check_item "Game title updated to CYBERWOLF in HTML"

grep -q "CYBERWOLF GAME" src/js/config.js
check_item "Game title updated to CYBERWOLF in config"

grep -q "Cyberwolf" src/js/game.js
check_item "Game logic contains 'Cyberwolf'"

# 4. Check package.json
echo ""
echo "📋 Checking Package Configuration..."
echo ""

grep -q "cyberwolf-game" package.json
check_item "Package name is 'cyberwolf-game'"

grep -q "express" package.json
check_item "Express dependency exists"

grep -q "socket.io" package.json
check_item "Socket.IO dependency exists"

# Summary
echo ""
echo "════════════════════════════════════════"
echo "📊 CHECK SUMMARY"
echo "════════════════════════════════════════"
echo -e "${GREEN}✓ Passed: $CHECKS_PASSED${NC}"
echo -e "${RED}✗ Failed: $CHECKS_FAILED${NC}"
echo ""

if [ $CHECKS_FAILED -eq 0 ]; then
    echo -e "${GREEN}✓ All checks passed! System ready.${NC}"
    echo ""
    echo "🚀 Next steps:"
    echo "   1. Run: npm install"
    echo "   2. Run: npm start"
    echo "   3. Open: http://localhost:3000"
    echo "   4. Click: ▶ Mode Demo"
    echo ""
else
    echo -e "${RED}✗ Some checks failed. Please fix issues above.${NC}"
    exit 1
fi

echo "════════════════════════════════════════"
