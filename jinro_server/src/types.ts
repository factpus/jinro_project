export interface Participant {
  id: string;
  name: string;
  role?: 'werewolf' | 'diviner' | 'knight' | 'madman' | 'villager';
  isHost: boolean; // 必須プロパティに変更
  isAlive: boolean;
}

export interface ChatMessage {
  id: number;
  senderId: string; // Socket ID of the sender
  senderName: string;
  text: string;
  timestamp: number;
  isPrivate?: boolean; // Indicate if message is private
}

export interface GameSettings {
  werewolfCount: number;
  madmanCount: number;
  divinerCount: number;
  knightCount: number;
  villagerCount: number;
  dayTime: number; // in seconds
  nightTime: number; // in seconds
}

export interface Room {
  roomId: string;
  players: Participant[];
  messages: ChatMessage[]; // Public messages
  privateMessages: ChatMessage[]; // Private messages for werewolves
  currentPhase: 'lobby' | 'day' | 'night' | 'voting' | 'result';
  dayNumber: number;
  phaseStartTime: number; // Timestamp when current phase started
  timerIntervalId: NodeJS.Timeout | null;
  settings: GameSettings; // Store game settings
  votes: Record<string, string>; // voterId -> targetId
  nightlyActions: {
    attackTarget?: string | null; // 人狼の襲撃対象
    divineTarget?: string | null; // 占い師の占い対象
    guardTarget?: string | null; // 騎士の護衛対象
  };
  winner: 'villagers' | 'werewolves' | null; // 追加
  timeLeft?: number; // 残り時間 (秒)
}

// このPlayer型はクライアント側の型と重複しているため、
// サーバーサイドではParticipant型に統一することを推奨
export interface Player {
  name: string;
  id: string;
  role: string;
  isHost: boolean;
  isAlive: boolean;
  isWerewolf: boolean;
}

export interface GameState {
  roomId: string;
  players: Participant[];
  settings: GameSettings;
  currentPhase: 'lobby' | 'day' | 'night' | 'voting' | 'result';
  dayNumber: number;
  timeLeft: number;
  myRole?: string;
  winner?: 'villagers' | 'werewolves';
}
