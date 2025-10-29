// Helper to convert ArrayBuffer to base64
const bufferToBase64 = (buffer: ArrayBuffer): string => {
    let binary = '';
    const bytes = new Uint8Array(buffer);
    const len = bytes.byteLength;
    for (let i = 0; i < len; i++) {
        binary += String.fromCharCode(bytes[i]);
    }
    return window.btoa(binary);
};


export const generateSpeech = async (text: string, voice: string): Promise<string> => {
    // Assumption: OPENAI_API_KEY is available in the execution environment, similar to process.env.API_KEY for Gemini.
    const apiKey = (process.env as any).OPENAI_API_KEY;

    if (!apiKey) {
        throw new Error("OpenAI API key is not configured. Please ensure OPENAI_API_KEY is set in your environment.");
    }

    try {
        const response = await fetch('https://api.openai.com/v1/audio/speech', {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${apiKey}`,
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                model: 'tts-1',
                input: text,
                voice: voice,
                response_format: 'mp3'
            }),
        });

        if (!response.ok) {
            const errorBody = await response.json().catch(() => ({ error: { message: response.statusText } }));
            console.error("OpenAI API Error:", errorBody);
            throw new Error(`OpenAI API request failed: ${errorBody.error?.message || response.statusText}`);
        }

        const audioBuffer = await response.arrayBuffer();
        return bufferToBase64(audioBuffer);

    } catch (error) {
        console.error("Error calling OpenAI API:", error);
        if (error instanceof Error) {
            throw new Error(`Failed to generate speech with OpenAI. ${error.message}`);
        }
        throw new Error("Failed to generate speech with OpenAI. An unknown error occurred.");
    }
};
