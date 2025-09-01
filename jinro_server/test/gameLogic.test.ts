import { describe, it, expect, beforeEach } from 'vitest';
import { createRoom, joinRoom, getRoom } from '../src/roomManager';
import { assignRolesAndStartGame, checkWinCondition } from '../src/gameLogic';
import type { GameSettings } from '../src/types';

const DEFAULT_SETTINGS: GameSettings = {
  werewolfCount: 1,
  madmanCount: 0,
  divinerCount: 1,
  knightCount: 1,
  villagerCount: 2,
  dayTime: 60,
  nightTime: 30,
};

describe('gameLogic basics', () => {
  const roomId = 't-room-1';

  beforeEach(() => {
    // Create a fresh room and participants per test
    createRoom(roomId, { ...DEFAULT_SETTINGS });
    joinRoom(roomId, 'A', 's1');
    joinRoom(roomId, 'B', 's2');
    joinRoom(roomId, 'C', 's3');
    joinRoom(roomId, 'D', 's4');
  });

  it('assigns roles and starts the game (phase = day)', () => {
    assignRolesAndStartGame(roomId);
    const room = getRoom(roomId)!;
    expect(room.currentPhase).toBe('day');
    expect(room.players.length).toBe(4);
    // roles should be assigned on all players
    expect(room.players.every(p => !!p.role)).toBe(true);
  });

  it('villagers win when all werewolves are dead', () => {
    assignRolesAndStartGame(roomId);
    const room = getRoom(roomId)!;
    // kill all werewolves
    room.players.forEach(p => {
      if (p.role === 'werewolf') p.isAlive = false;
    });
    const res = checkWinCondition(roomId);
    expect(res.gameOver).toBe(true);
    expect(res.winner).toBe('villagers');
  });

  it('werewolves win when werewolf team >= villagers', () => {
    assignRolesAndStartGame(roomId);
    const room = getRoom(roomId)!;
    // leave only werewolf team alive
    room.players.forEach(p => {
      // werewolf or madman remain alive; others die
      const wolfTeam = p.role === 'werewolf' || p.role === 'madman';
      p.isAlive = wolfTeam;
    });
    const res = checkWinCondition(roomId);
    // if no living werewolf at all, villagers should win; otherwise werewolves
    const anyLivingWolf = room.players.some(p => p.isAlive && p.role === 'werewolf');
    expect(res.gameOver).toBe(true);
    expect(res.winner).toBe(anyLivingWolf ? 'werewolves' : 'villagers');
  });
});

