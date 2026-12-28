"use client";

import styles from "@/app/admin/admin.module.css";
import { useRouter } from "next/navigation";

export function AdminLogoutButton() {
  const router = useRouter();

  async function logout() {
    await fetch("/api/studio/auth/logout", { method: "POST" });
    router.push("/");
  }

  return (
    <button
      type="button"
      onClick={() => void logout()}
      className={styles.signOut}
    >
      Sign out
    </button>
  );
}
