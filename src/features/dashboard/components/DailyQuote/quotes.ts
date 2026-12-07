/** Câu động lực tiếng Anh cho dải ở "Việc của tôi": mỗi ngày một câu, bấm nút để đổi câu khác. */
export const QUOTES: readonly string[] = [
  'Small steps every day add up to big journeys.',
  'Do the work today that your future self will thank you for.',
  'Progress, not perfection.',
  'Great service is built one detail at a time.',
  'Focus on what you can move forward today.',
  'The best view comes after the hardest climb.',
  'Clear numbers make confident decisions.',
  'Every finished task is a door opened for the team.',
];

/** Chỉ số câu của ngày `iso` (YYYY-MM-DD): cố định trong ngày, sang câu kế tiếp vào ngày sau. */
export function quoteIndexFor(iso: string): number {
  const [y, m, d] = iso.split('-').map(Number);
  const day = Math.floor((Date.UTC(y, m - 1, d) - Date.UTC(y, 0, 0)) / 86_400_000);
  return day % QUOTES.length;
}
