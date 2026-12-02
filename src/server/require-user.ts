import { auth } from "@/auth";

export async function requireUser() {
  const session = await auth();
  if (!session?.user) {
    throw new Error("登录已过期，请重新登录");
  }
  return session.user;
}
