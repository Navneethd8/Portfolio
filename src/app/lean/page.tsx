import type { Metadata } from "next";
import SiteLayout from "@/components/siteLayout";
import LeanResumeViewer from "@/components/LeanResumeViewer";
import { getLeanResumeData } from "@/lib/leanResume";

export const metadata: Metadata = {
  title: "Resume.lean | Navneeth Dhamotharan",
  description:
    "Navneeth Dhamotharan's resume formalized in Lean 4 with machine-checked invariants and an interactive InfoView.",
};

export default function LeanResumePage() {
  const data = getLeanResumeData();

  return (
    <SiteLayout>
      <LeanResumeViewer data={data} />
    </SiteLayout>
  );
}
