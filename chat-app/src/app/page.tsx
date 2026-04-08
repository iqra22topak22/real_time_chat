'use client';

import { ChatSocketProvider, useChatSocket } from '@/context/ChatSocketContext';
import Sidebar from '@/components/Sidebar';
import ChatArea from '@/components/ChatArea';
import InputBox from '@/components/InputBox';
import JoinModal from '@/components/JoinModal';
import { useEffect } from 'react';

function ChatLayout() {
  const { currentUser, joinChat, isConnected, loadPublicHistory, selectedUser, loadPrivateHistory } =
    useChatSocket();

  // Load public history on join
  useEffect(() => {
    if (!currentUser) return;
    loadPublicHistory();
  }, [currentUser, loadPublicHistory]);

  // Load private history when selecting a user
  useEffect(() => {
    if (!selectedUser) return;
    loadPrivateHistory(selectedUser.id);
  }, [selectedUser, loadPrivateHistory]);

  return (
    <div className="flex h-screen bg-gray-200">
      {!currentUser && <JoinModal onJoin={joinChat} />}

      <div className={`flex w-full h-full max-w-[1600px] mx-auto shadow-2xl overflow-hidden ${!isConnected ? 'opacity-50' : ''}`}>
        {!isConnected && (
          <div className="absolute top-4 left-1/2 -translate-x-1/2 z-40">
            <div className="bg-yellow-500 text-white px-4 py-2 rounded-full text-sm font-medium flex items-center gap-2 shadow-lg">
              <svg className="animate-spin w-4 h-4" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
              </svg>
              Connecting...
            </div>
          </div>
        )}

        <div className="w-[30%] min-w-[300px] max-w-[400px]">
          <Sidebar />
        </div>

        <div className="flex-1 flex flex-col">
          <ChatArea />
          {currentUser && <InputBox />}
        </div>
      </div>
    </div>
  );
}

export default function Home() {
  return (
    <ChatSocketProvider>
      <ChatLayout />
    </ChatSocketProvider>
  );
}
