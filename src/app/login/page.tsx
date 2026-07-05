import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import AuthForm from "@/components/AuthForm";

export const metadata = { title: "Log in — SplitMate" };

export default async function LoginPage() {
  if (await getCurrentUser()) redirect("/app");
  return <AuthForm mode="login" />;
}
