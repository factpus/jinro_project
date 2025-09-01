'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { useSocket } from '@/context/SocketContext';
import { useToast } from '@/components/ui/use-toast';
import { GameSettings, Participant } from '@/types';

const PLAYER_INFO_KEY = 'jinroPlayerInfo';

export default function RoomLobbyPage() {
  const params = useParams();
  const router = useRouter();
  const roomId = params.roomId as string;

  const { socket, room, joinRoom } = useSocket();
  const { toast } = useToast();

  const [inputPlayerName, setInputPlayerName] = useState('');
  const [showNameInput, setShowNameInput] = useState(false);

  const me = room?.players.find(p => p.id === socket?.id);
  const isOwner = me?.isHost || false;

  useEffect(() => {
    // このページのルームIDと一致し、進行中のフェーズのみプレイ画面へ遷移
    if (!room) return;
    if (room.roomId !== roomId) return;
    if (room.currentPhase === 'day' || room.currentPhase === 'night' || room.currentPhase === 'voting') {
      router.push(`/rooms/${roomId}/play`);
    }
  }, [room, roomId, router]);

  useEffect(() => {
    // ページ読み込み時に、参加済みか、新規参加かを判断
    try {
      const storedInfoRaw = localStorage.getItem(PLAYER_INFO_KEY);
      if (storedInfoRaw) {
        const storedInfo = JSON.parse(storedInfoRaw);
        if (storedInfo.roomId === roomId) {
          // 参加済み。SocketContextが再接続を処理する
          setShowNameInput(false);
          return;
        }
      }
    } catch (error) {
      localStorage.removeItem(PLAYER_INFO_KEY);
    }
    // 新規参加
    setShowNameInput(true);
  }, [roomId]);

  const handleJoinRoom = () => {
    const trimmedName = inputPlayerName.trim();
    if (trimmedName && roomId) {
      joinRoom(roomId, trimmedName);
      setShowNameInput(false);
    } else {
      toast({ title: 'エラー', description: '名前を入力してください。', variant: 'destructive' });
    }
  };

  const handleSettingsChange = (newSettings: Partial<GameSettings>) => {
    if (isOwner && room && socket) {
      socket.emit('changeSettings', { 
        roomId, 
        settings: { ...room.settings, ...newSettings } 
      });
    }
  };

  const handleRoleCountChange = (role: keyof GameSettings, delta: number) => {
    if (!room) return;

    const newSettings = { ...room.settings };
    const currentCount = newSettings[role] as number;
    const totalPlayers = room.players.length;

    if (currentCount + delta < 0) return;
    if (role === 'werewolfCount' && currentCount + delta < 1) return;

    (newSettings[role] as number) = currentCount + delta;

    const specialRolesCount = Object.entries(newSettings)
      .filter(([key]) => key.endsWith('Count') && key !== 'villagerCount')
      .reduce((sum, [, value]) => sum + (value as number), 0);

    if (totalPlayers < specialRolesCount) {
      return;
    }
    newSettings.villagerCount = totalPlayers - specialRolesCount;

    handleSettingsChange(newSettings);
  };

  const handleStartGame = () => {
    if (isOwner && socket) {
      socket.emit('startGame', { roomId });
    }
  };

  const handleCopyInviteLink = async () => {
    try {
      const origin = typeof window !== 'undefined' ? window.location.origin : '';
      const inviteUrl = `${origin}/rooms/${roomId}`;
      await navigator.clipboard.writeText(inviteUrl);
      toast({ title: '招待リンクをコピーしました', description: inviteUrl, variant: 'success' });
    } catch (e) {
      toast({ title: 'コピーに失敗しました', description: 'お手数ですが手動で共有してください。', variant: 'destructive' });
    }
  };

  if (showNameInput) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center p-24">
        <Card className="w-full max-w-sm space-y-4 p-6">
          <CardHeader>
            <CardTitle className="text-2xl font-bold text-center">あなたの名前を入力してください</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="player-name">名前</Label>
              <Input
                id="player-name"
                type="text"
                placeholder="あなたの名前"
                value={inputPlayerName}
                onChange={(e) => setInputPlayerName(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && handleJoinRoom()}
              />
            </div>
            <Button className="w-full" onClick={handleJoinRoom}>
              ルームに参加
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (!room) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <p>ルーム情報を読み込んでいます...</p>
      </div>
    );
  }

  const { players, settings } = room;

  return (
    <main className="flex min-h-screen items-center justify-center p-4 sm:p-8 bg-gray-100 dark:bg-gray-900">
      <div className="w-full max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        <Card className="lg:col-span-1">
          <CardHeader>
            <CardTitle>参加者一覧</CardTitle>
            <CardDescription>{players?.length || 0}人が参加中</CardDescription>
          </CardHeader>
          <CardContent>
            <ul className="space-y-3">
              {players.map((player: Participant) => (
                <li key={player.id} className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-800 rounded-lg shadow-sm">
                  <span className="font-medium">{player.name}</span>
                  {player.isHost && (
                    <span className="text-xs font-bold text-yellow-500 bg-yellow-100 dark:bg-yellow-900 dark:text-yellow-300 px-2 py-1 rounded-full">オーナー</span>
                  )}
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
            <div>
              <CardTitle>ルーム設定</CardTitle>
              <CardDescription>ルームID: {decodeURIComponent(roomId)}</CardDescription>
            </div>
            <Button size="sm" variant="outline" onClick={handleCopyInviteLink}>招待リンクをコピー</Button>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="space-y-3">
              <Label htmlFor="day-time" className="font-semibold">昼の時間（秒）</Label>
              <Input
                id="day-time"
                type="number"
                value={settings.dayTime}
                disabled={!isOwner}
                onChange={(e) => handleSettingsChange({ dayTime: Number(e.target.value) })}
              />
            </div>
            
            <div className="space-y-4">
              <h3 className="font-semibold">役職設定</h3>
              <div className="p-4 bg-gray-50 dark:bg-gray-800 rounded-lg space-y-3">
                <div className="flex justify-between items-center">
                  <span>村人</span>
                  <span>{settings.villagerCount}人</span>
                </div>
                {(Object.keys(settings).filter(key => key.endsWith('Count')) as Array<keyof GameSettings>).map(role => {
                  if (role === 'villagerCount') return null;
                  return (
                    <div key={role} className="flex justify-between items-center">
                      <span className="capitalize">{role.replace('Count', '')}</span>
                      <div className="flex items-center gap-2">
                        <Button size="sm" variant="outline" disabled={!isOwner} onClick={() => handleRoleCountChange(role, -1)}>-</Button>
                        <span>{settings[role] as number}</span>
                        <Button size="sm" variant="outline" disabled={!isOwner} onClick={() => handleRoleCountChange(role, 1)}>+</Button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {isOwner ? (
              <Button onClick={handleStartGame} className="w-full" size="lg" disabled={settings.villagerCount < 0}>
                {settings.villagerCount < 0 ? '役職の合計が参加人数を超えています' : 'ゲーム開始'}
              </Button>
            ) : (
              <p className="text-center text-gray-600 dark:text-gray-400 pt-4">オーナーがゲームを開始するのを待っています...</p>
            )}
          </CardContent>
        </Card>
      </div>
    </main>
  );
}
