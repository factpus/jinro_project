'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { useSocket } from '@/context/SocketContext';

type JoinRoomPageProps = {
  params: {
    roomId: string;
  };
};

export default function JoinRoom({ params }: JoinRoomPageProps) {
  const router = useRouter();
  const { socket, isConnected } = useSocket();
  const [playerName, setPlayerName] = useState('');

  const handleJoinRoom = () => {
    const trimmedName = playerName.trim();
    if (trimmedName === '') {
      alert('名前を入力してください。');
      return;
    }
    if (socket && isConnected) {
      // ブラウザに名前を保存
      sessionStorage.setItem('playerName', trimmedName);
      // サーバーにイベントを送信
      socket.emit('join-room', { roomId: params.roomId, playerName: trimmedName });
      // ルームロビーに移動
      router.push(`/rooms/${params.roomId}`);
    } else {
      alert('サーバーに接続していません。少し待ってからもう一度試してみてね。');
    }
  };

  return (
    <div className="flex flex-col items-center justify-center min-h-screen p-4 bg-gray-100">
      <div className="w-full max-w-sm p-8 space-y-6 bg-white rounded-lg shadow-md">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-gray-900">ルームに参加する</h1>
          <p className="text-gray-600">Room ID: {params.roomId}</p>
        </div>
        
        <div className="space-y-2">
          <Label htmlFor="playerName">あなたの名前</Label>
          <Input
            id="playerName"
            type="text"
            placeholder="例：キルナ"
            value={playerName}
            onChange={(e) => setPlayerName(e.target.value)}
            className="mt-1"
          />
        </div>

        <Button onClick={handleJoinRoom} className="w-full" disabled={!isConnected}>
          {isConnected ? 'この名前で参加する' : '接続中...'}
        </Button>
      </div>
    </div>
  );
}