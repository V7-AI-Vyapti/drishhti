import { Suspense } from "react";
import { DependentDetailPage } from "@/components/DependentDetailPage";

export default function DependentDetail() {
  return (
    <Suspense fallback={null}>
      <DependentDetailPage />
    </Suspense>
  );
}
