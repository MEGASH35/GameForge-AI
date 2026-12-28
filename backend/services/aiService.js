
const { GoogleGenAI } = require("@google/genai");

const apiKey = process.env.GEMINI_API_KEY?.trim();

const ai = apiKey
    ? new GoogleGenAI({ apiKey })
    : null;


// =====================================
// 1. RETRY GEMINI API
// =====================================

const generateWithRetry = async (instruction, maxRetries = 4) => {

    if (!ai) {
        throw new Error("Gemini API key is missing. Check your .env file.");
    }

    for (let attempt = 1; attempt <= maxRetries; attempt++) {

        try {

            console.log(`Gemini API request: Attempt ${attempt}/${maxRetries}`);

            const response = await ai.models.generateContent({

                model: process.env.GEMINI_MODEL || "gemini-3.5-flash-lite",

                contents: instruction,

                config: {
                    temperature: 0.7
                }

            });

            return response;

        } catch (error) {

            const status = Number(error.status || error.code);

            const retryableErrors = [429, 500, 502, 503, 504];

            if (!retryableErrors.includes(status)) {
                throw error;
            }

            if (attempt === maxRetries) {
                console.error("Gemini API failed after all retry attempts.");
                throw error;
            }

            const delay = Math.min(
                2000 * Math.pow(2, attempt - 1),
                15000
            );

            const jitter = Math.floor(Math.random() * 1000);

            console.log(
                `Gemini temporarily unavailable (${status}). ` +
                `Retrying in ${((delay + jitter) / 1000).toFixed(1)} seconds...`
            );

            await new Promise(resolve =>
                setTimeout(resolve, delay + jitter)
            );

        }

    }

};


// =====================================
// 2. DETECT GAME GENRE
// =====================================

const detectGameGenre = (prompt) => {

    const text = String(prompt || "").toLowerCase();

    const genres = [

        {
            name: "chess",
            patterns: [
                /\bchess\b/,
                /\bchessboard\b/,
                /\bcheckmate\b/,
                /\bchess pieces\b/
            ]
        },

        {
            name: "racing",
            patterns: [
                /\bcar racing\b/,
                /\brace car\b/,
                /\bcar race\b/,
                /\bmotorcycle racing\b/,
                /\bdrifting\b/,
                /\bnitro\b/,
                /\bracing game\b/,
                /\bdriving game\b/
            ]
        },

        {
            name: "zombie",
            patterns: [
                /\bzombie\b/,
                /\bundead\b/,
                /\bapocalypse\b/,
                /\binfected\b/,
                /\bsurvival horror\b/
            ]
        },

        {
            name: "fighting",
            patterns: [
                /\bfighting game\b/,
                /\bstickman fight\b/,
                /\bboxing\b/,
                /\bwrestling\b/,
                /\bmartial arts\b/,
                /\bpunches and kicks\b/,
                /\bfighting\b/,
                /\bcombat game\b/
            ]
        },

        {
            name: "puzzle",
            patterns: [
                /\bpuzzle\b/,
                /\bmatching pairs\b/,
                /\bmatching pictures\b/,
                /\bconnect matching\b/,
                /\bconnect the images\b/,
                /\bmatch three\b/,
                /\bmatch-3\b/,
                /\bsudoku\b/,
                /\bsliding puzzle\b/,
                /\bmemory game\b/,
                /\bbrain teaser\b/
            ]
        },

        {
            name: "sports",
            patterns: [
                /\bfootball\b/,
                /\bsoccer\b/,
                /\bbasketball\b/,
                /\bcricket\b/,
                /\btennis\b/,
                /\bvolleyball\b/,
                /\bsports game\b/
            ]
        },

        {
            name: "shooter",
            patterns: [
                /\bspace shooter\b/,
                /\bspaceship\b/,
                /\bshooting game\b/,
                /\bshooter game\b/,
                /\bshoot enemies\b/,
                /\bgalaxy defender\b/,
                /\balien invasion\b/,
                /\bspace battle\b/,
                /\blaser shooting\b/,
                /\bzombie shooter\b/
            ]
        },

        {
            name: "adventure",
            patterns: [
                /\badventure game\b/,
                /\bjungle adventure\b/,
                /\btreasure hunt\b/,
                /\bexploration game\b/,
                /\bfantasy adventure\b/,
                /\bexplore the\b/,
                /\bquest game\b/
            ]
        }

    ];

    let selectedGenre = "custom";
    let highestScore = 0;

    for (const genre of genres) {

        let score = 0;

        for (const pattern of genre.patterns) {

            if (pattern.test(text)) {
                score++;
            }

        }

        if (score > highestScore) {

            highestScore = score;
            selectedGenre = genre.name;

        }

    }

    return selectedGenre;

};


