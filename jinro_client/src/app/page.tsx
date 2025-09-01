'use client';

import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useState } from 'react';

export default function Home() {
  const [roomId, setRoomId] = useState('');

  return (
    <main className="flex min-h-screen flex-col items-center justify-center p-24">
      <h1 className="text-4xl font-bold mb-8">人狼ゲーム</h1>
      <div className="flex flex-col items-center gap-6">
        <Link href="/rooms/create">
          <Button size="lg">
            ルームを作成する
          </Button>
        </Link>
        <div className="flex w-full max-w-sm items-center space-x-2">
          <Input
            type="text"
            placeholder="ルームID"
            value={roomId}
            onChange={(e) => setRoomId(e.target.value)}
            className="text-center"
          />
          <Link href={`/rooms/${roomId}`}>
            <Button disabled={!roomId}>
              ルームに参加する
            </Button>
          </Link>
        </div>
      </div>
    </main>
  );
}
