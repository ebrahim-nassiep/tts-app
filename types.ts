export interface VoiceOption {
    id: string;
    name: string;
}

export enum PlaybackState {
    IDLE = 'idle',
    PLAYING = 'playing',
    PAUSED = 'paused',
}

export enum ApiProvider {
    GEMINI = 'Google Gemini',
    OPENAI = 'OpenAI',
}
