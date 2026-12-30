import { redirect } from "next/navigation";
// Old bearer URLs have been retired. A verified address recovers the same record.
export default function Recovery() {
  redirect("/careers/application");
}
