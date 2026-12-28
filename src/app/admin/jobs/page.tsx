import { AdminPageHead } from "@/components/admin/AdminPageHead";
import { JobComposer } from "@/components/admin/JobComposer";
import { JobStatusPicker } from "@/components/admin/JobStatusPicker";
import { displayDate, plural } from "@/lib/admin/format";
import { listJobsWithCandidatesData } from "@/lib/careers/repo";

import styles from "../admin.module.css";

export const dynamic = "force-dynamic";

export default async function AdminJobs() {
  const jobs = await listJobsWithCandidatesData();
  const applicants = jobs.reduce((total, job) => total + job.candidates.length, 0);

  return (
    <>
      <AdminPageHead
        eyebrow="Operations"
        title="Jobs"
        lede="Open roles and the applicants under each one. Publishing a role and reading an application are both done here."
        actions={<span className={styles.sectionNote}>{plural(applicants, "applicant")}</span>}
      />

      <div className={styles.section} style={{ marginTop: 0 }}>
        <JobComposer />
      </div>

      <section className={styles.section} aria-labelledby="roles">
        <div className={styles.sectionHead}>
          <h2 className={styles.sectionTitle} id="roles">
            Roles
          </h2>
          <span className={styles.sectionNote}>{plural(jobs.length, "role")}</span>
        </div>
        <div className={styles.tableWrap}>
          {jobs.length === 0 ? (
            <div className={styles.empty}>
              <p className={styles.emptyTitle}>No roles published</p>
              <p className={styles.emptyBody}>Post the first role to start collecting applicants.</p>
            </div>
          ) : (
            <table className={styles.table}>
              <thead>
                <tr>
                  <th>Role</th>
                  <th>Status</th>
                  <th>Applicants</th>
                  <th>Location</th>
                  <th>Band</th>
                  <th aria-label="Action" />
                </tr>
              </thead>
              <tbody>
                {jobs.map((job) => (
                  <tr key={job.id}>
                    <td data-field="Role">
                      <span className={styles.cellStrong}>{job.title}</span>
                      <div className={styles.cellMute}>{job.summary}</div>
                    </td>
                    <td data-field="Status" className={styles.cellMono}>{job.status}</td>
                    <td data-field="Applicants" className={styles.cellMono}>{job.candidates.length}</td>
                    <td data-field="Location">{job.location}</td>
                    <td data-field="Band">{job.band}</td>
                    <td data-field="Action" className={styles.cellActions}>
                      <JobStatusPicker
                        id={job.id}
                        title={job.title}
                        pod={job.pod}
                        status={job.status}
                        location={job.location}
                        band={job.band}
                        summary={job.summary}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </section>

      {jobs.map((job) => (
        <section key={`${job.id}-candidates`} className={styles.section} aria-labelledby={`${job.id}-applicants`}>
          <div className={styles.sectionHead}>
            <h2 className={styles.sectionTitle} id={`${job.id}-applicants`}>
              {job.title}
            </h2>
            <span className={styles.sectionNote}>{plural(job.candidates.length, "applicant")}</span>
          </div>
          {job.candidates.length === 0 ? (
            <div className={styles.empty}>
              <p className={styles.emptyTitle}>No applicants yet</p>
              <p className={styles.emptyBody}>
                Applications for this role arrive through the public careers flow.
              </p>
            </div>
          ) : (
            <div className={styles.tableWrap}>
              <table className={styles.table}>
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Email</th>
                    <th>Gate</th>
                    <th>Submitted</th>
                    <th aria-label="Status page" />
                  </tr>
                </thead>
                <tbody>
                  {job.candidates.map((candidate) => (
                    <tr key={candidate.id}>
                      <td data-field="Name" className={styles.cellStrong}>{candidate.name}</td>
                      <td data-field="Email">{candidate.email}</td>
                      <td data-field="Gate" className={styles.cellMono}>{candidate.gate}</td>
                      <td data-field="Submitted" className={styles.cellMono}>{displayDate(candidate.submittedAt)}</td>
                      <td data-field="Action" className={styles.cellActions}>
                        <a href={`/careers/status/${candidate.statusToken}`} className={styles.link}>
                          Open
                        </a>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      ))}
    </>
  );
}
