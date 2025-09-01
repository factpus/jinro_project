import { Server as SocketIOServer, Socket } from 'socket.io';
import { GameSettings, ChatMessage, Participant } from './types';
import { getRoom, joinRoom, leaveRoom, updateRoomSettings, createRoom } from './roomManager';
import { startGameTimer, TimerCallbacks } from './gameTimer';
import { assignRolesAndStartGame } from './gameLogic';

export class SocketEventHandler {
  private io: SocketIOServer;
  private socket: Socket;

  constructor(io: SocketIOServer, socket: Socket) {
    this.io = io;
    this.socket = socket;
  }

  public registerHandlers() {
    this.socket.on('createRoom', this.onCreateRoom.bind(this));
    this.socket.on('joinRoom', this.onJoinRoom.bind(this));
    this.socket.on('changeSettings', this.onChangeSettings.bind(this));
    this.socket.on('startGame', this.onStartGame.bind(this));
    this.socket.on('disconnect', this.onDisconnect.bind(this));
    this.socket.on('vote', this.onVote.bind(this));
    this.socket.on('attack', this.onAttack.bind(this));
    this.socket.on('divine', this.onDivine.bind(this));
    this.socket.on('guard', this.onGuard.bind(this));
    this.socket.on('send-message', this.onSendMessage.bind(this));
    this.socket.on('send-private-message', this.onSendPrivateMessage.bind(this));
    this.socket.on('leaveRoom', this.onLeaveRoom.bind(this));
    this.socket.on('resetGame', this.onResetGame.bind(this));
  }

  private onVote({ roomId, targetId }: { roomId: string; targetId: string }) {
    const room = getRoom(roomId);
    if (!room) return;
    const voter = room.players.find(p => p.id === this.socket.id);
    if (!voter || !voter.isAlive || room.currentPhase !== 'voting') return;

    const target = room.players.find(p => p.id === targetId);
    if (!target || !target.isAlive) {
      this.socket.emit('error', { message: '無効な投票対象です。' });
      return;
    }
    if (target.id === voter.id) {
      this.socket.emit('error', { message: '自分に投票することはできません。' });
      return;
    }
    if (room.votes[voter.id]) {
      this.socket.emit('error', { message: '既に投票済みです。' });
      return;
    }

    room.votes[voter.id] = targetId;
    this.io.to(roomId).emit('vote-update', room.votes);
    
  }

  private onAttack({ roomId, targetId }: { roomId: string; targetId: string }) {
    const room = getRoom(roomId);
    if (!room) return;
    const attacker = room.players.find(p => p.id === this.socket.id);
    if (!attacker || attacker.role !== 'werewolf' || !attacker.isAlive || room.currentPhase !== 'night') return;

    const target = room.players.find(p => p.id === targetId);
    if (!target || !target.isAlive) {
      this.socket.emit('error', { message: '無効な襲撃対象です。' });
      return;
    }
    if (target.id === attacker.id) {
      this.socket.emit('error', { message: '自分を襲撃することはできません。' });
      return;
    }
    if (target.role === 'werewolf') {
      this.socket.emit('error', { message: '人狼は人狼を襲撃できません。' });
      return;
    }
    if (room.nightlyActions.attackTarget) {
      this.socket.emit('error', { message: '今夜の襲撃先は既に選択されています。' });
      return;
    }

    room.nightlyActions.attackTarget = targetId;
    this.socket.emit('action-confirmed', { action: 'attack', targetId });
  }

  private onDivine({ roomId, targetId }: { roomId: string; targetId: string }) {
    const room = getRoom(roomId);
    if (!room) return;
    const diviner = room.players.find(p => p.id === this.socket.id);
    if (!diviner || diviner.role !== 'diviner' || !diviner.isAlive || room.currentPhase !== 'night') return;

    const target = room.players.find(p => p.id === targetId);
    if (!target || !target.isAlive) {
      this.socket.emit('error', { message: '無効な占い対象です。' });
      return;
    }
    if (target.id === diviner.id) {
      this.socket.emit('error', { message: '自分を占うことはできません。' });
      return;
    }
    if (room.nightlyActions.divineTarget) {
      this.socket.emit('error', { message: '今夜の占い対象は既に選択されています。' });
      return;
    }

    room.nightlyActions.divineTarget = targetId;
    this.socket.emit('action-confirmed', { action: 'divine', targetId });
  }

