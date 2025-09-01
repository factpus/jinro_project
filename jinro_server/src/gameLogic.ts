import { Room, Participant } from './types';
import { getRoom, getRooms } from './roomManager';

/**
 * 役職を割り当ててゲームを開始する
 */
export function assignRolesAndStartGame(roomId: string) {
  const room = getRoom(roomId);
  if (!room || room.currentPhase !== 'lobby') return;

  const players = [...room.players];
  const { werewolfCount, madmanCount, divinerCount, knightCount } = room.settings;

  // 役職リストを作成
  const roles: ('werewolf' | 'diviner' | 'knight' | 'madman' | 'villager')[] = [];
  for (let i = 0; i < werewolfCount; i++) roles.push('werewolf');
  for (let i = 0; i < madmanCount; i++) roles.push('madman');
  for (let i = 0; i < divinerCount; i++) roles.push('diviner');
  for (let i = 0; i < knightCount; i++) roles.push('knight');
  
  // 残りを村人にする
  const assignedRolesCount = roles.length;
  const villagerCount = players.length - assignedRolesCount;
  for (let i = 0; i < villagerCount; i++) roles.push('villager');

  // 役職をシャッフル
  for (let i = roles.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [roles[i], roles[j]] = [roles[j], roles[i]];
  }

  // 参加者に役職を割り当て
  players.forEach((p, index) => {
    p.role = roles[index];
    console.log(`[Game] Assigned role ${p.role} to ${p.name}`);
  });

  room.players = players;
  room.currentPhase = 'day';
  room.dayNumber = 1;
}

// Helper function to check win condition
export function checkWinCondition(roomId: string): { gameOver: boolean; winner: 'villagers' | 'werewolves' | null } {
  const room = getRooms()[roomId];
  if (!room) return { gameOver: false, winner: null };

  const livingParticipants = room.players.filter(p => p.isAlive);
  if (livingParticipants.length === 0) {
    return { gameOver: false, winner: null };
  }

  const werewolfTeamCount = livingParticipants.filter(p => p.role === 'werewolf' || p.role === 'madman').length;
  const villagerTeamCount = livingParticipants.length - werewolfTeamCount;

  // 人狼チームの勝利条件: 人狼チームの生存者数が、村人チームの生存者数以上になった場合
  if (werewolfTeamCount >= villagerTeamCount) {
    // ただし、人狼が全滅して狂人だけが残っている場合は村人チームの勝利とする
    const livingWerewolfCount = livingParticipants.filter(p => p.role === 'werewolf').length;
    if (livingWerewolfCount === 0) {
      return { gameOver: true, winner: 'villagers' };
    }
    return { gameOver: true, winner: 'werewolves' };
  }

  // 村人チームの勝利条件: 生存している人狼が全員いなくなった場合
  const livingWerewolfCount = livingParticipants.filter(p => p.role === 'werewolf').length;
  if (livingWerewolfCount === 0) {
    return { gameOver: true, winner: 'villagers' };
  }

  return { gameOver: false, winner: null };
}
