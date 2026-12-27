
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
    if (code.length > 100000) {
        errors.push("Generated JavaScript exceeds the size limit.");
    }

    // 3. Check Phaser scene class
    if (!/class\s+GeneratedGameScene\s+extends\s+Phaser\.Scene/.test(code)) {
        errors.push("Generated code must define GeneratedGameScene extending Phaser.Scene.");
    }

    // 4. Check constructor
    if (!/constructor\s*\(\s*\)\s*\{[\s\S]*?super\s*\(\s*\{\s*key\s*:\s*["']GeneratedGameScene["']\s*\}\s*\)/.test(code)) {
        errors.push("Generated game must have a valid Phaser scene constructor.");
    }

    // 5. Check create method
    if (!/\bcreate\s*\(/.test(code)) {
        errors.push("Generated game must contain a create() method.");
    }

    // 6. Check update method
    if (!/\bupdate\s*\(/.test(code)) {
        errors.push("Generated game must contain an update() method.");
    }

    // 7. Check scene export
    if (!/window\.GeneratedGameScene\s*=\s*GeneratedGameScene/.test(code)) {
        errors.push("Generated game must expose window.GeneratedGameScene.");
    }

    // 8. Reject some dangerous APIs and syntax
    const blockedPatterns = [
        /\beval\s*\(/i,
        /\bnew\s+Function\s*\(/i,
        /\brequire\s*\(/i,
        /\bimport\s*\(/i,
        /\bfetch\s*\(/i,
        /\bXMLHttpRequest\b/i,
        /\bWebSocket\b/i,
        /\bparent\b/i,
        /\btop\b/i,
        /\bglobalThis\b/i,
        /\bdocument\.cookie\b/i,
        /\blocalStorage\b/i,
        /\bsessionStorage\b/i
    ];

    for (const pattern of blockedPatterns) {
        if (pattern.test(code)) {
            errors.push(`Generated code contains a restricted pattern: ${pattern}`);
        }
    }

    // 9. Return validation result
    return {
        valid: errors.length === 0,
        errors
    };
};

module.exports = {
    validateGeneratedCode
};
