import type { ReactNode } from "react";
import { AppProvider } from "@/lib/app-context";

export default function AppLayout({ children }: { children: ReactNode }) {
  return <AppProvider>{children}</AppProvider>;
}
