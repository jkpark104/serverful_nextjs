/**
 * Pokemon API 호출 함수
 */

import type { Pokemon, PokemonListResponse } from "../types";
import {
  CACHE_REVALIDATE_TIME_SECONDS,
  POKEMON_API_BASE_URL,
  POKEMON_LIST_LIMIT,
} from "./constants";

/**
 * Pokemon 목록을 가져옵니다
 */
export async function fetchPokemonList(
  offset: number = 0
): Promise<PokemonListResponse> {
  const url = `${POKEMON_API_BASE_URL}/pokemon?limit=${POKEMON_LIST_LIMIT}&offset=${offset}`;

  const response = await fetch(url, {
    next: { revalidate: CACHE_REVALIDATE_TIME_SECONDS },
  });

  if (!response.ok) {
    throw new Error("Pokemon 목록을 가져오는데 실패했습니다");
  }

  return response.json();
}

/**
 * Pokemon ID로부터 Pokemon 상세 정보를 가져옵니다
 */
export async function fetchPokemonById(id: number): Promise<Pokemon> {
  const url = `${POKEMON_API_BASE_URL}/pokemon/${id}`;

  const response = await fetch(url, {
    next: { revalidate: CACHE_REVALIDATE_TIME_SECONDS },
  });

  if (!response.ok) {
    throw new Error(`Pokemon(id: ${id})을 가져오는데 실패했습니다`);
  }

  return response.json();
}

/**
 * Pokemon 이름으로부터 Pokemon 상세 정보를 가져옵니다
 */
export async function fetchPokemonByName(name: string): Promise<Pokemon> {
  const url = `${POKEMON_API_BASE_URL}/pokemon/${name}`;

  const response = await fetch(url, {
    next: { revalidate: CACHE_REVALIDATE_TIME_SECONDS },
  });

  if (!response.ok) {
    throw new Error(`Pokemon(name: ${name})을 가져오는데 실패했습니다`);
  }

  return response.json();
}

/**
 * Pokemon URL에서 ID를 추출합니다
 */
export function extractPokemonIdFromUrl(url: string): number {
  const matches = url.match(/\/pokemon\/(\d+)\//);
  if (!matches || !matches[1]) {
    throw new Error("Pokemon ID를 추출할 수 없습니다");
  }
  return parseInt(matches[1], 10);
}
