import React from 'react';
import { type VoiceOption, PlaybackState, ApiProvider } from '../types';

interface ControlsProps {
    playbackState: PlaybackState;
    isLoading: boolean;
    onPlay: () => void;
    onPause: () => void;
    onResume: () => void;
    onStop: () => void;
    voices: VoiceOption[];
    selectedVoice: VoiceOption;
    onVoiceChange: (voice: VoiceOption) => void;
    playbackSpeed: number;
    onSpeedChange: (speed: number) => void;
    selectedProvider: ApiProvider;
    onProviderChange: (provider: ApiProvider) => void;
}

const ControlButton: React.FC<{ onClick?: () => void; disabled?: boolean; children: React.ReactNode; className?: string, title: string }> = 
    ({ onClick, disabled, children, className = '', title }) => (
    <button
        onClick={onClick}
        disabled={disabled}
        title={title}
        className={`w-12 h-12 rounded-full flex items-center justify-center text-2xl transition-all duration-200 ease-in-out focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-gray-800 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed ${className}`}
    >
        {children}
    </button>
);


export const Controls: React.FC<ControlsProps> = ({
    playbackState,
    isLoading,
    onPlay,
    onPause,
    onResume,
    onStop,
    voices,
    selectedVoice,
    onVoiceChange,
    playbackSpeed,
    onSpeedChange,
    selectedProvider,
    onProviderChange,
}) => {
    const isPlaying = playbackState === PlaybackState.PLAYING;
    const isPaused = playbackState === PlaybackState.PAUSED;
    const isIdle = playbackState === PlaybackState.IDLE;

    const handleVoiceChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
        const voice = voices.find(v => v.id === e.target.value);
        if (voice) {
            onVoiceChange(voice);
        }
    };
    
    const handleSpeedChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        onSpeedChange(parseFloat(e.target.value));
    };

    const handleProviderChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
        onProviderChange(e.target.value as ApiProvider);
    };

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-center space-x-4">
                <ControlButton 
                    onClick={onStop} 
                    disabled={isIdle || isLoading}
                    className="bg-gray-200 dark:bg-gray-700 hover:bg-gray-300 dark:hover:bg-gray-600 text-gray-700 dark:text-gray-200"
                    title="Stop and Clear Text"
                >
                    <i className="fas fa-stop"></i>
                </ControlButton>

                {isPlaying ? (
                     <ControlButton onClick={onPause} className="bg-blue-500 text-white w-16 h-16 text-3xl hover:bg-blue-600" title="Pause">
                        <i className="fas fa-pause"></i>
                    </ControlButton>
                ) : (
                    <ControlButton 
                        onClick={isPaused ? onResume : onPlay} 
                        disabled={isLoading}
                        className="bg-blue-500 text-white w-16 h-16 text-3xl hover:bg-blue-600"
                        title={isPaused ? "Resume" : "Play"}
                    >
                        {isLoading ? (
                            <i className="fas fa-spinner fa-spin"></i>
                        ) : (
                            <i className="fas fa-play"></i>
                        )}
                    </ControlButton>
                )}

                <div className="w-12 h-12"></div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-center">
                 <div className="flex flex-col space-y-2">
                    <label htmlFor="provider-select" className="text-sm font-medium text-gray-600 dark:text-gray-400">Provider</label>
                    <select
                        id="provider-select"
                        value={selectedProvider}
                        onChange={handleProviderChange}
                        disabled={!isIdle}
                        className="w-full bg-gray-50 dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-lg p-2 focus:ring-blue-500 focus:border-blue-500 transition"
                    >
                        {Object.values(ApiProvider).map((provider) => (
                            <option key={provider} value={provider}>
                                {provider}
                            </option>
                        ))}
                    </select>
                </div>
                <div className="flex flex-col space-y-2">
                    <label htmlFor="voice-select" className="text-sm font-medium text-gray-600 dark:text-gray-400">Voice</label>
                    <select
                        id="voice-select"
                        value={selectedVoice?.id}
                        onChange={handleVoiceChange}
                        disabled={!isIdle}
                        className="w-full bg-gray-50 dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-lg p-2 focus:ring-blue-500 focus:border-blue-500 transition"
                    >
                        {voices.map((voice) => (
                            <option key={voice.id} value={voice.id}>
                                {voice.name}
                            </option>
                        ))}
                    </select>
                </div>

                <div className="flex flex-col space-y-2 md:col-span-2">
                    <label htmlFor="speed-control" className="text-sm font-medium text-gray-600 dark:text-gray-400">Speed: {playbackSpeed.toFixed(1)}x</label>
                    <input
                        id="speed-control"
                        type="range"
                        min="0.5"
                        max="2.0"
                        step="0.1"
                        value={playbackSpeed}
                        onChange={handleSpeedChange}
                        className="w-full h-2 bg-gray-200 dark:bg-gray-600 rounded-lg appearance-none cursor-pointer accent-blue-500"
                    />
                </div>
            </div>
        </div>
    );
};
