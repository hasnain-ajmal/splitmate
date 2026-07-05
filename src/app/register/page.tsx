import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import AuthForm from "@/components/AuthForm";

export const metadata = { title: "Sign up — SplitMate" };

export default async function RegisterPage() {
  if (await getCurrentUser()) redirect("/app");
  return <AuthForm mode="register" />;
}
