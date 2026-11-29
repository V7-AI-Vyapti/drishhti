import { Suspense } from "react";
import { CounsellorDetailPage } from "@/components/CounsellorPage";

export default function CounsellorDetail() {
  return (
    <Suspense fallback={null}>
      <CounsellorDetailPage />
    </Suspense>
  );
}
