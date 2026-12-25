import { redirect } from "next/navigation";

/** The preview became the live page. */
export default function Preview() {
  redirect("/services");
}
