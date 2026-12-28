import { AdminAccessForm } from "@/components/admin/AdminAccessForm";

export default async function AdminLoginPage({ searchParams }: { searchParams: Promise<{verify?:string}> }) {
  return (
    <section className="bp-admin-signin">
      <div className="bp-admin-form">
        <AdminAccessForm verify={(await searchParams).verify === "1"} />
      </div>
    </section>
  );
}
