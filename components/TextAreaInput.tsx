
import React from 'react';

interface TextAreaInputProps {
    text: string;
    setText: (text: string) => void;
}

export const TextAreaInput: React.FC<TextAreaInputProps> = ({ text, setText }) => {
    return (
        <div>
            <label htmlFor="text-input" className="sr-only">
                Text to read
            </label>
            <textarea
                id="text-input"
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder="Paste text here..."
                className="w-full h-64 p-4 border border-gray-300 dark:border-gray-600 rounded-lg bg-gray-50 dark:bg-gray-700 focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-shadow duration-200 text-base md:text-lg"
            />
        </div>
    );
};
