'use client';

import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';

// --- Mock Data ---
const mockGameResult = {
  winningTeam: '村人', // '村人' or '人狼'
  players: [
    { id: '1', name: 'お兄さん', role: '村人' },
    { id: '2', name: 'キルナ', role: '占い師' },
    { id: '3', name: '村人A', role: '村人' },
    { id: '4', name: '村人B', role: '騎士' },
    { id: '5', name: '人狼X', role: '人狼' },
  ],
};

type GameResultPageProps = {
  params: {
    roomId: string;
  };
};

// --- Result Screen Component ---
export default function GameResult({ params }: GameResultPageProps) {
  const router = useRouter();

  const handlePlayAgain = () => {
    router.push(`/rooms/${params.roomId}`);
  };

  const handleGoHome = () => {
    router.push('/');
  };

  const isVillagerWin = mockGameResult.winningTeam === '村人';

  return (
    <div className={`flex flex-col items-center justify-center min-h-screen p-8 ${isVillagerWin ? 'bg-blue-100' : 'bg-gray-800'}`}>
      <div className="w-full max-w-3xl p-8 bg-white rounded-2xl shadow-2xl text-center transform transition-all duration-500 scale-100">
        <h1 className={`text-6xl font-bold mb-4 ${isVillagerWin ? 'text-blue-600' : 'text-red-600'}`}>
          {isVillagerWin ? '村人チームの勝利！' : '人狼チームの勝利…'}
        </h1>
        <p className="text-lg text-gray-600 mb-8">
          {isVillagerWin ? '平和な村を取り戻した！' : '村は人狼の手に落ちてしまった…'}
        </p>

        <div className="p-6 bg-gray-50 rounded-lg">
          <h2 className="text-2xl font-semibold mb-4 text-gray-800">最終結果</h2>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-4 text-left">
            {mockGameResult.players.map((player) => (
              <div key={player.id} className="p-3 bg-white rounded-lg shadow">
                <p className="font-bold text-lg text-gray-900">{player.name}</p>
                <p className="text-gray-600">{player.role}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="mt-8 flex justify-center space-x-4">
          <Button onClick={handlePlayAgain}>
            もう一度遊ぶ
          </Button>
          <Button onClick={handleGoHome} className="bg-white text-blue-500 border border-blue-500 hover:bg-blue-50">
            トップページへ
          </Button>
        </div>
      </div>
    </div>
  );
}