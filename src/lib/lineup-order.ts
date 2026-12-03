export function groupVests<T extends { name: string }>(items: T[]): T[] {
  const vests = items.filter((item) => /\bvest\b/i.test(item.name));
  if (vests.length < 2) return items;
  const firstVest = items.findIndex((item) => /\bvest\b/i.test(item.name));
  return [
    ...items.slice(0, firstVest),
    ...vests,
    ...items.slice(firstVest).filter((item) => !/\bvest\b/i.test(item.name)),
  ];
}

export function orderLineup<T extends { name: string }>(items: T[]): T[] {
  const grouped = groupVests(items);
  const hoodie = grouped.find((item) => item.name.trim().toLowerCase() === "district dna hoodie");
  if (!hoodie) return grouped;
  const rest = grouped.filter((item) => item !== hoodie);
  const vestIndex = rest.findIndex((item) => item.name.trim().toLowerCase() === "burgundy capital puffer vest");
  if (vestIndex < 0) return grouped;
  return [...rest.slice(0, vestIndex + 1), hoodie, ...rest.slice(vestIndex + 1)];
}