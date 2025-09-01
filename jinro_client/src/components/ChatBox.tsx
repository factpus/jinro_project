'use client';

import { useState } from 'react';
import { useSocket } from '@/context/SocketContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

interface ChatBoxProps {
  roomId: string;
  playerName: string;
  chatType: 'public' | 'private';
}

export default function ChatBox({ roomId, playerName, chatType }: ChatBoxProps) {
  const { socket, room } = useSocket();
  const [newMessage, setNewMessage] = useState('');

  const messages = chatType === 'public' ? room?.messages : room?.privateMessages;
  const me = room?.players.find(p => p.id === socket?.id);
  const canChat = Boolean(me?.isAlive && (chatType === 'public' || (chatType === 'private' && me?.role === 'werewolf')));

  const handleSendMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canChat) return;
    if (newMessage.trim() && socket) {
      const eventName = chatType === 'public' ? 'send-message' : 'send-private-message';
      const messageData = {
        roomId,
        text: newMessage,
      };
      socket.emit(eventName, messageData);
      setNewMessage('');
    }
  };

  return (
    <div className="flex flex-col h-full border rounded-lg bg-white">
      <div className="flex-grow p-4 overflow-y-auto">
        {messages?.map((msg, index) => (
          <div key={index} className="mb-2">
            <strong>{msg.senderName}:</strong> {msg.text}
          </div>
        ))}
      </div>
      <form onSubmit={handleSendMessage} className="flex p-2 border-t">
        <Input
          type="text"
          value={newMessage}
          onChange={(e) => setNewMessage(e.target.value)}
          placeholder="メッセージを入力..."
          className="flex-grow"
          disabled={!canChat}
        />
        <Button type="submit" className="ml-2" disabled={!canChat}>
          送信
        </Button>
      </form>
    </div>
  );
}
