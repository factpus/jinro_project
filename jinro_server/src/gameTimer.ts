import { Room, ChatMessage } from './types';
import { getRooms } from './roomManager';
import { checkWinCondition } from './gameLogic';

// コールバック関数のためのインターフェース定義
export interface TimerCallbacks {
  onStateUpdate: (roomId: string) => void;
  onMessage: (roomId: string, message: ChatMessage) => void;
  onWhisper: (socketId: string, eventName: string, payload: { targetName: string; isWerewolf: boolean; }) => void;
  onGameOver: (roomId: string, winner: 'villagers' | 'werewolves') => void;
}

export function startGameTimer(roomId: string, callbacks: TimerCallbacks) {
  const room = getRooms()[roomId];
  if (!room) return;

  if (room.timerIntervalId) {
    clearInterval(room.timerIntervalId);
  }

  room.phaseStartTime = Date.now();

  if (room.currentPhase === 'day') {
    room.votes = {};
  } else if (room.currentPhase === 'night') {
    room.nightlyActions = {};
  }

  room.timerIntervalId = setInterval(() => {
    callbacks.onStateUpdate(roomId);

    const elapsed = Date.now() - room.phaseStartTime;
    let phaseDuration = 0;

    if (room.currentPhase === 'day') {
      phaseDuration = room.settings.dayTime * 1000;
    } else if (room.currentPhase === 'voting') {
      phaseDuration = 60 * 1000; // 投票時間は仮で60秒
    } else if (room.currentPhase === 'night') {
      phaseDuration = room.settings.nightTime * 1000;
    }

    if (phaseDuration > 0 && elapsed >= phaseDuration) {
      clearInterval(room.timerIntervalId!);
      room.timerIntervalId = null;

      // 次のフェーズへの遷移処理
      transitionToNextPhase(roomId, callbacks);
    }
  }, 1000);
}

function transitionToNextPhase(roomId: string, callbacks: TimerCallbacks) {
  const room = getRooms()[roomId];
  if (!room) return;

  let nextPhase: Room['currentPhase'] | null = null;
  let messageText: string | null = null;

  if (room.currentPhase === 'day') {
    nextPhase = 'voting';
    room.votes = {}; // 投票フェーズの開始時に投票記録をリセット
    messageText = '投票の時間です。追放したい人に投票してください。(60秒)';
  } else if (room.currentPhase === 'voting') {
    handleVotingResult(roomId, callbacks);
    // 勝利判定後に次のフェーズが決まるので、ここでは何もしない
    return;
  } else if (room.currentPhase === 'night') {
    handleNightActionResult(roomId, callbacks);
    // 勝利判定後に次のフェーズが決まるので、ここでは何もしない
    return;
  }

  if (nextPhase) {
    room.currentPhase = nextPhase;
    if (messageText) {
      const message: ChatMessage = createServerMessage(messageText);
      room.messages.push(message);
      callbacks.onMessage(roomId, message);
    }
    startGameTimer(roomId, callbacks);
  }
}

function handleVotingResult(roomId: string, callbacks: TimerCallbacks) {
  const room = getRooms()[roomId];
  if (!room) return;

  const voteCounts: Record<string, number> = {};
  Object.values(room.votes).forEach(targetId => {
    voteCounts[targetId] = (voteCounts[targetId] || 0) + 1;
  });

  let executedPlayerId: string | null = null;
  const maxVotes = Math.max(...Object.values(voteCounts), 0);
  const candidates = Object.keys(voteCounts).filter(id => voteCounts[id] === maxVotes);
  if (maxVotes > 0 && candidates.length === 1) {
    executedPlayerId = candidates[0];
  }

  let messageText = '投票の結果、追放される人はいませんでした。';
  if (executedPlayerId) {
    const executedPlayer = room.players.find(p => p.id === executedPlayerId);
    if (executedPlayer) {
      executedPlayer.isAlive = false;
      messageText = `投票の結果、${executedPlayer.name}さんが追放されました。`;
    }
  }
  const message = createServerMessage(messageText);
  room.messages.push(message);
  callbacks.onMessage(roomId, message);
  callbacks.onStateUpdate(roomId);

  if (checkAndHandleWinCondition(roomId, callbacks)) return;

  // 夜へ
  room.currentPhase = 'night';
  const nightMessage = createServerMessage(`夜になりました。人狼は話し合ってください。(${room.settings.nightTime}秒)`);
  room.messages.push(nightMessage);
  callbacks.onMessage(roomId, nightMessage);
  startGameTimer(roomId, callbacks);
}

function handleNightActionResult(roomId: string, callbacks: TimerCallbacks) {
  const room = getRooms()[roomId];
  if (!room) return;

  const { attackTarget, guardTarget, divineTarget } = room.nightlyActions;

  // 護衛が成功したか判定
  const isGuarded = attackTarget && attackTarget === guardTarget;

  // 襲撃処理
  let messageText = '昨夜は犠牲者が出ませんでした。';
  if (attackTarget && !isGuarded) {
    const victim = room.players.find(p => p.id === attackTarget);
    if (victim) {
      victim.isAlive = false;
      messageText = `昨夜の犠牲者は、${victim.name}さんでした。`;
    }
  } else if (isGuarded) {
    messageText = '昨夜は犠牲者が出ませんでした。何者かが襲撃から守ったようです。';
  }

  const morningMessage = createServerMessage(messageText);
  room.messages.push(morningMessage);
  callbacks.onMessage(roomId, morningMessage);
  // 直ちに状態を反映（被害者のisAlive更新など）
  callbacks.onStateUpdate(roomId);

  // 占い処理
  if (divineTarget) {
    const diviner = room.players.find(p => p.role === 'diviner' && p.isAlive);
    const target = room.players.find(p => p.id === divineTarget);
    if (diviner && target) {
      const isWerewolf = target.role === 'werewolf';
      callbacks.onWhisper(diviner.id, 'divine-result', { 
        targetName: target.name, 
        isWerewolf 
      });
    }
  }

  if (checkAndHandleWinCondition(roomId, callbacks)) return;

  // 次の日の昼へ
  room.dayNumber++;
  room.currentPhase = 'day';
  const dayMessage = createServerMessage(`${room.dayNumber}日目の朝です。議論してください。(${room.settings.dayTime}秒)`);
  room.messages.push(dayMessage);
  callbacks.onMessage(roomId, dayMessage);
  callbacks.onStateUpdate(roomId);
  startGameTimer(roomId, callbacks);
}

function checkAndHandleWinCondition(roomId: string, callbacks: TimerCallbacks): boolean {
  const room = getRooms()[roomId];
  if (!room) return false;

  const winResult = checkWinCondition(roomId);
  if (winResult.gameOver && winResult.winner) {
    room.currentPhase = 'result';
    room.winner = winResult.winner;
    callbacks.onGameOver(roomId, winResult.winner);
    callbacks.onStateUpdate(roomId);
    return true;
  }
  return false;
}

function createServerMessage(text: string): ChatMessage {
  return {
    id: Date.now(),
    senderId: 'server',
    senderName: 'ゲームマスター',
    text,
    timestamp: Date.now(),
    isPrivate: false,
  };
}
