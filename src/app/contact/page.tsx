import { Editable, pageMeta } from "@/features/writing/public";
export const generateMetadata = () => pageMeta("contact");
export default function Page() {
  return <Editable id="contact" />;
}
