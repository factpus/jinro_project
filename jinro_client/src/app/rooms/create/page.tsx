'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useSocket } from '@/context/SocketContext'; // useSocketをインポート
import { GameSettings } from '@/types'; // GameSettingsをインポート

export default function CreateRoom() {
  const [roomName, setRoomName] = useState('');
  const router = useRouter();
  const { socket } = useSocket(); // socketを取得

  const handleCreateRoom = () => {
    if (roomName.trim() && socket) {
      const encodedRoomName = encodeURIComponent(roomName.trim());

      // サーバーにcreateRoomイベントを送信
      socket.emit('createRoom', { roomId: encodedRoomName });

      router.push(`/rooms/${encodedRoomName}`);
    }
  };

  return (
    <main className="flex min-h-screen flex-col items-center justify-center p-24">
      <div className="flex flex-col items-center gap-6">
        <h1 className="text-4xl font-bold mb-4">ルーム作成</h1>
        <div className="w-full max-w-sm space-y-2">
          <Label htmlFor="room-name">ルーム名</Label>
          <Input
            id="room-name"
            type="text"
            placeholder="ルーム名を入力"
            value={roomName}
            onChange={(e) => setRoomName(e.target.value)}
            className="text-center"
          />
        </div>
        <Button size="lg" onClick={handleCreateRoom} disabled={!roomName.trim()}>
          ルームを作成する
        </Button>
      </div>
    </main>
  );
}
