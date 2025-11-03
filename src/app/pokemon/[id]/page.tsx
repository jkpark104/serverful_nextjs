/**
 * Pokemon 상세 페이지
 */

import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import { fetchPokemonById } from "@/domains/pokemon";
import { PokemonStats } from "@/domains/pokemon";
import { POKEMON_TYPE_COLORS } from "@/domains/pokemon";

interface PokemonDetailPageProps {
  params: Promise<{
    id: string;
  }>;
}

async function getPokemonDetail(id: string) {
  const pokemonId = parseInt(id, 10);

  if (isNaN(pokemonId) || pokemonId < 1) {
    notFound();
  }

  try {
    return await fetchPokemonById(pokemonId);
  } catch (error) {
    notFound();
  }
}

export default async function PokemonDetailPage({
  params,
}: PokemonDetailPageProps) {
  const { id } = await params;
  const pokemon = await getPokemonDetail(id);

  const imageUrl =
    pokemon.sprites.other["official-artwork"].front_default ||
    pokemon.sprites.front_default;

  const heightInMeters = pokemon.height / 10;
  const weightInKg = pokemon.weight / 10;

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="container mx-auto p-8">
        <Link
          href="/pokemon"
          className="text-blue-600 hover:underline inline-block mb-6"
        >
          ← 목록으로 돌아가기
        </Link>

        <div className="bg-white rounded-lg shadow-lg p-8">
          <div className="grid md:grid-cols-2 gap-8">
            {/* 왼쪽: 이미지 */}
            <div>
              <div className="relative w-full aspect-square bg-gray-100 rounded-lg">
                {imageUrl ? (
                  <Image
                    src={imageUrl}
                    alt={pokemon.name}
                    fill
                    className="object-contain p-8"
                    priority
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center">
                    <span className="text-gray-400">이미지 없음</span>
                  </div>
                )}
              </div>
            </div>

            {/* 오른쪽: 정보 */}
            <div>
              <div className="mb-6">
                <p className="text-gray-500 text-lg mb-2">No. {pokemon.id}</p>
                <h1 className="text-4xl font-bold capitalize mb-4">
                  {pokemon.name}
                </h1>

                <div className="flex gap-2 mb-6">
                  {pokemon.types.map((typeInfo) => {
                    const typeName = typeInfo.type.name;
                    const colorClass =
                      POKEMON_TYPE_COLORS[typeName] || "bg-gray-400";

                    return (
                      <span
                        key={typeName}
                        className={`${colorClass} text-white px-4 py-2 rounded-full capitalize font-medium`}
                      >
                        {typeName}
                      </span>
                    );
                  })}
                </div>
              </div>

              {/* 기본 정보 */}
              <div className="mb-6">
                <h2 className="text-xl font-bold mb-4">기본 정보</h2>
                <div className="grid grid-cols-2 gap-4">
                  <div className="bg-gray-50 p-4 rounded">
                    <p className="text-sm text-gray-600 mb-1">키</p>
                    <p className="text-lg font-semibold">
                      {heightInMeters.toFixed(1)}m
                    </p>
                  </div>
                  <div className="bg-gray-50 p-4 rounded">
                    <p className="text-sm text-gray-600 mb-1">무게</p>
                    <p className="text-lg font-semibold">
                      {weightInKg.toFixed(1)}kg
                    </p>
                  </div>
                </div>
              </div>

              {/* 특성 */}
              <div className="mb-6">
                <h2 className="text-xl font-bold mb-4">특성</h2>
                <div className="flex flex-wrap gap-2">
                  {pokemon.abilities.map((abilityInfo) => (
                    <span
                      key={abilityInfo.ability.name}
                      className="bg-blue-100 text-blue-800 px-3 py-1 rounded-full text-sm capitalize"
                    >
                      {abilityInfo.ability.name}
                      {abilityInfo.is_hidden && " (숨겨진 특성)"}
                    </span>
                  ))}
                </div>
              </div>

              {/* 스탯 */}
              <div>
                <h2 className="text-xl font-bold mb-4">능력치</h2>
                <PokemonStats stats={pokemon.stats} />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

