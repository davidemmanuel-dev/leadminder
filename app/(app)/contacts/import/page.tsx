import type { Metadata } from "next";
import { ImportWizard } from "@/components/contacts/import-wizard";

export const metadata: Metadata = { title: "Import clients" };

export default function ImportPage() {
  return <ImportWizard />;
}
