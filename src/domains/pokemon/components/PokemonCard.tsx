/**
 * Pokemon 카드 컴포넌트
 */

import Image from "next/image";
import Link from "next/link";
import { POKEMON_TYPE_COLORS } from "../api/constants";
import type { Pokemon } from "../types";

interface PokemonCardProps {
  pokemon: Pokemon;
}

export function PokemonCard({ pokemon }: PokemonCardProps) {
  const imageUrl =
    pokemon.sprites.other["official-artwork"].front_default ||
    pokemon.sprites.front_default;

  return (
    <Link href={`/pokemon/${pokemon.id}`}>
      <div className="border rounded-lg p-4 hover:shadow-lg transition-shadow bg-white cursor-pointer">
        <div className="relative w-full aspect-square mb-4">
          {imageUrl ? (
            <Image
              src={imageUrl}
              alt={pokemon.name}
              fill
              className="object-contain"
              sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center bg-gray-100">
              <span className="text-gray-400">이미지 없음</span>
            </div>
          )}
        </div>

        <div className="text-center">
          <p className="text-sm text-gray-500 mb-1">No. {pokemon.id}</p>
          <h3 className="text-lg font-bold capitalize mb-2">{pokemon.name}</h3>

          <div className="flex gap-2 justify-center">
            {pokemon.types.map((typeInfo) => {
              const typeName = typeInfo.type.name;
              const colorClass = POKEMON_TYPE_COLORS[typeName] || "bg-gray-400";

              return (
                <span
                  key={typeName}
                  className={`${colorClass} text-white text-xs px-3 py-1 rounded-full capitalize`}
                >
                  {typeName}
                </span>
              );
            })}
          </div>
        </div>
      </div>
    </Link>
  );
}
