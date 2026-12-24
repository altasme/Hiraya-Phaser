/** A Beast whose HP is above its maximum cannot exist in normal play (the server clamps it): only a hand-edited test database has one. Screens label it loudly so a fixture is never mistaken for real progress. */
export const isTestData = (b: { hp: number; maxHp: number }): boolean => b.hp > b.maxHp;
