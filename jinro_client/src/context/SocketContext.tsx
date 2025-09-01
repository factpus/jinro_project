'use client';

import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { io, Socket } from 'socket.io-client';
import { Room } from '@/types';
import { useToast } from '@/components/ui/use-toast';

// localStorageに保存するプレイヤー情報の型
interface PlayerInfo {
  roomId: string;
  playerId: string;
  playerName: string;
  isHost: boolean | undefined
}

const PLAYER_INFO_KEY = 'jinroPlayerInfo';

interface SocketContextType {
  socket: Socket | null;
  isConnected: boolean;
  room: Room | null;
  joinRoom: (roomId: string, playerName: string) => void;
  leaveRoom: () => void;
}

const SocketContext = createContext<SocketContextType>({
  socket: null,
  isConnected: false,
  room: null,
  joinRoom: () => {},
  leaveRoom: () => {},
});

export const useSocket = () => {
  return useContext(SocketContext);
};

export const SocketProvider = ({ children }: { children: React.ReactNode }) => {
  const [socket, setSocket] = useState<Socket | null>(null);
  const [isConnected, setIsConnected] = useState(false);
  const [room, setRoom] = useState<Room | null>(null);
  const [activeRoomId, setActiveRoomId] = useState<string | null>(null);
  const { toast } = useToast();

  const updateAndStorePlayerInfo = useCallback((updatedRoom: Room, currentSocket: Socket) => {
    const me = updatedRoom.players.find(p => p.id === currentSocket.id);
    if (me) {
      const playerInfo: PlayerInfo = {
        roomId: updatedRoom.roomId,
        playerId: me.id,
        playerName: me.name,
        isHost: me.isHost,
      };
      localStorage.setItem(PLAYER_INFO_KEY, JSON.stringify(playerInfo));
    }
  }, []);

  useEffect(() => {
    const socketUrl = process.env.NEXT_PUBLIC_SOCKET_URL || 'http://localhost:3001';
    const newSocket = io(socketUrl, {
      autoConnect: false, // 自動接続を無効化
    });

    setSocket(newSocket);

    const onConnect = () => {
      console.log('Socket connected!', newSocket.id);
      setIsConnected(true);

      // 接続時にlocalStorageの情報を元に自動でルームに再参加を試みる
      try {
        const storedInfoRaw = localStorage.getItem(PLAYER_INFO_KEY);
        if (storedInfoRaw) {
          const storedInfo: PlayerInfo = JSON.parse(storedInfoRaw);
          // 現在URLが /rooms/<id> の場合は、そのルームを優先し、異なる場合は過去の自動再参加をスキップ
          let currentRoomId: string | null = null;
          if (typeof window !== 'undefined') {
            const m = window.location.pathname.match(/^\/rooms\/([^/]+)/);
            currentRoomId = m ? decodeURIComponent(m[1]) : null;
          }

          const shouldAutoRejoin = storedInfo.roomId && storedInfo.playerName && (!currentRoomId || currentRoomId === storedInfo.roomId);
          if (shouldAutoRejoin) {
            newSocket.emit('joinRoom', {
              roomId: storedInfo.roomId,
              playerName: storedInfo.playerName,
              playerId: storedInfo.playerId, // 以前のIDを通知して再接続
            });
            setActiveRoomId(storedInfo.roomId);
          }
        }
      } catch (error) {
        console.error("localStorageからのプレイヤー情報の解析に失敗しました", error);
        localStorage.removeItem(PLAYER_INFO_KEY); // 不正なデータは削除
      }
    };

    const onDisconnect = () => {
      console.log('Socket disconnected!');
      setIsConnected(false);
    };

    const onUpdateRoom = (updatedRoom: Room) => {
      console.log('Room state updated:', updatedRoom);
      setRoom(updatedRoom);
      // サーバーから最新情報を受け取るたびにlocalStorageも更新
      updateAndStorePlayerInfo(updatedRoom, newSocket);
      // リセット後（ロビーへ戻った時）のローカル初期化
      try {
        if (updatedRoom.currentPhase === 'lobby' && updatedRoom.roomId) {
          const memoKey = `memo-${updatedRoom.roomId}-${newSocket.id}`;
          localStorage.removeItem(memoKey);
        }
      } catch {}
    };

    const onActionConfirmed = ({ action, targetId }: { action: 'attack' | 'divine' | 'guard'; targetId: string }) => {
      const actionJa = action === 'attack' ? '襲撃' : action === 'divine' ? '占い' : '護衛';
      toast({ title: `${actionJa}をセットしました`, description: `対象: ${targetId}` });
    };

    const onDivineResult = ({ targetName, isWerewolf }: { targetName: string; isWerewolf: boolean }) => {
      toast({
        title: '占い結果',
        description: `${targetName} は ${isWerewolf ? '人狼' : '人狼ではない'} です。`,
      });
    };

    const onNewMessage = (message: { id: number; senderId: string; senderName: string; text: string; timestamp: number; isPrivate?: boolean }) => {
      // 受信時点で即座にチャットへ反映（次のupdateRoomを待たない）
      setRoom(prev => {
        if (!prev) return prev;
        if (message.isPrivate) {
          return { ...prev, privateMessages: [...prev.privateMessages, message] };
        }
        return { ...prev, messages: [...prev.messages, message] };
      });
    };

    const onError = (payload: { message?: string }) => {
      toast({ title: 'エラー', description: payload?.message ?? '不明なエラーが発生しました', variant: 'destructive' });
    };

    newSocket.on('connect', onConnect);
    newSocket.on('disconnect', onDisconnect);
    newSocket.on('updateRoom', onUpdateRoom);
    newSocket.on('action-confirmed', onActionConfirmed);
    newSocket.on('divine-result', onDivineResult);
    newSocket.on('newMessage', onNewMessage);
    newSocket.on('error', onError);

    // 手動で接続開始
    newSocket.connect();

    return () => {
      newSocket.off('connect', onConnect);
      newSocket.off('disconnect', onDisconnect);
      newSocket.off('updateRoom', onUpdateRoom);
      newSocket.off('action-confirmed', onActionConfirmed);
      newSocket.off('divine-result', onDivineResult);
      newSocket.off('newMessage', onNewMessage);
      newSocket.off('error', onError);
      newSocket.disconnect();
    };
  }, [updateAndStorePlayerInfo]);

  const joinRoom = useCallback((roomId: string, playerName:string) => {
    // 既存の部屋があれば離脱を通知
    if (activeRoomId && activeRoomId !== roomId) {
      socket?.emit('leaveRoom', { roomId: activeRoomId });
    }
    // ユーザーが意図してルームに参加する場合、古い情報はクリアする
    localStorage.removeItem(PLAYER_INFO_KEY);
    setActiveRoomId(roomId);
    socket?.emit('joinRoom', { roomId, playerName });
  }, [socket, activeRoomId]);

  const leaveRoom = useCallback(() => {
    localStorage.removeItem(PLAYER_INFO_KEY);
    if (activeRoomId) {
      // ルーム固有のメモをクリア
      try {
        if (socket?.id) {
          const memoKey = `memo-${activeRoomId}-${socket.id}`;
          localStorage.removeItem(memoKey);
        }
      } catch {}
      socket?.emit('leaveRoom', { roomId: activeRoomId });
    }
    setActiveRoomId(null);
    setRoom(null);
  }, [socket, activeRoomId]);

  return (
    <SocketContext.Provider value={{ socket, isConnected, room, joinRoom, leaveRoom }}>
      {children}
    </SocketContext.Provider>
  );
};
