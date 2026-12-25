import { redirect } from "next/navigation";

/** The preview became the homepage. */
export default function PreviewHome() {
  redirect("/");
}
