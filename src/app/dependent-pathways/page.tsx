import { Suspense } from "react";
import { DependentPathwaysPage } from "@/components/DependentPathwaysPage";

export default function DependentPathways() {
  return (
    <Suspense fallback={null}>
      <DependentPathwaysPage />
    </Suspense>
  );
}
