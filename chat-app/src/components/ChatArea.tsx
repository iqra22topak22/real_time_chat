'use client';

import { useEffect, useRef } from 'react';
import { useChatSocket, type MessageStatus } from '@/context/ChatSocketContext';

// ── WhatsApp-style status icon ──────────────────────────────────────────
function StatusIcon({ status }: { status: MessageStatus }) {
  const singleCheck = (
    <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
      <path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41L9 16.17z" />
    </svg>
  );

  const doubleCheck = (
    <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
      <path d="M18 7l-1.41-1.41-6.34 6.34 1.41 1.41L18 7zm4.24-1.41L11.66 16.17 7.48 12l-1.41 1.41L11.66 19l12-12-1.42-1.41zM.41 13.41L6 19l1.41-1.41L1.83 12 .41 13.41z" />
    </svg>
  );

  switch (status) {
    case 'sent':
      return <span className="text-gray-400">{singleCheck}</span>;
    case 'delivered':
      return <span className="text-gray-500">{doubleCheck}</span>;
    case 'seen':
      return <span className="text-blue-500">{doubleCheck}</span>;
  }
}

export default function ChatArea() {
  const { currentUser, onlineUsers, messages, privateMessages, selectedUser, typingUsers, selectUser } = useChatSocket();
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const isPrivate = selectedUser !== null;
  const displayMessages = isPrivate ? privateMessages : messages;

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [displayMessages]);

  if (!currentUser) {
    return (
      <div className="flex-1 flex items-center justify-center bg-gray-50">
        <div className="text-center text-gray-500">
          <svg className="w-24 h-24 mx-auto mb-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
          </svg>
          <h2 className="text-2xl font-semibold mb-2">Welcome to ChatApp</h2>
          <p>Enter your username to start chatting</p>
        </div>
      </div>
    );
  }

  const formatTime = (date: Date) => {
    return new Date(date).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
  };

  const typingUsernames = Array.from(typingUsers.values());

  return (
    <div className="flex-1 flex flex-col bg-gray-100">
      {/* Chat Header */}
      <div className="flex items-center p-4 bg-white border-b border-gray-200 shadow-sm">
        {isPrivate ? (
          <>
            <button
              onClick={() => selectUser(null)}
              className="mr-3 p-2 hover:bg-gray-100 rounded-full transition-colors"
              title="Back to general chat"
            >
              <svg className="w-5 h-5 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
              </svg>
            </button>
            <div className="w-10 h-10 bg-gradient-to-br from-violet-400 to-purple-500 rounded-full flex items-center justify-center text-white font-semibold">
              {selectedUser.username.slice(0, 2).toUpperCase()}
            </div>
            <div className="ml-3">
              <h2 className="font-semibold text-gray-900">{selectedUser.username}</h2>
              <p className="text-xs text-violet-600 font-medium flex items-center gap-1">
                <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M5 9V7a5 5 0 0110 0v2a2 2 0 012 2v5a2 2 0 01-2 2H5a2 2 0 01-2-2v-5a2 2 0 012-2zm8-2v2H7V7a3 3 0 016 0z" clipRule="evenodd" />
                </svg>
                Private Chat
              </p>
            </div>
          </>
        ) : (
          <>
            <div className="w-10 h-10 bg-gradient-to-br from-emerald-400 to-teal-500 rounded-full flex items-center justify-center text-white font-semibold">
              #
            </div>
            <div className="ml-3">
              <h2 className="font-semibold text-gray-900">General Chat</h2>
              <p className="text-xs text-gray-500">
                {onlineUsers.length} {onlineUsers.length === 1 ? 'user' : 'users'} online
              </p>
            </div>
          </>
        )}

        <div className="ml-auto flex -space-x-2">
          {onlineUsers.slice(0, 3).map((user) => (
            <div
              key={user.id}
              className="w-8 h-8 bg-gradient-to-br from-emerald-400 to-teal-500 rounded-full flex items-center justify-center text-white text-xs font-semibold border-2 border-white"
              title={user.username}
            >
              {user.username.slice(0, 2).toUpperCase()}
            </div>
          ))}
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNjAiIGhlaWdodD0iNjAiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+PGRlZnM+PHBhdHRlcm4gaWQ9ImdyaWQiIHdpZHRoPSI2MCIgaGVpZ2h0PSI2MCIgcGF0dGVyblVuaXRzPSJ1c2VyU3BhY2VPblVzZSI+PHBhdGggZD0iTSAxMCAwIEwgMCAwIDAgMTAiIGZpbGw9Im5vbmUiIHN0cm9rZT0iI2U1ZTdlYiIgc3Ryb2tlLXdpZHRoPSIxIi8+PC9wYXR0ZXJuPjwvZGVmcz48cmVjdCB3aWR0aD0iMTAwJSIgaGVpZ2h0PSIxMDAlIiBmaWxsPSJ1cmwoI2dyaWQpIi8+PC9zdmc+')]">
        {displayMessages.length === 0 && (
          <div className="text-center py-12">
            <div className="inline-block px-4 py-2 bg-white rounded-lg shadow-sm text-gray-500 text-sm">
              {isPrivate ? `Start a private conversation with ${selectedUser.username} 👋` : 'No messages yet. Say hello! 👋'}
            </div>
          </div>
        )}

        {displayMessages.map((message) => {
          const isMine = message.userId === currentUser.id;
          return (
            <div key={message.id} className={`flex ${isMine ? 'justify-end' : 'justify-start'}`}>
              <div className={`max-w-[65%] ${isMine ? 'order-2' : ''}`}>
                {!isMine && (
                  <p className="text-xs font-medium mb-1 ml-1 text-gray-600">{message.username}</p>
                )}
                <div
                  className={`px-4 py-2 rounded-lg shadow-sm ${
                    isMine
                      ? isPrivate
                        ? 'bg-violet-100 text-gray-900 rounded-tr-none'
                        : 'bg-emerald-100 text-gray-900 rounded-tr-none'
                      : 'bg-white text-gray-900 rounded-tl-none'
                  }`}
                >
                  <p className="text-sm break-words">{message.content}</p>
                  <div className={`flex items-center justify-end mt-1 gap-1 ${isMine ? 'text-gray-500' : 'text-gray-400'}`}>
                    <span className="text-xs">{formatTime(message.timestamp)}</span>
                    {isMine && <StatusIcon status={message.status} />}
                  </div>
                </div>
              </div>
            </div>
          );
        })}

        {/* Typing Indicator */}
        {typingUsernames.length > 0 && (
          <div className="flex justify-start">
            <div className="bg-white px-4 py-3 rounded-lg rounded-tl-none shadow-sm">
              <div className="flex items-center space-x-1">
                <div className="flex space-x-1">
                  <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                  <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                  <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                </div>
                <span className="text-xs text-gray-500 ml-2">
                  {typingUsernames.join(', ')} {typingUsernames.length === 1 ? 'is' : 'are'} typing...
                </span>
              </div>
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>
    </div>
  );
}
