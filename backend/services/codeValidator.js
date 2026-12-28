
const validateGeneratedCode = (code) => {

    const errors = [];

    // 1. Check JavaScript input
    if (typeof code !== "string" || !code.trim()) {
        return {
            valid: false,
            errors: ["Generated JavaScript is empty."]
        };
    }

    // 2. Limit generated code size
    if (Buffer.byteLength(code, "utf8") > 100000) {
        errors.push("Generated JavaScript exceeds the size limit.");
    }

    // 3. Check Phaser scene class
    const hasPhaserScene =
        /class\s+GeneratedGameScene\s+extends\s+Phaser\.Scene/.test(code);

    if (!hasPhaserScene) {
        errors.push(
            "Generated code must define GeneratedGameScene extending Phaser.Scene."
        );
    }

    // 4. Check constructor
    const hasConstructor =
        /constructor\s*\([^)]*\)\s*\{[\s\S]*?super\s*\(/.test(code);

    if (!hasConstructor) {
        errors.push("Generated game must have a valid constructor.");
    }

    // 5. Check create method
    if (!/\bcreate\s*\([^)]*\)\s*\{/.test(code)) {
        errors.push("Generated game must contain a create() method.");
    }

    // 6. Check update method
    if (!/\bupdate\s*\([^)]*\)\s*\{/.test(code)) {
        errors.push("Generated game must contain an update() method.");
    }

    // 7. Check scene export
    const hasSceneExport =
        /window\s*\.\s*GeneratedGameScene\s*=\s*GeneratedGameScene/.test(code);

    if (!hasSceneExport) {
        errors.push("Generated game must expose window.GeneratedGameScene.");
    }

    // 8. Reject dangerous APIs
    const blockedPatterns = [
        /\beval\s*\(/i,
        /\bnew\s+Function\s*\(/i,
        /\brequire\s*\(/i,
        /\bimport\s*\(/i,
        /\bXMLHttpRequest\b/i,
        /\bWebSocket\b/i,
        /\bglobalThis\b/i,
        /\bdocument\s*\.\s*cookie\b/i,
        /\blocalStorage\b/i,
        /\bsessionStorage\b/i
    ];

    for (const pattern of blockedPatterns) {
        if (pattern.test(code)) {
            errors.push(
                `Generated code contains a restricted pattern: ${pattern}`
            );
        }
    }

    return {
        valid: errors.length === 0,
        errors
    };
};

module.exports = {
    validateGeneratedCode
};
