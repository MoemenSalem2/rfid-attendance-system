import React from 'react';
import { useI18n } from '@/lib/i18n-context';
import { Trophy, Medal } from 'lucide-react';
import { UsosCard } from '@/components/ui/usos-card';

interface LeaderboardEntry {
  department: string;
  score: number;
  present: number;
  total: number;
}

interface LeaderboardProps {
  data: LeaderboardEntry[];
}

export function Leaderboard({ data }: LeaderboardProps) {
  const { t } = useI18n();

  const getRankIcon = (index: number) => {
    switch (index) {
      case 0:
        return <Trophy className="w-6 h-6 text-yellow-500" />;
      case 1:
        return <Medal className="w-6 h-6 text-gray-400" />;
      case 2:
        return <Medal className="w-6 h-6 text-amber-700" />;
      default:
        return <span className="w-6 text-center font-bold text-muted-foreground">#{index + 1}</span>;
    }
  };

  return (
    <UsosCard title={t('Department Leaderboard (Punctuality)')} headerColor="blue">
      <div className="p-4 space-y-4">
        {data.length === 0 ? (
          <div className="text-center text-muted-foreground p-4">
            {t('No data available for leaderboard.')}
          </div>
        ) : (
          data.map((entry, index) => (
            <div key={entry.department} className="flex items-center space-x-4 p-2 rounded-lg hover:bg-muted/50 transition-colors">
              <div className="flex-shrink-0 flex items-center justify-center w-8">
                {getRankIcon(index)}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex justify-between items-end mb-1">
                  <p className="text-sm font-semibold truncate">
                    {entry.department}
                  </p>
                  <span className="text-sm font-bold text-primary">
                    {entry.score}%
                  </span>
                </div>
                <div className="h-2 w-full bg-secondary overflow-hidden rounded-full">
                  <div 
                    className="h-full bg-primary transition-all duration-500 ease-in-out" 
                    style={{ width: `${entry.score}%` }} 
                  />
                </div>
                <p className="text-xs text-muted-foreground mt-1">
                  {entry.present} / {entry.total} {t('Present')}
                </p>
              </div>
            </div>
          ))
        )}
      </div>
    </UsosCard>
  );
}
