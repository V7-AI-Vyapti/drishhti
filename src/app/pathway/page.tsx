import { Suspense } from "react";
import { PathwayPage } from "@/components/PathwayPage";

export default function Pathway() {
  return (
    <Suspense fallback={null}>
      <PathwayPage />
    </Suspense>
  );
}
