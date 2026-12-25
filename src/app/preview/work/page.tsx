import { redirect } from "next/navigation";

/** The preview became the live page. */
export default function WorkPreview() {
  redirect("/work");
}
