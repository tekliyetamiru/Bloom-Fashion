import bcrypt from "bcryptjs";

const ROUNDS = 12;
export const hashPassword = (pw: string) => bcrypt.hash(pw, ROUNDS);
export const verifyPassword = (pw: string, hash: string) => bcrypt.compare(pw, hash);

let dummy: string | null = null;
/** Compare against a fake hash when the user doesn't exist, to keep timing uniform. */
export async function burnPasswordCheck(pw: string) {
  dummy ??= await bcrypt.hash("not-a-real-password", ROUNDS);
  await bcrypt.compare(pw, dummy);
}
