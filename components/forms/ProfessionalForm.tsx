import { RecordForm } from "@/components/forms/RecordForm";
import { ProfessionalFiles } from "@/components/forms/ProfessionalFiles";

export function ProfessionalForm() {
  return <div className="space-y-4">
    <RecordForm type="professional" label="Professional" />
    <ProfessionalFiles />
  </div>;
}
