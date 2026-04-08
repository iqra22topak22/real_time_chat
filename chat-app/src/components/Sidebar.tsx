'use client';

import { useState, useEffect } from 'react';
import { useChatSocket, formatRelativeTime } from '@/context/ChatSocketContext';

export default function Sidebar() {
  const { currentUser, onlineUsers, offlineUsers, notifications, dismissNotification, selectedUser, selectUser } =
    useChatSocket();
  const [searchQuery, setSearchQuery] = useState('');
  const [now, setNow] = useState(Date.now());

  useEffect(() => {
    const interval = setInterval(() => setNow(Date.now()), 30000);
    return () => clearInterval(interval);
  }, []);

  if (!currentUser) return null;

  const filteredOnline = onlineUsers.filter((user) =>
    user.username.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const filteredOffline = offlineUsers.filter((user) =>
    user.username.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="flex flex-col h-full bg-white border-r border-gray-200">
      {/* Header */}
      <div className="p-4 bg-emerald-600 text-white">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h1 className="text-xl font-bold">ChatApp</h1>
            <p className="text-xs text-emerald-200 mt-0.5">
              Logged in as <span className="font-medium">{currentUser.username}</span>
            </p>
          </div>
        </div>

        {/* Search */}
        <div className="relative">
          <input
            type="text"
            placeholder="Search users"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full px-4 py-2 pl-10 bg-emerald-700 text-white placeholder-emerald-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-400 text-sm"
          />
          <svg className="w-5 h-5 absolute left-3 top-2.5 text-emerald-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
        </div>
      </div>

      {/* Notifications */}
      {notifications.length > 0 && (
        <div className="border-b border-gray-200 max-h-24 overflow-y-auto">
          {notifications.map((notif) => (
            <div
              key={notif.id}
              className={`flex items-center justify-between px-4 py-2 text-sm border-l-4 animate-pulse ${
                notif.type === 'join' ? 'bg-green-50 border-green-500 text-green-800' : 'bg-red-50 border-red-500 text-red-800'
              }`}
            >
              <span>
                <strong>{notif.username}</strong> {notif.type === 'join' ? 'joined' : 'left'}
              </span>
              <button onClick={() => dismissNotification(notif.id)} className="text-gray-400 hover:text-gray-600">
                ✕
              </button>
            </div>
          ))}
        </div>
      )}

      {/* User List */}
      <div className="flex-1 overflow-y-auto">
        {/* Online Section */}
        <div className="p-3 bg-gray-50 border-b border-gray-200">
          <h2 className="text-xs font-semibold text-gray-500 uppercase tracking-wide flex items-center gap-2">
            <span className="w-2 h-2 bg-green-500 rounded-full inline-block" />
            Online — {filteredOnline.length}
          </h2>
        </div>

        {filteredOnline.length === 0 && filteredOffline.length === 0 ? (
          <div className="p-8 text-center text-gray-400">
            <svg className="w-12 h-12 mx-auto mb-3 text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" />
            </svg>
            <p className="text-sm">No users found</p>
          </div>
        ) : (
          <>
            {filteredOnline.map((user) => {
              const isSelected = selectedUser?.id === user.id;
              const isMe = user.id === currentUser.id;

              return (
                <button
                  key={user.id}
                  onClick={() => !isMe && selectUser(isSelected ? null : user)}
                  disabled={isMe}
                  className={`w-full flex items-center p-4 transition-all duration-200 border-b border-gray-100 ${
                    isMe
                      ? 'bg-gray-50 cursor-default'
                      : isSelected
                      ? 'bg-emerald-100 hover:bg-emerald-200'
                      : 'hover:bg-emerald-50'
                  }`}
                >
                  {/* Avatar */}
                  <div className="relative flex-shrink-0">
                    <div
                      className={`w-12 h-12 rounded-full flex items-center justify-center text-white font-semibold transition-transform hover:scale-105 ${
                        isMe
                          ? 'bg-gradient-to-br from-blue-400 to-indigo-500'
                          : 'bg-gradient-to-br from-emerald-400 to-teal-500'
                      }`}
                    >
                      {user.username.slice(0, 2).toUpperCase()}
                    </div>
                    {!isMe && (
                      <span className="absolute bottom-0 right-0 w-3 h-3 bg-green-500 border-2 border-white rounded-full">
                        <span className="absolute inset-0 bg-green-500 rounded-full animate-ping opacity-75" />
                      </span>
                    )}
                  </div>

                  {/* User Info */}
                  <div className="ml-4 flex-1 text-left min-w-0">
                    <div className="flex items-center gap-2">
                      <h3 className="font-semibold text-gray-900 truncate">{user.username}</h3>
                      {isMe && (
                        <span className="text-xs bg-emerald-100 text-emerald-700 px-2 py-0.5 rounded-full font-medium flex-shrink-0">
                          You
                        </span>
                      )}
                    </div>
                    <p className="text-xs font-medium text-green-600 flex items-center gap-1">
                      <span className="w-1.5 h-1.5 bg-green-500 rounded-full inline-block" />
                      Active now
                      {!isMe && <span className="text-gray-400 ml-1">(click for private chat)</span>}
                    </p>
                  </div>
                </button>
              );
            })}
          </>
        )}

        {/* Offline Section */}
        {filteredOffline.length > 0 && (
          <>
            <div className="p-3 bg-gray-50 border-b border-gray-200">
              <h2 className="text-xs font-semibold text-gray-500 uppercase tracking-wide flex items-center gap-2">
                <span className="w-2 h-2 bg-gray-400 rounded-full inline-block" />
                Offline — {filteredOffline.length}
              </h2>
            </div>

            {filteredOffline.map((user) => (
              <div
                key={user.id}
                className="flex items-center p-4 bg-gray-50 border-b border-gray-100 opacity-75"
              >
                <div className="relative flex-shrink-0">
                  <div className="w-12 h-12 rounded-full flex items-center justify-center text-white font-semibold bg-gradient-to-br from-gray-400 to-gray-500 grayscale">
                    {user.username.slice(0, 2).toUpperCase()}
                  </div>
                  <div className="absolute bottom-0 right-0 w-3 h-3 bg-gray-400 border-2 border-gray-50 rounded-full" />
                </div>

                <div className="ml-4 flex-1 text-left min-w-0">
                  <h3 className="font-medium text-gray-500 truncate">{user.username}</h3>
                  <p className="text-xs text-gray-400">
                    Last seen {formatRelativeTime(user.lastSeen)}
                  </p>
                </div>
              </div>
            ))}
          </>
        )}
      </div>
    </div>
  );
}
