import { Editable, pageMeta } from "@/features/writing/public";
export const generateMetadata = () => pageMeta("privacy");
export default function Page() {
  return <Editable id="privacy" />;
}
