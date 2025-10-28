
import React from 'react';

interface TextViewerProps {
    text: string;
    currentWordIndex: number;
}

export const TextViewer: React.FC<TextViewerProps> = ({ text, currentWordIndex }) => {
    const words = React.useMemo(() => text.split(/(\s+)/), [text]);

    return (
        <div className="w-full h-64 p-4 border border-gray-300 dark:border-gray-600 rounded-lg bg-gray-50 dark:bg-gray-700 overflow-y-auto text-base md:text-lg leading-relaxed">
            <p>
                {words.map((word, index) => {
                    const isWhitespace = /^\s+$/.test(word);
                    const wordKey = `${word}-${index}`;
                    
                    if (isWhitespace) {
                        return <span key={wordKey}>{word}</span>;
                    }
                    
                    // Simple logic to map from word index to split array index
                    const effectiveIndex = Math.floor(index / 2);

                    return (
                        <span
                            key={wordKey}
                            className={`transition-colors duration-150 ${
                                effectiveIndex === currentWordIndex
                                    ? 'bg-blue-200 dark:bg-blue-800 rounded'
                                    : ''
                            }`}
                        >
                            {word}
                        </span>
                    );
                })}
            </p>
        </div>
    );
};
