const { createClient } = require("@supabase/supabase-js");
const { randomUUID } = require("crypto");

// =====================================
// SUPABASE CONFIGURATION
// =====================================

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseSecretKey = process.env.SUPABASE_SECRET_KEY;
const bucketName = process.env.SUPABASE_BUCKET || "generated-games";

if (!supabaseUrl || !supabaseSecretKey) {
    throw new Error("Supabase environment variables are missing.");
}

const supabase = createClient(
    supabaseUrl,
    supabaseSecretKey
);

// =====================================
// SAVE GENERATED GAME TO SUPABASE
// =====================================

const saveGeneratedGame = async (generatedCode) => {

    // 1. Validate input
    if (
        typeof generatedCode !== "string" ||
        !generatedCode.trim()
    ) {
        throw new Error("Cannot save empty game code.");
    }

    // 2. Check file size
    if (Buffer.byteLength(generatedCode, "utf8") > 100000) {
        throw new Error("Generated game code is too large.");
    }

    // 3. Generate unique filename
    const gameId = randomUUID();
    const fileName = `game-${gameId}.js`;

    // 4. Convert JavaScript into a Buffer
    const fileBuffer = Buffer.from(generatedCode, "utf8");

    // 5. Upload to Supabase Storage
    const { data, error } = await supabase.storage
        .from(bucketName)
        .upload(fileName, fileBuffer, {
            contentType: "text/javascript",
            cacheControl: "3600",
            upsert: false
        });

    if (error) {
        console.error("Supabase upload error:", error);
        throw new Error("Failed to upload generated game to cloud storage.");
    }

    // 6. Generate public URL
    const { data: publicData } = supabase.storage
        .from(bucketName)
        .getPublicUrl(data.path);

    const scriptPath = publicData.publicUrl;

    // 7. Return game details
    console.log("Generated game uploaded successfully:", fileName);
    console.log("Supabase URL:", scriptPath);

    return {
        id: gameId,
        fileName,
        scriptPath
    };
};

// =====================================
// EXPORT
// =====================================

module.exports = {
    saveGeneratedGame
};
