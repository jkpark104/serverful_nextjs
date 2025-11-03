/**
 * Pokemon 스탯 표시 컴포넌트
 */

import type { PokemonStat } from "../types";

interface PokemonStatsProps {
  stats: PokemonStat[];
}

const STAT_MAX_VALUE = 255;

const STAT_NAME_MAP: Record<string, string> = {
  hp: "HP",
  attack: "공격",
  defense: "방어",
  "special-attack": "특수공격",
  "special-defense": "특수방어",
  speed: "스피드",
};

export function PokemonStats({ stats }: PokemonStatsProps) {
  return (
    <div className="space-y-3">
      {stats.map((statInfo) => {
        const statName = statInfo.stat.name;
        const displayName = STAT_NAME_MAP[statName] || statName;
        const percentage = (statInfo.base_stat / STAT_MAX_VALUE) * 100;

        return (
          <div key={statName}>
            <div className="flex justify-between mb-1">
              <span className="text-sm font-medium">{displayName}</span>
              <span className="text-sm text-gray-600">
                {statInfo.base_stat}
              </span>
            </div>
            <div className="w-full bg-gray-200 rounded-full h-2">
              <div
                className="bg-blue-600 h-2 rounded-full transition-all"
                style={{ width: `${percentage}%` }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}
