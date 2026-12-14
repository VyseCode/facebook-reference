import { connectDB } from "../db";
import { getFriendIds, getUsersByIds } from "./users";

/** Creative enhancement: birthday reminders panel data (friends whose MM-DD falls within the next 7 days or today). */
export async function listUpcomingBirthdays(viewerId: string) {
  await connectDB();
  const friendIds = await getFriendIds(viewerId);
  if (friendIds.length === 0) return [];
  const users = await getUsersByIds(friendIds);
  const now = new Date();
  const result: { userId: string; name: string; avatarHue: number; birthday: string; daysUntil: number; isToday: boolean }[] = [];
  for (const u of users.values()) {
    if (!u.birthday) continue;
    const [m, d] = u.birthday.split("-").map(Number);
    if (!m || !d) continue;
    const thisYear = new Date(now.getFullYear(), m - 1, d);
    let diff = Math.round((thisYear.getTime() - new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime()) / 86400000);
    if (diff < 0) diff += 365;
    if (diff <= 7) {
      result.push({ userId: u.id, name: u.name, avatarHue: u.avatarHue, birthday: u.birthday, daysUntil: diff, isToday: diff === 0 });
    }
  }
  result.sort((a, b) => a.daysUntil - b.daysUntil);
  return result;
}
