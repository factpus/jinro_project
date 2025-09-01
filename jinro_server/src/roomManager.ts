import { Room, Participant, GameSettings } from './types';

const rooms: Record<string, Room> = {};

/**
 * 新しいルームを作成する
 * @returns 作成に成功したか
 */
export function createRoom(roomId: string, settings: GameSettings): boolean {
  if (rooms[roomId]) {
    console.log(`[Room] Room ${roomId} already exists.`);
    return false; // すでにルームが存在する
  }
  rooms[roomId] = {
    roomId: roomId,
    players: [],
    messages: [],
    privateMessages: [],
    currentPhase: 'lobby',
    dayNumber: 0,
    phaseStartTime: Date.now(),
    timerIntervalId: null,
    settings: settings,
    votes: {},
    nightlyActions: {},
    winner: null,
  };
  console.log(`-------[Room] Room ${roomId} created.----------`);
  return true;
}

/**
 * プレイヤーをルームに参加させる
 * @returns 参加後のルーム情報
 */
export function joinRoom(roomId: string, playerName: string, newSocketId: string, oldSocketId?: string): Room {
  let room = rooms[roomId];
  if (!room) {
    const defaultSettings: GameSettings = { werewolfCount: 1, villagerCount: 5, dayTime: 300, nightTime: 60, madmanCount: 0, divinerCount: 0, knightCount: 0 };
    createRoom(roomId, defaultSettings);
    room = rooms[roomId];
  }

  // 再接続の場合: oldSocketIdでプレイヤーを探し、新しいsocketIdに更新
  const existingParticipant = oldSocketId ? room.players.find(p => p.id === oldSocketId) : undefined;

  if (existingParticipant) {
    console.log(`[Room] Reconnecting player ${existingParticipant.name} in ${roomId}. New ID: ${newSocketId}`);
    existingParticipant.id = newSocketId; // Socket IDを更新
    existingParticipant.name = playerName; // 名前も更新（変更されている可能性があるため）
  } else {
    // 新規参加の場合
    const isPlayerAlreadyIn = room.players.some(p => p.id === newSocketId);
    if (!isPlayerAlreadyIn) {
      const newParticipant: Participant = {
        id: newSocketId,
        name: playerName,
        isHost: room.players.length === 0, // 最初の参加者をホストとする
        isAlive: true,
      };
      room.players.push(newParticipant);
      console.log(`[Room] New player ${playerName} (${newSocketId}) joined ${roomId}`);
    }
  }
  
  return room;
}

/**
 * プレイヤーをルームから退出させる
 * @returns プレイヤーが退出したルームID。どこにもいなければnull
 */
export function leaveRoom(socketId: string): string | null {
  for (const roomId in rooms) {
    const room = rooms[roomId];
    const participantIndex = room.players.findIndex(p => p.id === socketId);

    if (participantIndex !== -1) {
      const leavingPlayer = room.players[participantIndex];
      console.log(`[Room] ${leavingPlayer.name} (${socketId}) left ${roomId}`);
      
      // ゲームがロビーフェーズの場合、プレイヤーを削除
      if (room.currentPhase === 'lobby') {
        room.players.splice(participantIndex, 1);
      } else {
        // ゲーム中の場合、生存状態をfalseにする
        leavingPlayer.isAlive = false;
        console.log(`[Game] ${leavingPlayer.name} is now marked as disconnected (not alive).`);
      }

      // もしオーナーが退出したら、次の参加者を新しいオーナーにする
      if (leavingPlayer.isHost && room.players.length > 0) {
        const newHost = room.players.find(p => p.isAlive);
        if (newHost) {
          newHost.isHost = true;
          console.log(`[Room] New host is ${newHost.name} in ${roomId}`);
        }
      }

      // ルームに生存者がいなくなったらタイマーを止めてルームを削除
      const aliveParticipants = room.players.filter(p => p.isAlive);
      if (aliveParticipants.length === 0) {
        if (room.timerIntervalId) {
          clearInterval(room.timerIntervalId);
        }
        delete rooms[roomId];
        console.log(`[Room] Room ${roomId} deleted as no one is left.`);
      }
      return roomId;
    }
  }
  return null;
}

/**
 * ルームの設定を更新する
 */
export function updateRoomSettings(roomId: string, newSettings: Partial<GameSettings>) {
  const room = getRoom(roomId);
  if (room) {
    room.settings = { ...room.settings, ...newSettings };
    console.log(`[Room] Settings updated in ${roomId}`);
  }
}

export function getRoom(roomId: string): Room | undefined {
  return rooms[roomId];
}

export function getRooms(): Record<string, Room> {
  return rooms;
}
