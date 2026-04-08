'use client';

import { useState, useRef, useCallback, type FormEvent } from 'react';
import { useChatSocket } from '@/context/ChatSocketContext';

const TYPING_DEBOUNCE_MS = 300;

export default function InputBox() {
  const [message, setMessage] = useState('');
  const {
    sendMessage,
    sendPrivateMessage,
    startTyping,
    startPrivateTyping,
    currentUser,
    selectedUser,
  } = useChatSocket();
  const debounceRef = useRef<NodeJS.Timeout | null>(null);
  const isTypingRef = useRef(false);

  const isPrivate = selectedUser !== null;

  const emitTypingStart = useCallback(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);

    if (!isTypingRef.current) {
      isTypingRef.current = true;
      if (isPrivate) {
        startPrivateTyping();
      } else {
        startTyping();
      }
    }

    debounceRef.current = setTimeout(() => {
      isTypingRef.current = false;
    }, TYPING_DEBOUNCE_MS);
  }, [startTyping, startPrivateTyping, isPrivate]);

  if (!currentUser) return null;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (debounceRef.current) clearTimeout(debounceRef.current);

    if (message.trim()) {
      if (isPrivate) {
        sendPrivateMessage(message);
      } else {
        sendMessage(message);
      }
      isTypingRef.current = false;
      setMessage('');
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setMessage(e.target.value);
    if (e.target.value.trim()) {
      emitTypingStart();
    }
  };

  return (
    <form onSubmit={handleSubmit} className="flex items-center p-3 bg-white border-t border-gray-200 gap-3">
      {/* Emoji Button */}
      <button type="button" className="p-2 hover:bg-gray-100 rounded-full transition-colors">
        <svg className="w-6 h-6 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14.828 14.828a4 4 0 01-5.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
      </button>

      {/* Attachment Button */}
      <button type="button" className="p-2 hover:bg-gray-100 rounded-full transition-colors">
        <svg className="w-6 h-6 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.172 7l-6.586 6.586a2 2 0 102.828 2.828l6.414-6.586a4 4 0 00-5.656-5.656l-6.415 6.585a6 6 0 108.486 8.486L20.5 13" />
        </svg>
      </button>

      {/* Message Input */}
      <input
        type="text"
        value={message}
        onChange={handleChange}
        placeholder={isPrivate ? `Message ${selectedUser.username}...` : 'Type a message'}
        className={`flex-1 px-4 py-2 bg-gray-100 rounded-full focus:outline-none focus:ring-2 text-gray-900 placeholder-gray-500 ${
          isPrivate ? 'focus:ring-violet-500' : 'focus:ring-emerald-500'
        }`}
      />

      {/* Send Button */}
      <button
        type="submit"
        className={`p-3 rounded-full transition-colors ${
          isPrivate
            ? 'bg-violet-600 hover:bg-violet-700'
            : 'bg-emerald-600 hover:bg-emerald-700'
        }`}
      >
        <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
        </svg>
      </button>
    </form>
  );
}
