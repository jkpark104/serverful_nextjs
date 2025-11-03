/**
 * Pokemon 목록 페이지
 */

import type { Pokemon } from "@/domains/pokemon";
import {
  fetchPokemonByName,
  fetchPokemonList,
  PokemonCard,
} from "@/domains/pokemon";
import Link from "next/link";

async function getPokemonListWithDetails(): Promise<Pokemon[]> {
  const listResponse = await fetchPokemonList();

  const pokemonDetailsPromises = listResponse.results.map(async (item) => {
    return fetchPokemonByName(item.name);
  });

  return Promise.all(pokemonDetailsPromises);
}

export default async function PokemonListPage() {
  const pokemonList = await getPokemonListWithDetails();

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="container mx-auto p-8">
        <div className="mb-8">
          <h1 className="text-4xl font-bold mb-2">포켓몬 도감</h1>
          <p className="text-gray-600">
            포켓몬을 클릭하면 상세 정보를 볼 수 있습니다
          </p>
          <Link
            href="/"
            className="text-blue-600 hover:underline inline-block mt-2"
          >
            ← 홈으로 돌아가기
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
          {pokemonList.map((pokemon) => (
            <PokemonCard key={pokemon.id} pokemon={pokemon} />
          ))}
        </div>
      </div>
    </div>
  );
}
