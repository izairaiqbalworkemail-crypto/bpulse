import "@/app/pulse-studio.css";
import { Lost } from "@/components/pulse/studio/Lost";

export default function NotFound() {
  return (
    <Lost
      label="404"
      title="This page is not here."
      dek="The address does not match anything we publish. Start from home, or from one of these."
    />
  );
}
