import styles from "../admin.module.css";
import { Logo } from "@/components/Logo";
import { AdminAccessForm } from "@/components/admin/AdminAccessForm";

export default async function AdminLoginPage({
  searchParams,
}: {
  searchParams: Promise<{ verify?: string }>;
}) {
  return (
    <section className={styles.auth}>
      <div>
        <strong>
          <Logo />
          bpulse
        </strong>
        <AdminAccessForm verify={(await searchParams).verify === "1"} />
      </div>
    </section>
  );
}