  private onGuard({ roomId, targetId }: { roomId: string; targetId: string }) {
    const room = getRoom(roomId);
    if (!room) return;
    const player = room.players.find(p => p.id === this.socket.id);
    if (!player || player.role !== 'knight' || !player.isAlive || room.currentPhase !== 'night') return;

    const target = room.players.find(p => p.id === targetId);
    if (!target || !target.isAlive) {
      this.socket.emit('error', { message: '無効な護衛対象です。' });
      return;
    }
    if (target.id === player.id) {
      this.socket.emit('error', { message: '自分を護衛することはできません。' });
      return;
    }
    if (room.nightlyActions.guardTarget) {
      this.socket.emit('error', { message: '今夜の護衛対象は既に選択されています。' });
      return;
    }

    room.nightlyActions.guardTarget = targetId;
    this.socket.emit('action-confirmed', { action: 'guard', targetId });
  }

  private onCreateRoom({ roomId }: { roomId: string }) {
    if (!roomId ) return;
    const defaultSettings: GameSettings = { werewolfCount: 1, villagerCount: 3, dayTime: 180, nightTime: 60, madmanCount: 0, divinerCount: 1, knightCount: 1 };
    createRoom(roomId, defaultSettings);
    this.socket.join(roomId);
    this.broadcastRoomState(roomId);
  }

  private onJoinRoom({ roomId, playerName, playerId }: { roomId: string; playerName: string; playerId?: string }) {
    if (!roomId || !playerName) return;
    const room = getRoom(roomId);
    if (!room) {
      this.socket.emit('error', { message: 'Room not found' });
      return;
    }
    this.socket.join(roomId);
    joinRoom(roomId, playerName, this.socket.id, playerId);
    this.broadcastRoomState(roomId);
  }

  private onChangeSettings({ roomId, settings }: { roomId: string; settings: Partial<GameSettings> }) {
    const room = getRoom(roomId);
    if (!room) return;
    const player = room.players.find(p => p.id === this.socket.id);
    if (player && player.isHost) {
      updateRoomSettings(roomId, settings);
      this.broadcastRoomState(roomId);
    }
  }

  private onStartGame({ roomId }: { roomId: string }) {
    const room = getRoom(roomId);
    console.log(room);
    if (!room) return;
    const player = room.players.find(p => p.id === this.socket.id);
    if (player && player.isHost) {
      const totalRoles = room.settings.werewolfCount + room.settings.madmanCount + room.settings.divinerCount + room.settings.knightCount + room.settings.villagerCount;
      if (totalRoles !== room.players.length) {
        this.socket.emit('error', { message: 'The total number of roles must match the number of participants.' });
        return;
      }
      assignRolesAndStartGame(roomId);
      const callbacks: TimerCallbacks = {
        onStateUpdate: this.broadcastRoomState.bind(this),
        onMessage: (roomId, message) => { this.io.to(roomId).emit('newMessage', message); },
        onWhisper: (socketId, eventName, payload) => { this.io.to(socketId).emit(eventName, payload); },
        onGameOver: (roomId, winner) => { this.io.to(roomId).emit('gameOver', { winner }); }
      };
      startGameTimer(roomId, callbacks);
      this.io.to(roomId).emit('gameStarted');
      this.broadcastRoomState(roomId);
    }
  }

  private onDisconnect() {
    const roomId = leaveRoom(this.socket.id);
    if (roomId) {
      this.broadcastRoomState(roomId);
    }
  }

  private onLeaveRoom({ roomId }: { roomId: string }) {
    const room = getRoom(roomId);
    if (!room) return;
    const index = room.players.findIndex(p => p.id === this.socket.id);
    if (index !== -1) {
      const leaving = room.players[index];
      room.players.splice(index, 1);
      this.socket.leave(roomId);
      // ホストが抜けたら生存者から新ホストを選任
      if (leaving.isHost) {
        const newHost = room.players.find(p => p.isAlive);
        if (newHost) newHost.isHost = true;
      }
      this.broadcastRoomState(roomId);
    }
  }

