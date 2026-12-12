// 'base44:runtime' karşılığı — gizli değerler Supabase'de `supabase secrets set AD=değer` ile tanımlanır
export const secrets = {
  get: (ad: string): string | undefined => Deno.env.get(ad),
};
