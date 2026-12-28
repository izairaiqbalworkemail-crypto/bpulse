import { Logo } from "@/components/Logo";
import { AdminAccessForm } from "@/components/admin/AdminAccessForm";
import s from "./access.module.css";

export default async function AdminLoginPage({
  searchParams,
}: {
  searchParams: Promise<{ verify?: string }>;
}) {
  return (
    <section className={s.screen}>
      <div className={s.card}>
        <div className={s.cover} aria-hidden="true" />
        <div className={s.body}>
          <header>
            <strong>
              <Logo />
              bpulse
            </strong>
            <span>Staff access</span>
          </header>
          <AdminAccessForm verify={(await searchParams).verify === "1"} />
          <footer>
            Here for your project? <a href="/workspace">Client workspace →</a>
          </footer>
        </div>
      </div>
    </section>
  );
}
