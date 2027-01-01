// 実際には送信しない。演習ではイベント ID はタスク内で一意とする。
export function createNotifier(deliver) {
  const delivered = new Map();
  return ({ task, event, assignee, dueChanged, approved }) => {
    if (!approved || !dueChanged || !assignee || !task || !event) return;
    const seen = delivered.get(task) ?? new Set();
    if (seen.has(event)) return;
    deliver(assignee);
    seen.add(event);
    delivered.set(task, seen);
  };
}
