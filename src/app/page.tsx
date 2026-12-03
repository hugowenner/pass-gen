import PasswordGenerator from "@/components/PasswordGenerator";
import RamoShell from "@/components/RamoShell";

export default function Home() {
  return (
    <RamoShell showUtilityLinks>
      <PasswordGenerator />
    </RamoShell>
  );
}