// =====================================
// 3. GENRE-SPECIFIC INSTRUCTIONS
// =====================================

const getGenreInstructions = (genre) => {

    const instructions = {

        racing: `
GENRE: RACING

Create a real car racing game.

- Player-controlled car.
- Road or racing track.
- Enemy vehicles and traffic.
- Steering and acceleration.
- Collision detection.
- Speed and score.
- Coins or rewards.
- Finish line and victory condition.
- Restart functionality.
`,

        chess: `
GENRE: CHESS

Create a proper playable chess game.

- An 8x8 chessboard.
- All 32 chess pieces.
- Correct movement rules for every piece.
- Turn-based gameplay.
- Legal move validation.
- Piece capturing.
- Check and checkmate detection.
- Stalemate detection.
- Restart functionality.

Do not create a board where pieces move randomly.
Chess rules must be implemented correctly.
`,

        fighting: `
GENRE: FIGHTING

Create an interactive fighting game.

- Two different fighters.
- Player movement and jumping.
- Punch and kick attacks.
- Attack cooldowns.
- Health bars.
- Hit detection.
- Opponent behavior.
- Victory and defeat conditions.
`,

        zombie: `
GENRE: ZOMBIE SURVIVAL

Create a zombie survival game.

- Controllable survivor.
- Moving zombies.
- Enemy detection and movement.
- Health and lives.
- Weapons or suitable survival mechanics.
- Collision detection.
- Increasing difficulty.
- Score and survival objectives.
- Game-over and restart.
`,

        shooter: `
GENRE: SHOOTING

Create an actual shooting game.

- Controllable player or spaceship.
- Shooting controls.
- Moving enemies.
- Projectiles.
- Collision detection.
- Health and score.
- Enemy waves.
- Increasing difficulty.
- Victory and game-over conditions.
`,

        puzzle: `
GENRE: PUZZLE

Create a proper interactive puzzle game.

- Follow the exact puzzle idea.
- Create interactive puzzle objects.
- Implement actual puzzle rules.
- Detect correct and incorrect moves.
- Track progress and score.
- Add levels where appropriate.
- Increase difficulty progressively.
- Add victory and restart screens.

Do not create a generic platformer.
`,

        adventure: `
GENRE: ADVENTURE

Create an exploration-based adventure game.

- Controllable player.
- An interesting game environment.
- Exploration and movement.
- Obstacles and enemies where appropriate.
- Collectibles and rewards.
- Missions or objectives.
- Multiple areas or levels where requested.
- Checkpoints where appropriate.
- Victory condition.
`,

        sports: `
GENRE: SPORTS

Create a playable sports game.

- Suitable players and sports objects.
- Movement and interaction.
- Appropriate sports rules.
- Scoring system.
- Opponents or teams.
- Match timer where appropriate.
- Scoreboard.
- Winning and losing conditions.
`,

        custom: `
GENRE: CUSTOM GAME

Understand the user's exact game idea.

Choose suitable gameplay mechanics based on the idea.

Do not automatically create a platformer or shooter.

Design appropriate controls, objectives, interactions,
scoring and winning conditions.

Make the game genuinely match the requested idea.
`

    };

    return instructions[genre] || instructions.custom;

};


// =====================================
// 4. GENERATE GAME USING GEMINI AI
// =====================================