  private onResetGame({ roomId }: { roomId: string }) {
    const room = getRoom(roomId);
    if (!room) return;
    const player = room.players.find(p => p.id === this.socket.id);
    if (!player || !player.isHost) {
      this.socket.emit('error', { message: 'ゲームをリセットできるのはオーナーのみです。' });
      return;
    }

    // タイマー停止
    if (room.timerIntervalId) {
      clearInterval(room.timerIntervalId);
      room.timerIntervalId = null;
    }

    // ルーム初期化
    room.currentPhase = 'lobby';
    room.dayNumber = 0;
    room.phaseStartTime = Date.now();
    room.votes = {};
    room.nightlyActions = {};
    room.winner = null;
    room.messages = [];
    room.privateMessages = [];

    // プレイヤー初期化
    room.players.forEach(p => {
      p.isAlive = true;
      p.role = undefined;
    });

    this.broadcastRoomState(roomId);
  }

  private onSendMessage({ roomId, text }: { roomId: string; text: string }) {
    const room = getRoom(roomId);
    if (!room || !text?.trim()) return;
    const sender = room.players.find(p => p.id === this.socket.id);
    if (!sender || !sender.isAlive) {
      this.socket.emit('error', { message: 'メッセージを送信できません。' });
      return;
    }
    const message: ChatMessage = {
      id: Date.now(),
      senderId: sender.id,
      senderName: sender.name,
      text: String(text).slice(0, 2000),
      timestamp: Date.now(),
      isPrivate: false,
    };
    room.messages.push(message);
    // ルーム全体に即時配信
    this.io.to(roomId).emit('newMessage', message);
  }

  private onSendPrivateMessage({ roomId, text }: { roomId: string; text: string }) {
    const room = getRoom(roomId);
    if (!room || !text?.trim()) return;
    const sender = room.players.find(p => p.id === this.socket.id);
    if (!sender || !sender.isAlive || sender.role !== 'werewolf') {
      this.socket.emit('error', { message: '人狼のみがプライベートチャットを使用できます。' });
      return;
    }
    const message: ChatMessage = {
      id: Date.now(),
      senderId: sender.id,
      senderName: sender.name,
      text: String(text).slice(0, 2000),
      timestamp: Date.now(),
      isPrivate: true,
    };
    room.privateMessages.push(message);
    // 人狼陣営にのみ配信
    room.players
      .filter(p => p.role === 'werewolf')
      .forEach(wolf => {
        this.io.to(wolf.id).emit('newMessage', message);
      });
  }

  private broadcastRoomState(roomId: string) {
    const room = getRoom(roomId);
    if (!room) return;

    const elapsed = Date.now() - room.phaseStartTime;
    let timeLeft = 0;
    let phaseDuration = 0;

    if (room.currentPhase === 'day') {
      phaseDuration = room.settings.dayTime * 1000;
    } else if (room.currentPhase === 'voting') {
      phaseDuration = 60 * 1000; // 投票時間は仮で60秒
    } else if (room.currentPhase === 'night') {
      phaseDuration = room.settings.nightTime * 1000;
    }

    if (phaseDuration > 0) {
      timeLeft = Math.max(0, Math.ceil((phaseDuration - elapsed) / 1000));
    }

    room.players.forEach(player => {
      const personalizedParticipants = room.players.map(p => {
        const canSeeRole = (p.id === player.id) || (player.role === 'werewolf' && p.role === 'werewolf');
        
        return {
          id: p.id,
          name: p.name,
          isAlive: p.isAlive,
          isHost: p.isHost,
          role: canSeeRole ? p.role : undefined,
        };
      });

      const payload = {
        roomId: room.roomId,
        ownerId: room.players.find(p => p.isHost)?.id || '',
        players: personalizedParticipants,
        settings: room.settings,
        currentPhase: room.currentPhase,
        dayNumber: room.dayNumber,
        timeLeft: timeLeft,
        votes: room.votes,
        nightlyActions: room.nightlyActions,
        myRole: player.role,
        winner: room.winner,
        messages: room.messages,
        privateMessages: player.role === 'werewolf' ? room.privateMessages : [],
      };
      
      console.log(`[SocketEventHandler] Broadcasting to ${player.id} in room ${room.roomId}`);
      this.io.to(player.id).emit('updateRoom', payload);
    });
  }
}
