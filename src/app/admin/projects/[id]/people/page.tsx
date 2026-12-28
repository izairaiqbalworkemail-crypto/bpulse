import { ProjectEngineers } from "@/components/admin/ProjectEngineers";
import { specialists } from "@/content/specialists";
import { notFound } from "next/navigation";

import { ActionButton, ActionForm } from "@/components/admin/ActionForm";
import { displayDate } from "@/lib/admin/format";
import { getProjectAdmin } from "@/lib/platform/admin-queries";
import { addParticipant, removeParticipant, setEngineers } from "@/lib/platform/admin-actions";

import styles from "../../../admin.module.css";

export const dynamic = "force-dynamic";

export default async function ProjectPeople({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const project = await getProjectAdmin(id);
  if (!project) notFound();

  async function invite(formData: FormData) {
    "use server";
    return addParticipant({
      engagementId: id,
      email: String(formData.get("email") ?? ""),
      role: String(formData.get("role") ?? "member"),
    });
  }

  async function remove(clientId: string) {
    "use server";
    return removeParticipant({ engagementId: id, clientId });
  }

  async function saveEngineers(formData: FormData) {
    "use server";
    return setEngineers({
      engagementId: id,
      names: formData.getAll("engineer").map(String),
      roles: formData.getAll("role").map(String),
      duties: formData.getAll("responsibility").map(String),
    });
  }

  return (
    <>
      <section className={styles.section}>
        <div className={styles.sectionHead}>
          <h2 className={styles.sectionTitle}>Invite a stakeholder</h2>
          <p className={styles.sectionNote}>
            Access is explicit. An email domain never grants access, and removing someone here ends their
            access to this project immediately.
          </p>
        </div>
        <ActionForm action={invite} submitLabel="Invite">
          <div className={styles.field}>
            <label className={styles.fieldLabel} htmlFor="p-email">
              Email
            </label>
            <input
              id="p-email"
              name="email"
              type="email"
              className={styles.input}
              required
              maxLength={254}
            />
          </div>
          <div className={styles.field}>
            <label className={styles.fieldLabel} htmlFor="p-role">
              Role
            </label>
            <select id="p-role" name="role" className={styles.input} defaultValue="member">
              <option value="member">Member</option>
              <option value="owner">Owner</option>
              <option value="observer">Observer</option>
            </select>
          </div>
        </ActionForm>
      </section>

      <section className={styles.section}>
        <div className={styles.sectionHead}>
          <h2 className={styles.sectionTitle}>People with access</h2>
          <p className={styles.sectionNote}>{project.people.length} people</p>
        </div>
        {project.people.length ? (
          <div className={styles.tableWrap}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th scope="col">Name</th>
                  <th scope="col">Email</th>
                  <th scope="col">Role</th>
                  <th scope="col">Verified</th>
                  <th scope="col" />
                </tr>
              </thead>
              <tbody>
                {project.people.map((person) => (
                  <tr key={person.clientId}>
                    <td data-field="Name" className={styles.cellStrong}>{person.displayName ?? "—"}</td>
                    <td data-field="Email" className={styles.cellMono}>{person.email}</td>
                    <td data-field="Role">{person.role}</td>
                    <td data-field="Verified">
                      {person.verifiedAt ? (
                        displayDate(person.verifiedAt)
                      ) : (
                        <span className={styles.cellMute}>Not verified</span>
                      )}
                    </td>
                    <td data-field="Action" className={styles.cellActions}>
                      <ActionButton
                        action={remove.bind(null, person.clientId)}
                        label="Remove"
                        tone="danger"
                        confirm={`Remove ${person.email} from this project?`}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className={styles.sectionNote}>No one has access yet.</p>
        )}
      </section>

      <section className={styles.section}>
        <div className={styles.sectionHead}>
          <h2 className={styles.sectionTitle}>Engineers</h2>
          <p className={styles.sectionNote}>The people the client sees on this project.</p>
        </div>
        <ActionForm action={saveEngineers} submitLabel="Save engineers" resetOnSuccess={false}>
          <ProjectEngineers
            roster={specialists.map((person) => person.name)}
            selected={project.engineers.map(({ name, role, responsibility }) => ({
              name,
              role,
              responsibility,
            }))}
          />
        </ActionForm>
      </section>
    </>
  );
}
