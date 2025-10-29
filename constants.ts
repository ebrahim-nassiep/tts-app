import { type VoiceOption, ApiProvider } from './types';

export const ALL_VOICES: Record<ApiProvider, VoiceOption[]> = {
    [ApiProvider.GEMINI]: [
        { id: 'Zephyr', name: 'Zephyr (Friendly)' },
        { id: 'Kore', name: 'Kore (Calm)' },
        { id: 'Puck', name: 'Puck (Upbeat)' },
        { id: 'Charon', name: 'Charon (Deep)' },
        { id: 'Fenrir', name: 'Fenrir (Assertive)' },
    ],
    [ApiProvider.OPENAI]: [
        { id: 'alloy', name: 'Alloy' },
        { id: 'echo', name: 'Echo' },
        { id: 'fable', name: 'Fable' },
        { id: 'onyx', name: 'Onyx' },
        { id: 'nova', name: 'Nova' },
        { id: 'shimmer', name: 'Shimmer' },
    ]
};
