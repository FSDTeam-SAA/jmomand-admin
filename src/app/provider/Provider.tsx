"use client";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { SessionProvider, signOut, useSession } from "next-auth/react";
import { useEffect, useState, type ReactNode } from "react";

// Sends the admin back to sign in once the login can no longer be renewed.
function SessionGuard() {
  const { data: session } = useSession();
  const expired = session?.error === "RefreshAccessTokenError";
  useEffect(() => {
    if (expired) void signOut({ callbackUrl: "/login" });
  }, [expired]);
  return null;
}

export default function Provider({ children }: { children: ReactNode }) {
  const [queryClient] = useState(() => new QueryClient());

  return (
    <SessionProvider>
      <SessionGuard />
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    </SessionProvider>
  );
}
