/** Palavras sem significado, para não coincidir com o nome de uma empresa de verdade. */
export const INVENTED_NAMES: readonly string[] = [
  'Zorvane',
  'Quimbrel',
  'Tavorna',
  'Brisalto',
  'Lumidor',
  'Fenarque',
  'Morvila',
  'Caldrim',
  'Veltara',
  'Drovena',
  'Pelimar',
  'Obrivane',
];

/** Número estável a partir de um texto (FNV-1a de 32 bits). */
export function numberFrom(seed: string): number {
  let hash = 0x811c9dc5;

  for (const character of seed) {
    hash = Math.imul(hash ^ (character.codePointAt(0) ?? 0), 0x01000193);
  }

  return hash >>> 0;
}

/** Celular brasileiro começa com 9 depois do DDD. Com 0, o número não existe. */
export function inventedPhone(seed: string): string {
  const digits = (numberFrom(seed) % 100_000_000).toString().padStart(8, '0');

  return `(21) 0${digits.slice(0, 4)}-${digits.slice(4)}`;
}

/** O Instagram não aceita hífen em nome de usuário, então este perfil não existe. */
export function inventedHandle(businessName: string): string {
  return businessName
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-');
}
