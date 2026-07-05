import { getCurrentUser } from "@/lib/auth";
import Landing from "@/components/Landing";

export default async function Home() {
  const user = await getCurrentUser();
  return <Landing loggedIn={!!user} />;
}