const generateGameWithAI = async (
    prompt,
    gameType,
    difficulty
) => {

    if (!ai) {
        throw new Error("Gemini API key is missing. Check your .env file.");
    }

    if (!prompt || typeof prompt !== "string" || !prompt.trim()) {
        throw new Error("A valid game prompt is required.");
    }

    // Detect genre
    const detectedGenre = detectGameGenre(prompt);

    // Get genre-specific instructions
    const genreInstructions = getGenreInstructions(detectedGenre);

    console.log("--------------------------------");
    console.log("Original Prompt:", prompt);
    console.log("Detected Genre:", detectedGenre);
    console.log("Game Type:", gameType);
    console.log("Difficulty:", difficulty);
    console.log("--------------------------------");

    const instruction = `

You are a professional 2D game developer
and Phaser 3 JavaScript expert.

Your task is to generate a complete,
interactive and playable 2D game.

=====================================
USER GAME IDEA
=====================================

${prompt}

GAME TYPE: ${gameType}

DIFFICULTY: ${difficulty}

DETECTED GENRE: ${detectedGenre}

=====================================
GENRE-SPECIFIC REQUIREMENTS
=====================================

${genreInstructions}

=====================================
CREATIVITY REQUIREMENTS
=====================================

1. Follow the user's exact game idea.
2. Create original gameplay.
3. Do not reuse generic gameplay for every prompt.
4. Use suitable characters, environments and objects.
5. Add different mechanics according to the game genre.
6. Create meaningful player interactions.
7. Make the selected difficulty affect gameplay.
8. Do not change the requested game genre.
9. Do not create a static menu instead of a playable game.
10. Do not invent unrelated gameplay features.

=====================================
PHASER 3 REQUIREMENTS
=====================================

1. Use Phaser 3 JavaScript.
2. Create a class named GeneratedGameScene.
3. Extend Phaser.Scene.
4. Use this constructor:

constructor() {
    super({ key: "GeneratedGameScene" });
}

5. Implement create() and update().
6. Implement init() when needed.
7. Use Phaser Arcade Physics where appropriate.
8. Use an 800x600 game canvas.
9. Support suitable keyboard and mouse controls.
10. Implement actual game interactions.
11. Use Phaser graphics and shapes instead of external assets.
12. Ensure the game works without external image or audio files.

=====================================
MOBILE TOUCH CONTROL REQUIREMENTS
=====================================

IMPORTANT: Every generated game MUST support mobile touch input.

Do not generate keyboard-only games.

1. DESKTOP CONTROLS

- Preserve keyboard controls.
- Support WASD and arrow keys for movement where appropriate.
- Support Space for jumping or primary actions where appropriate.
- Support mouse input for clicking and selecting objects.

2. MOBILE CONTROLS

- Detect touch-capable devices using Phaser device capabilities.
- Create visible on-screen touch controls when appropriate.
- Use Phaser input and interactive game objects.
- Do not require a physical keyboard on mobile devices.
- Support multiple simultaneous touch pointers.
- Make touch buttons large enough for comfortable finger interaction.
- Place controls near the bottom of the screen.
- Keep important game objects and HUD elements visible.
- Prevent touch controls from covering important gameplay areas.

3. GENRE-SPECIFIC MOBILE CONTROLS

RACING:
- Left and right steering buttons.
- Acceleration button.
- Brake button.
- Optional nitro button.

PLATFORMER AND ADVENTURE:
- Left and right movement buttons.
- Jump button.
- Attack or interact button when needed.

SHOOTER:
- Movement controls.
- Visible fire button.
- Support continuous firing while the fire button is held.

ZOMBIE SURVIVAL:
- Movement controls.
- Attack or shoot button.
- Reload or interact button when appropriate.

FIGHTING:
- Movement controls.
- Punch button.
- Kick button.
- Block or special attack button when appropriate.

PUZZLE:
- Tap to select puzzle objects.
- Tap to move, match, swap or interact.
- Support dragging when required by the puzzle rules.
- Do not add unnecessary movement buttons.

CHESS:
- Tap a chess piece to select it.
- Tap a destination square to move it.
- Display legal moves where appropriate.
- Preserve all chess rules.

SPORTS:
- Movement and action buttons.
- Tap or drag to interact with sports objects.
- Implement suitable controls for the selected sport.

CUSTOM:
- Design touch controls based on the actual game idea.
- Never force unrelated controls into the game.

4. TOUCH IMPLEMENTATION

- Use Phaser pointerdown, pointerup and pointermove events.
- Use interactive Phaser GameObjects for virtual buttons.
- Support holding buttons for continuous movement.
- Release button states correctly when fingers leave buttons.
- Support multiple simultaneous touch inputs.
- Avoid duplicate actions from the same pointer.
- Ensure buttons respond correctly after restarting the game.
- Do not use HTML buttons or external libraries.
- Do not use browser alert() for gameplay interactions.

5. RESPONSIVE DESIGN

- Support different mobile screen sizes.
- Support portrait and landscape orientation.
- Position controls relative to the game dimensions.
- Keep the game playable after screen resizing.
- Keep controls inside the visible game canvas.
- Use readable text and appropriately sized buttons.
- Maintain the original game aspect ratio.

6. IMPORTANT QUALITY RULES

- Desktop keyboard controls MUST continue working.
- Mobile touch controls MUST actually perform gameplay actions.
- Do not create decorative buttons that do nothing.
- Do not display controls that are not implemented.
- Do not create a mobile control system that blocks puzzle interactions.
- Do not sacrifice gameplay functionality for visual appearance.

Every generated game must be genuinely playable using both
desktop keyboard/mouse and mobile touch input.
=====================================


=====================================
GAMEPLAY REQUIREMENTS
=====================================

Include appropriate features:

- Player or game objects.
- Controls.
- Genre-specific mechanics.
- Collision detection where appropriate.
- Score or progress.
- Health or lives where appropriate.
- Victory and game-over conditions.
- Restart functionality.
- Instructions.
- Visible game HUD.

Do not force irrelevant mechanics into a game.

For example:
Chess needs legal piece movements, not shooting.
Puzzle games need actual puzzle rules, not generic enemies.
Racing needs vehicle movement and track interaction.

=====================================
VISUAL DESIGN
=====================================

- Attractive background.
- Suitable colors.
- Clear game objects.
- Readable text.
- Appropriate animations.
- Well-organized game screen.
- Suitable layout for 800x600.

=====================================
CODE QUALITY AND SECURITY
=====================================

1. Return complete JavaScript source code.
2. Do not return JSON.
3. Do not return HTML or CSS.
4. Do not use require().
5. Do not use import statements.
6. Do not use eval().
7. Do not use fetch().
8. Do not use XMLHttpRequest.
9. Do not access parent window.
10. Do not access browser storage.
11. Do not use external scripts.
12. Do not use Node.js modules.
13. Avoid undefined variables.
14. Create all referenced game objects.
15. Keep code compatible with Phaser 3.

=====================================
REQUIRED OUTPUT
=====================================

Return only valid JavaScript source code.

The code must contain:

class GeneratedGameScene extends Phaser.Scene

At the end expose the class:

window.GeneratedGameScene = GeneratedGameScene;

Do not include Markdown code fences.
Do not include explanations.
Do not return a static menu instead of gameplay.

Generate a complete playable game.

`;

    console.log("Generating Phaser game using Gemini AI...");

    const response = await generateWithRetry(instruction);

    if (!response || !response.text) {
        throw new Error("Gemini returned empty JavaScript code.");
    }

    let generatedCode = response.text.trim();

    // Remove Markdown code fences
    generatedCode = generatedCode
        .replace(/^```(?:javascript|js)?\s*/i, "")
        .replace(/\s*```$/, "")
        .trim();

    // Check generated Phaser structure
    if (!generatedCode.includes("class GeneratedGameScene")) {
        throw new Error("Generated code does not contain GeneratedGameScene.");
    }

    if (!generatedCode.includes("window.GeneratedGameScene")) {
        throw new Error("Generated code does not expose GeneratedGameScene.");
    }

    if (!generatedCode.includes("extends Phaser.Scene")) {
        throw new Error("Generated code is not a valid Phaser scene structure.");
    }

    console.log("Phaser game generated successfully.");

    return generatedCode;

};


// =====================================
// 5. EXPORT FUNCTIONS
// =====================================

module.exports = {
    generateGameWithAI,
    detectGameGenre
};
