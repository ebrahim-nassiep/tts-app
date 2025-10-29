import React, { useState, useRef, useCallback, useEffect } from 'react';
import { Header } from './components/Header';
import { Controls } from './components/Controls';
import { TextViewer } from './components/TextViewer';
import { TextAreaInput } from './components/TextAreaInput';
import { generateSpeech as generateGeminiSpeech } from './services/geminiService';
import { generateSpeech as generateOpenAISpeech } from './services/openaiService';
import { decode, decodeAudioData } from './utils/audioUtils';
import { type VoiceOption, PlaybackState, ApiProvider } from './types';
import { ALL_VOICES } from './constants';

const App: React.FC = () => {
    const [text, setText] = useState<string>("Welcome to the multi-provider Text-to-Speech Reader. Select a provider, paste any text here, and press play to listen. You can change the voice and speed using the controls below.");
    const [provider, setProvider] = useState<ApiProvider>(ApiProvider.GEMINI);
    const [voices, setVoices] = useState<VoiceOption[]>(ALL_VOICES[ApiProvider.GEMINI]);
    const [selectedVoice, setSelectedVoice] = useState<VoiceOption>(ALL_VOICES[ApiProvider.GEMINI][0]);
    const [playbackSpeed, setPlaybackSpeed] = useState<number>(1);
    const [playbackState, setPlaybackState] = useState<PlaybackState>(PlaybackState.IDLE);
    const [isLoading, setIsLoading] = useState<boolean>(false);
    const [error, setError] = useState<string | null>(null);
    const [currentWordIndex, setCurrentWordIndex] = useState<number>(-1);

    const audioContextRef = useRef<AudioContext | null>(null);
    const audioSourceRef = useRef<AudioBufferSourceNode | null>(null);
    const wordTimingsRef = useRef<number[]>([]);
    const highlightTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    const playbackStartTimeRef = useRef<number>(0);
    const pausedTimeRef = useRef<number>(0);

    const stopPlayback = useCallback((clearText: boolean = false) => {
        if (highlightTimeoutRef.current) {
            clearTimeout(highlightTimeoutRef.current);
        }
        if (audioSourceRef.current) {
            audioSourceRef.current.onended = null;
            try {
                audioSourceRef.current.stop();
            } catch(e) {
                console.warn("Audio source couldn't be stopped, it might have already finished.", e);
            }
            audioSourceRef.current = null;
        }
        if (audioContextRef.current && audioContextRef.current.state !== 'closed') {
            audioContextRef.current.close();
            audioContextRef.current = null;
        }
        setCurrentWordIndex(-1);
        setPlaybackState(PlaybackState.IDLE);
        if(clearText) setText("");
    }, []);
    
    useEffect(() => {
        return () => {
            stopPlayback();
        };
    }, [stopPlayback]);

    useEffect(() => {
        const newVoices = ALL_VOICES[provider];
        setVoices(newVoices);
        setSelectedVoice(newVoices[0]);
        // Stop playback if provider is changed
        if (playbackState !== PlaybackState.IDLE) {
            stopPlayback();
        }
    }, [provider, playbackState, stopPlayback]);


    const handlePlay = async () => {
        if (!text.trim()) {
            setError("Please enter some text to play.");
            return;
        }

        if (playbackState !== PlaybackState.IDLE) {
           stopPlayback();
        }
        setIsLoading(true);
        setError(null);
        setCurrentWordIndex(-1);

        try {
            let base64Audio: string;
            if (provider === ApiProvider.GEMINI) {
                base64Audio = await generateGeminiSpeech(text, selectedVoice.id);
            } else {
                base64Audio = await generateOpenAISpeech(text, selectedVoice.id);
            }

            const requiredSampleRate = provider === ApiProvider.GEMINI ? 24000 : undefined;
            audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: requiredSampleRate });
            
            const decodedBytes = decode(base64Audio);
            let audioBuffer: AudioBuffer;

            if (provider === ApiProvider.GEMINI) {
                audioBuffer = await decodeAudioData(decodedBytes, audioContextRef.current);
            } else {
                audioBuffer = await audioContextRef.current.decodeAudioData(decodedBytes.buffer);
            }
            
            const words = text.split(/\s+/);
            const totalChars = words.join('').length;
            let cumulativeTime = 0;
            wordTimingsRef.current = words.map(word => {
                const startTime = cumulativeTime;
                const duration = (word.length / totalChars) * audioBuffer.duration;
                cumulativeTime += duration;
                return startTime;
            });

            const source = audioContextRef.current.createBufferSource();
            source.buffer = audioBuffer;
            source.playbackRate.value = playbackSpeed;
            source.connect(audioContextRef.current.destination);
            
            source.onended = () => {
                // Check if the audio finished naturally, not because of a pause
                if (audioContextRef.current?.state !== 'suspended') {
                    setPlaybackState(PlaybackState.IDLE);
                    setCurrentWordIndex(-1);
                }
            };

            audioSourceRef.current = source;
            source.start();
            playbackStartTimeRef.current = audioContextRef.current.currentTime;
            pausedTimeRef.current = 0;

            setPlaybackState(PlaybackState.PLAYING);
            scheduleHighlight();

        } catch (err) {
            console.error("Error generating or playing speech:", err);
            setError(err instanceof Error ? err.message : "Failed to generate audio. Please check your connection and try again.");
            setPlaybackState(PlaybackState.IDLE);
        } finally {
            setIsLoading(false);
        }
    };
    
    const scheduleHighlight = () => {
        if (audioContextRef.current?.state !== 'running' || !audioSourceRef.current) {
            return;
        }

        const elapsedTime = audioContextRef.current.currentTime - playbackStartTimeRef.current + pausedTimeRef.current;
        const adjustedTimings = wordTimingsRef.current.map(t => t / playbackSpeed);

        let nextWordIndex = -1;
        for (let i = 0; i < adjustedTimings.length; i++) {
            if (adjustedTimings[i] >= elapsedTime) {
                nextWordIndex = i;
                break;
            }
        }

        const currentIdx = nextWordIndex > 0 ? nextWordIndex - 1 : (nextWordIndex === -1 ? adjustedTimings.length -1 : 0);
        setCurrentWordIndex(currentIdx);
        
        if (nextWordIndex !== -1) {
            highlightTimeoutRef.current = setTimeout(scheduleHighlight, 50);
        }
    };


    const handlePause = () => {
        if (audioContextRef.current && playbackState === PlaybackState.PLAYING) {
            audioContextRef.current.suspend().then(() => {
                setPlaybackState(PlaybackState.PAUSED);
                if (highlightTimeoutRef.current) clearTimeout(highlightTimeoutRef.current);
                pausedTimeRef.current = audioContextRef.current!.currentTime - playbackStartTimeRef.current;
            });
        }
    };

    const handleResume = () => {
        if (audioContextRef.current && playbackState === PlaybackState.PAUSED) {
            audioContextRef.current.resume().then(() => {
                setPlaybackState(PlaybackState.PLAYING);
                playbackStartTimeRef.current = audioContextRef.current!.currentTime;
                scheduleHighlight();
            });
        }
    };
    
    const handleSpeedChange = (newSpeed: number) => {
        setPlaybackSpeed(newSpeed);
        if (audioSourceRef.current) {
            audioSourceRef.current.playbackRate.value = newSpeed;
        }
    };

    return (
        <div className="min-h-screen bg-gray-100 dark:bg-gray-900 text-gray-800 dark:text-gray-200 font-sans">
            <Header />
            <main className="container mx-auto p-4 md:p-8 max-w-4xl">
                <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-lg p-6 space-y-6">
                    {playbackState === PlaybackState.IDLE ? (
                        <TextAreaInput text={text} setText={setText} />
                    ) : (
                        <TextViewer text={text} currentWordIndex={currentWordIndex} />
                    )}

                    {error && <div className="text-red-500 text-center p-2 bg-red-100 dark:bg-red-900/50 rounded-md">{error}</div>}

                    <Controls
                        playbackState={playbackState}
                        isLoading={isLoading}
                        onPlay={handlePlay}
                        onPause={handlePause}
                        onResume={handleResume}
                        onStop={() => stopPlayback(true)}
                        voices={voices}
                        selectedVoice={selectedVoice}
                        onVoiceChange={setSelectedVoice}
                        playbackSpeed={playbackSpeed}
                        onSpeedChange={handleSpeedChange}
                        selectedProvider={provider}
                        onProviderChange={setProvider}
                    />
                </div>
                <footer className="text-center mt-8 text-gray-500 dark:text-gray-400 text-sm">
                    <p>Powered by Google Gemini &amp; OpenAI</p>
                </footer>
            </main>
        </div>
    );
};

export default App;
