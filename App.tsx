
import React, { useState, useRef, useCallback, useEffect } from 'react';
import { Header } from './components/Header';
import { Controls } from './components/Controls';
import { TextViewer } from './components/TextViewer';
import { TextAreaInput } from './components/TextAreaInput';
import { generateSpeech } from './services/geminiService';
import { decode, decodeAudioData } from './utils/audioUtils';
import { type VoiceOption, PlaybackState } from './types';
import { VOICES } from './constants';

const App: React.FC = () => {
    const [text, setText] = useState<string>("Welcome to the Gemini Text-to-Speech Reader. Paste any text here and press play to listen. You can change the voice and speed using the controls below.");
    const [selectedVoice, setSelectedVoice] = useState<VoiceOption>(VOICES[0]);
    const [playbackSpeed, setPlaybackSpeed] = useState<number>(1);
    const [playbackState, setPlaybackState] = useState<PlaybackState>(PlaybackState.IDLE);
    const [isLoading, setIsLoading] = useState<boolean>(false);
    const [error, setError] = useState<string | null>(null);
    const [currentWordIndex, setCurrentWordIndex] = useState<number>(-1);

    const audioContextRef = useRef<AudioContext | null>(null);
    const audioSourceRef = useRef<AudioBufferSourceNode | null>(null);
    const wordTimingsRef = useRef<number[]>([]);
    // Fix: Use `ReturnType<typeof setTimeout>` for browser compatibility instead of `NodeJS.Timeout`.
    const highlightTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    const playbackStartTimeRef = useRef<number>(0);
    const pausedTimeRef = useRef<number>(0);
    
    useEffect(() => {
        return () => {
            if (highlightTimeoutRef.current) {
                clearTimeout(highlightTimeoutRef.current);
            }
            audioContextRef.current?.close();
        };
    }, []);

    const stopPlayback = useCallback((clearText: boolean = false) => {
        if (highlightTimeoutRef.current) {
            clearTimeout(highlightTimeoutRef.current);
        }
        if (audioSourceRef.current) {
            audioSourceRef.current.onended = null;
            audioSourceRef.current.stop();
            audioSourceRef.current = null;
        }
        setCurrentWordIndex(-1);
        setPlaybackState(PlaybackState.IDLE);
        if(clearText) setText("");
    }, []);

    const handlePlay = async () => {
        if (!text.trim()) {
            setError("Please enter some text to play.");
            return;
        }

        stopPlayback();
        setIsLoading(true);
        setError(null);
        setCurrentWordIndex(-1);

        try {
            const base64Audio = await generateSpeech(text, selectedVoice.id);
            if (!audioContextRef.current || audioContextRef.current.state === 'closed') {
                audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
            }
            
            const audioBuffer = await decodeAudioData(
                decode(base64Audio),
                audioContextRef.current,
            );
            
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
                if (playbackState !== PlaybackState.PAUSED) {
                    stopPlayback();
                }
            };

            audioSourceRef.current = source;
            source.start();
            playbackStartTimeRef.current = audioContextRef.current.currentTime;
            pausedTimeRef.current = 0;

            setPlaybackState(PlaybackState.PLAYING);
            scheduleHighlight(0);

        } catch (err) {
            console.error("Error generating or playing speech:", err);
            setError("Failed to generate audio. Please check your connection and try again.");
            setPlaybackState(PlaybackState.IDLE);
        } finally {
            setIsLoading(false);
        }
    };
    
    const scheduleHighlight = (startIndex: number) => {
        const audioCtx = audioContextRef.current;
        if (!audioCtx) return;

        const elapsedTime = audioCtx.currentTime - playbackStartTimeRef.current + pausedTimeRef.current;

        let nextWordIndex = wordTimingsRef.current.findIndex(time => (time / playbackSpeed) >= elapsedTime);

        if (nextWordIndex === -1 && elapsedTime > 0) {
            // we are at the end
            return;
        }
        
        if(nextWordIndex === 0 && wordTimingsRef.current.length > 1 && elapsedTime > (wordTimingsRef.current[1] / playbackSpeed)) {
             // Race condition where we are past the first word, but findIndex returns 0
             // Let's find the correct index
             for(let i = 1; i < wordTimingsRef.current.length; i++){
                if((wordTimingsRef.current[i] / playbackSpeed) >= elapsedTime){
                    nextWordIndex = i;
                    break;
                }
             }
        }
        
        if (nextWordIndex > 0 && (wordTimingsRef.current[nextWordIndex] / playbackSpeed) > elapsedTime) {
            setCurrentWordIndex(nextWordIndex - 1);
        } else {
            setCurrentWordIndex(nextWordIndex);
        }

        if (nextWordIndex < wordTimingsRef.current.length) {
            highlightTimeoutRef.current = setTimeout(() => scheduleHighlight(nextWordIndex), 50);
        }
    };


    const handlePause = () => {
        if (audioContextRef.current && playbackState === PlaybackState.PLAYING) {
            audioContextRef.current.suspend().then(() => {
                setPlaybackState(PlaybackState.PAUSED);
                if (highlightTimeoutRef.current) clearTimeout(highlightTimeoutRef.current);
                pausedTimeRef.current += audioContextRef.current!.currentTime - playbackStartTimeRef.current;
            });
        }
    };

    const handleResume = () => {
        if (audioContextRef.current && playbackState === PlaybackState.PAUSED) {
            audioContextRef.current.resume().then(() => {
                setPlaybackState(PlaybackState.PLAYING);
                playbackStartTimeRef.current = audioContextRef.current!.currentTime;
                scheduleHighlight(currentWordIndex);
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
                        voices={VOICES}
                        selectedVoice={selectedVoice}
                        onVoiceChange={setSelectedVoice}
                        playbackSpeed={playbackSpeed}
                        onSpeedChange={handleSpeedChange}
                    />
                </div>
                <footer className="text-center mt-8 text-gray-500 dark:text-gray-400 text-sm">
                    <p>Powered by Google Gemini API</p>
                </footer>
            </main>
        </div>
    );
};

export default App;
