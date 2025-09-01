'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useSocket } from '@/context/SocketContext';
import ChatBox from '@/components/ChatBox';
import { Textarea } from '@/components/ui/textarea'; // Textareaをインポート
import type { Participant } from '@/types';

export default function PlayPage() {
  const params = useParams();
  const roomId = params.roomId as string;
  const router = useRouter();
  const { socket, room, leaveRoom } = useSocket();

  // 必ずフック宣言より前にreturnしない（フック順序維持のため）

  const [playerName, setPlayerName] = useState<string | null>(null);
  const [memoContent, setMemoContent] = useState(''); // メモ帳のstate
  const [remainingTime, setRemainingTime] = useState(0); // 残り時間

  const me = room?.players.find(p => p.id === socket?.id);
  const myRole = me?.role; // 自分の役職を取得

  // 役職名を文字列リテラルに修正
  const isWerewolf = myRole === 'werewolf';
  const isDiviner = myRole === 'diviner';
  const isKnight = myRole === 'knight';

  // リセット後（ロビーに戻ったら）ロビー画面へ戻す
  useEffect(() => {
    if (room?.currentPhase === 'lobby' && room.roomId === roomId) {
      router.push(`/rooms/${roomId}`);
    }
  }, [room?.currentPhase, room?.roomId, roomId, router]);

  useEffect(() => {
    const name = localStorage.getItem('playerName');
    if (name) {
      setPlayerName(name);
    }
  }, []);

  // メモ帳のローカルストレージ保存・読み込み
  useEffect(() => {
    const memoKey = `memo-${roomId}-${socket?.id}`;
    const savedMemo = localStorage.getItem(memoKey);
    if (savedMemo) {
      setMemoContent(savedMemo);
    }
  }, [roomId, socket?.id]);

  useEffect(() => {
    if (socket && roomId) {
      socket.emit('client-ready', { roomId });
    }
  }, [socket, roomId]);

  useEffect(() => {
    let timer: NodeJS.Timeout;
    if (room && room.currentPhase !== 'lobby' && room.currentPhase !== 'result') {
      // サーバーから送られてくるtimeLeftを初期値として設定
      setRemainingTime(room.timeLeft || 0);

      timer = setInterval(() => {
        setRemainingTime(prevTime => {
          if (prevTime <= 1) { // 0秒になったらタイマーをクリア
            clearInterval(timer);
            return 0;
          }
          return prevTime - 1;
        });
      }, 1000);

    } else {
      setRemainingTime(0);
    }

    return () => clearInterval(timer);
  }, [room]); // roomが更新されたらタイマーを再設定

  const handleMemoChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const newContent = e.target.value;
    setMemoContent(newContent);
    const memoKey = `memo-${roomId}-${socket?.id}`;
    localStorage.setItem(memoKey, newContent);
  };

  // プレイヤーの生死状態に応じたスタイル
  const getPlayerStyle = (player: Participant) => {
    return player.isAlive ? '' : 'opacity-50 line-through';
  };

  const isLoading = !room || !socket || !room.players;

  if (isLoading) {
    return (
      <div className="container mx-auto p-4 h-screen flex flex-col items-center justify-center">
        <h1 className="text-2xl font-bold">ゲーム情報を読み込んでいます...</h1>
        <p>しばらくお待ちください。</p>
      </div>
    );
  }

  if (room?.currentPhase === 'result') {
    const winnerText = room.winner === 'werewolves' ? '人狼チームの勝利！' : '村人チームの勝利！';
    return (
      <div className="container mx-auto p-8 h-screen flex flex-col items-center justify-center text-center">
        <h1 className="text-3xl font-bold mb-4">ゲーム終了</h1>
        <p className="text-xl mb-8">{winnerText}</p>
        <div className="flex gap-4">
          {me?.isHost && (
            <button
              className="px-6 py-3 rounded-md bg-blue-600 text-white hover:bg-blue-700"
              onClick={() => socket?.emit('resetGame', { roomId })}
            >
              このルームのまま新しいゲームを続ける
            </button>
          )}
          <button
            className="px-6 py-3 rounded-md bg-gray-600 text-white hover:bg-gray-700"
            onClick={() => { leaveRoom(); router.push('/'); }}
          >
            退出
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-4 h-screen flex flex-col">
      <div className="flex items-center justify-between mb-4">
        <h1 className="text-2xl font-bold">ゲームプレイ画面</h1>
        <button
          className="px-4 py-2 rounded-md bg-gray-600 text-white hover:bg-gray-700"
          onClick={() => { leaveRoom(); router.push('/'); }}
        >
          退出
        </button>
      </div>
      <p className="mb-4">ルームID: {roomId}</p>
      <p className="mb-4">あなたの役職: {me?.role || '未定'}</p>
      <p className="mb-2">現在のフェーズ: {room?.currentPhase || '未開始'}</p>
      <p className="mb-2">日目: {room?.dayNumber || 0}日目</p>
      <p className="mb-4">残り時間: {remainingTime !== undefined ? `${remainingTime}秒` : '--'}</p>

      {/* 3カラムレイアウト */}
      <div className="flex-grow grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* 左カラム: 参加者リスト（サイドバー） */}
        <div className="bg-gray-100 dark:bg-gray-800 p-4 rounded-lg flex flex-col">
          <h2 className="text-xl font-semibold mb-2">参加者リスト</h2>
          <div className="flex-grow overflow-y-auto">
            <ul className="space-y-2">
              {room?.players.map(player => (
                <li key={player.id} className={`flex items-center justify-between p-2 rounded-md ${getPlayerStyle(player)}`}>
                  <span>{player.name}</span>
                  {/* 投票フェーズで、自分が生存していて、まだ投票してない場合 */}
                  {room?.currentPhase === 'voting' && me?.isAlive && player.isAlive && player.id !== me?.id && !room?.votes?.[me.id] && (
                    <button className="ml-2 px-3 py-1 bg-green-500 text-white rounded-md"
                            onClick={() => socket?.emit('vote', { roomId, targetId: player.id })}>
                      投票
                    </button>
                  )}
                  {/* 夜フェーズで、自分が人狼で、まだ襲撃してない場合 */}
                  {room?.currentPhase === 'night' && isWerewolf && me?.isAlive && player.isAlive && player.id !== me?.id && player.role !== 'werewolf' && !room?.nightlyActions?.attackTarget && (
                    <button className="ml-2 px-3 py-1 bg-red-500 text-white rounded-md"
                            onClick={() => socket?.emit('attack', { roomId, targetId: player.id })}>
                      襲撃
                    </button>
                  )}
                  {/* 夜フェーズで、自分が占い師で、まだ占ってない場合 */}
                  {room?.currentPhase === 'night' && isDiviner && me?.isAlive && player.isAlive && player.id !== me?.id && !room?.nightlyActions?.divineTarget && (
                    <button className="ml-2 px-3 py-1 bg-purple-500 text-white rounded-md"
                            onClick={() => socket?.emit('divine', { roomId, targetId: player.id })}>
                      占う
                    </button>
                  )}
                  {/* 夜フェーズで、自分が騎士で、まだ護衛してない場合 */}
                  {room?.currentPhase === 'night' && isKnight && me?.isAlive && player.isAlive && player.id !== me?.id && !room?.nightlyActions?.guardTarget && (
                    <button className="ml-2 px-3 py-1 bg-yellow-500 text-white rounded-md"
                            onClick={() => socket?.emit('guard', { roomId, targetId: player.id })}>
                      護衛
                    </button>
                  )}
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* 中央カラム: 既存のチャットボックス */}
        <div className="lg:col-span-1 flex flex-col">
          <h2 className="text-xl font-semibold mb-2">全体チャット</h2>
          <div className="flex-grow h-full">
            <ChatBox roomId={roomId} playerName={playerName || ''} chatType="public" />
          </div>
        </div>

        {/* 右カラム: メモ/人狼チャットのプレースホルダー */}
        <div className="bg-gray-100 dark:bg-gray-800 p-4 rounded-lg flex flex-col">
          <h2 className="text-xl font-semibold mb-2">{isWerewolf ? '人狼チャット' : 'メモ'}</h2>
          <div className="flex-grow overflow-y-auto">
            {isWerewolf ? (
              <ChatBox roomId={roomId} playerName={playerName || ''} chatType="private" />
            ) : (
              <Textarea
                placeholder="ここにメモを書いてください。これはあなたにしか見えません。"
                value={memoContent}
                onChange={handleMemoChange}
                className="w-full h-full resize-none"
              />
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
