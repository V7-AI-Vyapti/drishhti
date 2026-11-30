import type { ReactNode } from "react";
import { WorkerShell } from "@/components/WorkerShell";

export default function WorkLayout({ children }: { children: ReactNode }) {
  return <WorkerShell>{children}</WorkerShell>;
}
