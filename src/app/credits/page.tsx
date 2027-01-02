import { Editable, pageMeta } from "@/features/writing/public";
export const generateMetadata = () => pageMeta("credits");
export default function Page() {
  return <Editable id="credits" />;
}
