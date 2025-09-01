import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import React from 'react';

vi.mock('@/context/SocketContext', () => {
  return {
    useSocket: () => ({
      socket: null,
      room: {
        roomId: 't-room',
        players: [
          { id: 'x', name: 'You', isAlive: false, isHost: false },
        ],
        messages: [],
        privateMessages: [],
        currentPhase: 'day',
        dayNumber: 1,
        phaseStartTime: Date.now(),
        timerIntervalId: null,
        settings: {
          werewolfCount: 1, madmanCount: 0, divinerCount: 0, knightCount: 0, villagerCount: 1,
          dayTime: 60, nightTime: 30,
        },
        votes: {},
        nightlyActions: {},
        winner: null,
      },
    }),
  };
});

import ChatBox from '@/components/ChatBox';

describe('ChatBox', () => {
  it('disables input when user cannot chat (e.g., dead)', () => {
    render(<ChatBox roomId="t-room" playerName="Taro" chatType="public" />);
    const input = screen.getByPlaceholderText('メッセージを入力...') as HTMLInputElement;
    expect(input).toBeDisabled();
  });
});

