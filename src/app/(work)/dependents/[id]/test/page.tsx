import { Suspense } from "react";
import { DependentTestPage } from "@/components/DependentTestPage";

export default function DependentTest() {
  return (
    <Suspense fallback={null}>
      <DependentTestPage />
    </Suspense>
  );
}
