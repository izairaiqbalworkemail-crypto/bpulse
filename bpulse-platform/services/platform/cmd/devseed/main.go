// Command devseed creates a realistic synthetic dataset for local development
// and browser evidence.
//
// It requires a marked, disposable loopback database. Nothing here resembles a real
// customer: the names, companies and projects are invented.
package main

import (
	"context"
	"crypto/hmac"
	"crypto/sha256"
	"encoding/base64"
	"encoding/json"
	"flag"
	"fmt"
	"net/url"
	"os"
	"regexp"
	"strings"
	"time"

	"github.com/google/uuid"
	"github.com/jackc/pgx/v5"
)

type output struct {
	ClientToken    string `json:"token"`
	SecondToken    string `json:"second_token"`
	StaffToken     string `json:"staff_token"`
	OrganizationID string `json:"organization_id"`
	ConversationID string `json:"conversation_id"`
	UserID         string `json:"user_id"`
	StaffUserID    string `json:"staff_user_id"`
}

func main() {
	url := flag.String("url", os.Getenv("ADMIN_DATABASE_URL"), "administrative database url")
	secret := flag.String("secret", os.Getenv("SESSION_SECRET"), "session secret")
	confirm := flag.Bool("confirm-truncate", false, "required: this command truncates the named local database")
	flag.Parse()
	if !*confirm {
		fmt.Fprintln(os.Stderr, "devseed: refusing to truncate without -confirm-truncate")
		os.Exit(1)
	}

	if *url == "" || *secret == "" {
		fmt.Fprintln(os.Stderr, "devseed: -url and -secret are required")
		os.Exit(1)
	}
	if err := refuseUnsafeSeed(*url); err != nil {
		fmt.Fprintln(os.Stderr, "devseed:", err)
		os.Exit(1)
	}

	ctx := context.Background()
	conn, err := pgx.Connect(ctx, *url)
	if err != nil {
		fail(err)
	}
	defer conn.Close(ctx)

	out, err := seed(ctx, conn, *secret)
	if err != nil {
		fail(err)
	}

	encoded, err := json.MarshalIndent(out, "", "  ")
	if err != nil {
		fail(err)
	}
	fmt.Println(string(encoded))
}

func refuseUnsafeSeed(raw string) error {
	target, err := url.Parse(raw)
	if err != nil || (target.Scheme != "postgres" && target.Scheme != "postgresql") ||
		(target.Hostname() != "127.0.0.1" && target.Hostname() != "localhost" && target.Hostname() != "::1") ||
		(target.RawQuery != "" && target.RawQuery != "sslmode=disable") || target.Fragment != "" || target.RawPath != "" {
		return fmt.Errorf("use an explicit loopback PostgreSQL URL without connection overrides")
	}
	dbName := strings.TrimPrefix(target.Path, "/")
	if os.Getenv("DEVSEED_TRUNCATE") != "1" || os.Getenv("DEVSEED_DATABASE") != dbName ||
		!regexp.MustCompile(`^bpulse_[a-z0-9_]+_disposable$`).MatchString(dbName) {
		return fmt.Errorf("require DEVSEED_TRUNCATE=1 and DEVSEED_DATABASE matching bpulse_<name>_disposable")
	}
	return nil
}

func fail(err error) {
	fmt.Fprintln(os.Stderr, "devseed:", err)
	os.Exit(1)
}

type person struct {
	ID    uuid.UUID
	Name  string
	Email string
}

func seed(ctx context.Context, conn *pgx.Conn, secret string) (output, error) {
	var out output

	suffix := strings.ReplaceAll(uuid.NewString()[:8], "-", "")
	now := time.Now()

	tx, err := conn.Begin(ctx)
	if err != nil {
		return out, err
	}
	defer func() { _ = tx.Rollback(ctx) }()

	var disposable bool
	if err := tx.QueryRow(ctx, `SELECT current_database()=$1
        AND inet_server_addr() IN ('127.0.0.1'::inet,'::1'::inet)
        AND coalesce(shobj_description(oid,'pg_database'),'')='bpulse:disposable'
        FROM pg_database WHERE datname=current_database()`, os.Getenv("DEVSEED_DATABASE")).Scan(&disposable); err != nil || !disposable {
		return out, fmt.Errorf("database identity or bpulse:disposable marker missing")
	}

	// A seeder that cannot be run twice is a seeder nobody uses. This is a
	// local development database, the command refuses anything else, and the
	// dataset is rebuilt from scratch every time.
	if _, err := tx.Exec(ctx, `
		TRUNCATE TABLE
		  organizations, users, identities, credentials, sessions,
		  enquiries, invitations, pending_registrations, consent_records,
		  legal_documents, client_contacts, email_deliveries, outbox_events,
		  platform_jobs, notifications, audit_events, inbound_events,
		  integration_bindings, knowledge_categories, knowledge_articles
		RESTART IDENTITY CASCADE`); err != nil {
		return out, err
	}

	// ── Organizations ────────────────────────────────────────────────
	orgID, err := insertOrg(ctx, tx, "Northwind Systems", "northwind-"+suffix)
	if err != nil {
		return out, err
	}
	meridianID, err := insertOrg(ctx, tx, "Meridian Health", "meridian-"+suffix)
	if err != nil {
		return out, err
	}
	studioID, err := insertOrg(ctx, tx, "Breakthrough Pulse", "studio-"+suffix)
	if err != nil {
		return out, err
	}

	// ── People ───────────────────────────────────────────────────────
	elena, err := insertPerson(ctx, tx, "Elena Marsh", "elena@northwind.example", "active")
	if err != nil {
		return out, err
	}
	marcus, err := insertPerson(ctx, tx, "Marcus Chen", "marcus@northwind.example", "active")
	if err != nil {
		return out, err
	}
	sofia, err := insertPerson(ctx, tx, "Sofia Alvarez", "sofia@meridian.example", "active")
	if err != nil {
		return out, err
	}
	aneeb, err := insertPerson(ctx, tx, "Aneeb Rahman", "aneeb@bpulse.example", "active")
	if err != nil {
		return out, err
	}
	priya, err := insertPerson(ctx, tx, "Priya Nair", "priya@bpulse.example", "active")
	if err != nil {
		return out, err
	}
	tomas, err := insertPerson(ctx, tx, "Tomás Ferreira", "tomas@bpulse.example", "active")
	if err != nil {
		return out, err
	}

	for _, m := range []struct {
		org  uuid.UUID
		user person
		role string
	}{
		{orgID, elena, "owner"},
		{orgID, marcus, "client"},
		{meridianID, sofia, "owner"},
		{studioID, aneeb, "project_lead"},
		{studioID, priya, "engineer"},
		{studioID, tomas, "support"},
	} {
		if err := insertMembership(ctx, tx, m.org, m.user.ID, m.role); err != nil {
			return out, err
		}
	}

	for _, org := range []uuid.UUID{orgID, meridianID, studioID} {
		if _, err := tx.Exec(ctx, `INSERT INTO studio_grants (organization_id,user_id,role) VALUES ($1,$2,'founder')`, org, aneeb.ID); err != nil {
			return out, err
		}
	}
	if _, err := tx.Exec(ctx, `INSERT INTO studio_grants (organization_id,user_id,role) VALUES ($1,$2,'staff'),($1,$3,'staff')`, orgID, priya.ID, tomas.ID); err != nil {
		return out, err
	}

	// ── Projects ─────────────────────────────────────────────────────
	type projectSpec struct {
		Org     uuid.UUID
		Ref     string
		Name    string
		Summary string
		Stage   string
		Health  string
	}
	specs := []projectSpec{
		{orgID, "ATL-1", "Atlas Design System", "A shared component and token library for every Northwind product surface.", "active", "on_track"},
		{orgID, "CHK-2", "Checkout Migration", "Move checkout to the new payment stack without losing a single in-flight order.", "active", "at_risk"},
		{orgID, "BIL-3", "Billing Portal v2", "Self-serve invoices, plan changes and usage visibility for finance teams.", "scoping", "unknown"},
		{orgID, "MOB-4", "Mobile App Shell", "The navigation and session shell every mobile feature ships inside.", "launched", "on_track"},
		{meridianID, "PAT-5", "Patient Portal Refresh", "Rebuild the patient portal around appointment, records and messaging.", "active", "blocked"},
	}

	projectIDs := make([]uuid.UUID, 0, len(specs))
	for index, spec := range specs {
		id, err := insertProject(ctx, tx, spec.Org, spec.Ref, spec.Name, spec.Summary, spec.Stage, spec.Health, now.AddDate(0, -4+index, 0))
		if err != nil {
			return out, err
		}
		projectIDs = append(projectIDs, id)
	}

	// Participants: Northwind sees the first four, Meridian the last.
	for _, id := range projectIDs[:4] {
		for _, p := range []struct {
			user person
			role string
		}{{elena, "stakeholder"}, {marcus, "stakeholder"}} {
			if err := insertParticipant(ctx, tx, id, orgID, p.user.ID, p.role); err != nil {
				return out, err
			}
		}
		for _, p := range []struct {
			user person
			role string
		}{{aneeb, "lead"}, {priya, "engineer"}, {tomas, "engineer"}} {
			if err := insertParticipant(ctx, tx, id, orgID, p.user.ID, p.role); err != nil {
				return out, err
			}
		}
	}
	if err := insertParticipant(ctx, tx, projectIDs[4], meridianID, sofia.ID, "stakeholder"); err != nil {
		return out, err
	}
	if err := insertParticipant(ctx, tx, projectIDs[4], meridianID, aneeb.ID, "lead"); err != nil {
		return out, err
	}

	// ── Milestones ───────────────────────────────────────────────────
	type milestoneSpec struct {
		Title  string
		Status string
		Offset int
	}
	plan := map[int][]milestoneSpec{
		0: {
			{"Token architecture agreed", "completed", -84},
			{"Colour and type scale", "completed", -66},
			{"Component inventory", "completed", -52},
			{"Accessibility baseline", "completed", -34},
			{"Documentation site", "completed", -18},
			{"Migration of product surfaces", "in_progress", 9},
			{"Deprecate the legacy kit", "planned", 34},
			{"Handover workshop", "planned", 48},
		},
		1: {
			{"Payment provider selected", "completed", -60},
			{"Sandbox parity", "completed", -40},
			{"Order state reconciliation", "in_progress", -3},
			{"Dual-run in production", "planned", 16},
			{"Legacy checkout retired", "planned", 30},
		},
		2: {
			{"Finance workflow interviews", "in_progress", 12},
			{"Invoice data model", "planned", 26},
			{"Usage metering contract", "planned", 40},
		},
		3: {
			{"Navigation model", "completed", -96},
			{"Session and re-auth", "completed", -88},
			{"Offline shell", "completed", -74},
			{"Release to production", "completed", -61},
		},
		4: {
			{"Records API contract", "completed", -45},
			{"Appointment scheduling", "in_progress", -12},
			{"Messaging between patient and clinic", "planned", 21},
			{"Clinical sign-off", "planned", 38},
		},
	}

	for index, milestones := range plan {
		org := orgID
		if index == 4 {
			org = meridianID
		}
		for _, m := range milestones {
			if err := insertMilestone(ctx, tx, projectIDs[index], org, m.Title, m.Status,
				now.AddDate(0, 0, m.Offset)); err != nil {
				return out, err
			}
		}
	}

	// A published delay must explain itself, so the at-risk project carries one.
	if err := insertMilestoneDelay(ctx, tx, projectIDs[1], orgID,
		now.AddDate(0, 0, -3), now.AddDate(0, 0, 6),
		"Provider sandbox did not reproduce the production currency rounding.",
		"Reconciliation moved into the dual-run window; two engineers assigned."); err != nil {
		return out, err
	}

	// ── Updates ──────────────────────────────────────────────────────
	updates := []struct {
		Project int
		Title   string
		Body    string
		Author  string
		Days    int
		Visible bool
	}{
		{0, "Component inventory is complete",
			"We catalogued 148 components across the four product surfaces. Sixty-one of them are duplicated at least once, which is the real reason the migration will take longer than a token swap. The inventory is now the source of truth for the migration order.",
			"Aneeb Rahman", 1, true},
		{1, "Reconciliation moved into the dual-run window",
			"The sandbox did not reproduce the production rounding behaviour, so we are not going to pretend the difference is cosmetic. Order state reconciliation now runs alongside the legacy checkout for two weeks before we switch traffic. The milestone date moved by nine days and the reason is recorded against it.",
			"Priya Nair", 2, true},
		{0, "Accessibility baseline signed off",
			"Every component in the first release meets AA at 200% zoom and works with a keyboard only. Two components, the date range picker and the tree select, are documented as exceptions with a fix scheduled.",
			"Priya Nair", 5, true},
		{3, "Mobile app shell is live",
			"The shell shipped to production on Tuesday. Crash-free sessions are at 99.7% across the first 40,000 launches. The remaining work is feature work, not shell work.",
			"Aneeb Rahman", 9, true},
		{1, "Dual-run traffic split at five percent",
			"Five percent of checkout traffic now runs through the new stack. No discrepancies in the first 1,200 orders. We hold at five percent until the reconciliation job has run clean twice.",
			"Priya Nair", 1, false},
		{4, "Clinical sign-off is the blocker",
			"The scheduling work is complete but cannot ship without clinical sign-off, which the trust has not given. We are not estimating a date because we do not control it.",
			"Aneeb Rahman", 3, true},
	}

	for _, u := range updates {
		if err := insertUpdate(ctx, tx, projectIDs[u.Project], orgID, u.Title, u.Body, u.Author,
			now.AddDate(0, 0, -u.Days), u.Visible); err != nil {
			return out, err
		}
	}

	// ── Conversations ────────────────────────────────────────────────
	type thread struct {
		Org      uuid.UUID
		Project  *uuid.UUID
		Topic    string
		People   []person
		Messages []struct {
			Author person
			Kind   string
			Body   string
			Offset time.Duration
		}
	}

	atlas := projectIDs[0]
	checkout := projectIDs[1]
	patient := projectIDs[4]

	threads := []thread{
		{
			Org: orgID, Project: &atlas, Topic: "Atlas design tokens",
			People: []person{elena, aneeb, priya},
			Messages: []struct {
				Author person
				Kind   string
				Body   string
				Offset time.Duration
			}{
				{aneeb, "staff", "Elena — the token architecture is agreed. I have written it up here so there is a single place to argue with.", 52 * time.Hour},
				{elena, "client", "Read it. The one thing I want to be explicit about is that product teams should not be able to add a colour that is not in the scale.", 50 * time.Hour},
				{aneeb, "staff", "Agreed. The build fails if a value is not in the scale, so it is enforced rather than requested.", 49 * time.Hour},
				{priya, "staff", "The type scale landed this morning. Four sizes for interface text, three for headings, and a mono for anything technical.", 20 * time.Hour},
				{elena, "client", "Good. Can we see it against the existing checkout screens before the inventory migration starts?", 6 * time.Hour},
				{priya, "staff", "Yes — I will put two screens side by side and bring them to Thursday's review.", 2 * time.Hour},
			},
		},
		{
			Org: orgID, Project: &checkout, Topic: "Checkout migration — weekly",
			People: []person{elena, marcus, aneeb, priya},
			Messages: []struct {
				Author person
				Kind   string
				Body   string
				Offset time.Duration
			}{
				{priya, "staff", "The sandbox does not reproduce the production rounding. We are treating it as a real defect, not a sandbox quirk.", 30 * time.Hour},
				{marcus, "client", "That is the right call. What does it cost us in time?", 29 * time.Hour},
				{priya, "staff", "Nine days, and it is recorded against the milestone with the reason. Reconciliation now runs in the dual-run window instead of after it.", 28 * time.Hour},
				{elena, "client", "I would rather have the nine days than a rounding bug in production. Keep the dual-run at five percent until it is clean twice.", 27 * time.Hour},
				{aneeb, "staff", "Five percent it is. I will not move the split until the job has run clean twice, whatever the calendar says.", 3 * time.Hour},
			},
		},
		{
			Org: orgID, Project: nil, Topic: "Accounts and access",
			People: []person{elena, tomas},
			Messages: []struct {
				Author person
				Kind   string
				Body   string
				Offset time.Duration
			}{
				{elena, "client", "Marcus needs access to the billing portal once it is in scoping. Can you add him?", 76 * time.Hour},
				{tomas, "staff", "He is already a participant on the project. He will see it the moment the first milestone publishes.", 74 * time.Hour},
				{elena, "client", "Perfect, thank you.", 73 * time.Hour},
			},
		},
		{
			Org: meridianID, Project: &patient, Topic: "Patient portal — clinical sign-off",
			People: []person{sofia, aneeb},
			Messages: []struct {
				Author person
				Kind   string
				Body   string
				Offset time.Duration
			}{
				{sofia, "client", "The trust has still not given clinical sign-off. I do not want a date I cannot hold.", 40 * time.Hour},
				{aneeb, "staff", "Understood. The milestone stays at planned with no estimate until sign-off exists.", 39 * time.Hour},
			},
		},
	}

	firstConversation := uuid.Nil
	for _, t := range threads {
		id, err := insertConversation(ctx, tx, t.Org, t.Project, t.Topic, t.Messages[0].Author.ID, now.Add(-t.Messages[0].Offset))
		if err != nil {
			return out, err
		}
		if firstConversation == uuid.Nil {
			firstConversation = id
		}

		for _, p := range t.People {
			if err := insertConversationParticipant(ctx, tx, id, p.ID); err != nil {
				return out, err
			}
		}

		last := now
		for _, m := range t.Messages {
			if err := insertMessage(ctx, tx, id, t.Org, m.Author, m.Kind, m.Body, now.Add(-m.Offset)); err != nil {
				return out, err
			}
			if now.Add(-m.Offset).After(last) {
				last = now.Add(-m.Offset)
			}
		}

		// Elena has read the Atlas thread up to the last staff message but not
		// the checkout thread, which is what makes the unread state real.
		if t.Topic == "Atlas design tokens" {
			if err := insertReadCursor(ctx, tx, id, elena.ID, now.Add(-2*time.Hour)); err != nil {
				return out, err
			}
		}
		if t.Topic == "Checkout migration — weekly" {
			if err := insertReadCursor(ctx, tx, id, elena.ID, now.Add(-28*time.Hour)); err != nil {
				return out, err
			}
		}
	}

	// ── Notifications ────────────────────────────────────────────────
	notes := []struct {
		User   person
		Org    uuid.UUID
		Kind   string
		Title  string
		Body   string
		Href   string
		Read   bool
		Offset time.Duration
	}{
		{elena, orgID, "message", "Priya Nair replied in Atlas design tokens", "Yes — I will put two screens side by side and bring them to Thursday's review.", "/inbox", false, 2 * time.Hour},
		{elena, orgID, "milestone", "Milestone moved: Order state reconciliation", "Revised by nine days. The reason is recorded against the milestone.", "/projects", false, 28 * time.Hour},
		{elena, orgID, "update", "Checkout Migration published an update", "Reconciliation moved into the dual-run window.", "/projects", false, 2 * 24 * time.Hour},
		{elena, orgID, "update", "Atlas Design System published an update", "Component inventory is complete.", "/projects", true, 3 * 24 * time.Hour},
		{elena, orgID, "invitation", "Marcus Chen accepted the workspace invitation", "He can now see the projects he is a participant on.", "/account", true, 6 * 24 * time.Hour},
		{aneeb, studioID, "system", "A new enquiry arrived", "Halcyon Robotics — warehouse telemetry dashboard.", "/operations", false, 5 * time.Hour},
		{aneeb, studioID, "system", "Two invitations are still pending", "They expire in five days.", "/clients", false, 22 * time.Hour},
	}

	for _, n := range notes {
		if err := insertNotification(ctx, tx, n.Org, n.User.ID, n.Kind, n.Title, n.Body, n.Href, n.Read, now.Add(-n.Offset)); err != nil {
			return out, err
		}
	}

	// ── Enquiries ────────────────────────────────────────────────────
	enquiries := []struct {
		Name    string
		Email   string
		Company string
		Status  string
		Message string
		Days    int
	}{
		{"Rowan Picton", "rowan@halcyon.example", "Halcyon Robotics", "received", "We run telemetry across 400 warehouses and the dashboards are held together with spreadsheets. We need someone to design and build the real thing.", 1},
		{"Ingrid Salvesen", "ingrid@nordhavn.example", "Nordhavn Logistics", "triaged", "Our customer-facing tracking page is the most complained-about surface we own. We would like a proposal for a rebuild.", 3},
		{"Dev Patel", "dev@fernhill.example", "Fernhill Energy", "assessing", "We are consolidating three internal tools into one operations console. Compliance review is part of the scope.", 6},
		{"Amara Osei", "amara@lumenfield.example", "Lumenfield Studios", "proposal", "A booking and billing platform for a chain of rehearsal spaces. Twelve locations, one system.", 11},
		{"Lars Bergstrom", "lars@skagerak.example", "Skagerak Marine", "won", "Fleet maintenance scheduling with a regulator audit trail. Contract signed for January.", 24},
	}

	for index, e := range enquiries {
		reference := fmt.Sprintf("BP-%s-%03d", strings.ToUpper(suffix[:3]), 1041+index)
		if err := insertEnquiry(ctx, tx, reference, e.Name, e.Email, e.Company, e.Status, e.Message,
			now.AddDate(0, 0, -e.Days)); err != nil {
			return out, err
		}
	}

	// ── Invitations ──────────────────────────────────────────────────
	for _, invite := range []struct {
		Org  uuid.UUID
		Name string
		Mail string
		Role string
	}{
		{orgID, "Priya Nair", "priya@northwind.example", "client"},
		{meridianID, "Callum Reid", "callum@meridian.example", "client"},
	} {
		if err := insertInvitation(ctx, tx, invite.Org, invite.Mail, invite.Role, aneeb.ID, now.AddDate(0, 0, -1)); err != nil {
			return out, err
		}
	}

	// ── Knowledge ────────────────────────────────────────────────────
	if err := insertKnowledge(ctx, tx, orgID, now); err != nil {
		return out, err
	}
	if err := insertKnowledge(ctx, tx, meridianID, now); err != nil {
		return out, err
	}

	// ── Client contacts ──────────────────────────────────────────────
	for index, contact := range []struct {
		Org   uuid.UUID
		Name  string
		Email string
		Title string
	}{
		{orgID, "Elena Marsh", "elena@northwind.example", "VP Product"},
		{orgID, "Marcus Chen", "marcus@northwind.example", "Head of Payments"},
		{orgID, "Dana Whitfield", "dana@northwind.example", "Design Director"},
		{meridianID, "Sofia Alvarez", "sofia@meridian.example", "Digital Lead"},
		{meridianID, "Callum Reid", "callum@meridian.example", "Clinical Systems"},
	} {
		at := now.AddDate(0, 0, -(index*11 + 3))
		if err := insertContact(ctx, tx, contact.Org, contact.Name, contact.Email, contact.Title, at); err != nil {
			return out, err
		}
	}

	// ── Email ledger ─────────────────────────────────────────────────
	for _, d := range []struct {
		Template  string
		Recipient string
		Status    string
		Attempts  int
		Error     string
		Days      int
	}{
		{"message.notification", "elena@northwind.example", "delivered", 1, "", 0},
		{"message.notification", "elena@northwind.example", "accepted", 1, "", 0},
		{"project.update", "elena@northwind.example", "delivered", 1, "", 1},
		{"invitation", "callum@meridian.example", "failed", 3, "recipient address rejected", 2},
		{"message.notification", "marcus@northwind.example", "bounced", 1, "mailbox does not exist", 3},
	} {
		if err := insertDelivery(ctx, tx, orgID, d.Template, d.Recipient, d.Status, d.Attempts, d.Error, now.AddDate(0, 0, -d.Days)); err != nil {
			return out, err
		}
	}

	for _, d := range []struct {
		Org       uuid.UUID
		Template  string
		Recipient string
		Status    string
		Attempts  int
		Error     string
		Days      int
	}{
		{meridianID, "message.notification", "sofia@meridian.example", "delivered", 1, "", 0},
		{meridianID, "project.update", "sofia@meridian.example", "failed", 2, "provider timeout", 1},
	} {
		if err := insertDelivery(ctx, tx, d.Org, d.Template, d.Recipient, d.Status, d.Attempts, d.Error, now.AddDate(0, 0, -d.Days)); err != nil {
			return out, err
		}
	}

	// ── Sessions ─────────────────────────────────────────────────────
	if _, err := tx.Exec(ctx, `WITH delivery AS (
        INSERT INTO deliverables(project_id,organization_id,title,summary,created_by)
        VALUES ($1,$2,'Atlas type scale','Review the shared typography rules.',$3) RETURNING id)
        INSERT INTO deliverable_versions(deliverable_id,organization_id,number,what_changed,testing_notes,submitted_by,submitted_by_name)
        SELECT id,$2,1,'Body text uses 16px. Headings use 24px and 32px.','Check the proposed sizes against the Northwind brand guide.',$3,$4 FROM delivery`, atlas, orgID, priya.ID, priya.Name); err != nil {
		return out, err
	}

	clientToken, err := mintSession(ctx, tx, secret, elena.ID, "client")
	if err != nil {
		return out, err
	}
	secondToken, err := mintSession(ctx, tx, secret, sofia.ID, "client")
	if err != nil {
		return out, err
	}
	staffToken, err := mintSession(ctx, tx, secret, aneeb.ID, "staff")
	if err != nil {
		return out, err
	}

	if err := tx.Commit(ctx); err != nil {
		return out, err
	}

	out = output{
		ClientToken:    clientToken,
		SecondToken:    secondToken,
		StaffToken:     staffToken,
		OrganizationID: orgID.String(),
		ConversationID: firstConversation.String(),
		UserID:         elena.ID.String(),
		StaffUserID:    aneeb.ID.String(),
	}
	return out, nil
}

// ── Inserts ───────────────────────────────────────────────────────────

func insertOrg(ctx context.Context, tx pgx.Tx, name, slug string) (uuid.UUID, error) {
	var id uuid.UUID
	err := tx.QueryRow(ctx, `INSERT INTO organizations (name, slug) VALUES ($1, $2) RETURNING id`, name, slug).Scan(&id)
	return id, err
}

func insertPerson(ctx context.Context, tx pgx.Tx, name, email, status string) (person, error) {
	var p person
	p.Name, p.Email = name, email
	err := tx.QueryRow(ctx, `
		WITH u AS (
		  INSERT INTO users (display_name, status) VALUES ($1, $2) RETURNING id
		)
		INSERT INTO identities (user_id, email, email_normalized, verified_at)
		SELECT id, $3::citext, lower($3), now() FROM u
		RETURNING user_id`, name, status, email).Scan(&p.ID)
	return p, err
}

func insertMembership(ctx context.Context, tx pgx.Tx, org uuid.UUID, user uuid.UUID, role string) error {
	_, err := tx.Exec(ctx, `
		INSERT INTO organization_memberships (organization_id, user_id, role, status)
		VALUES ($1, $2, $3, 'active')`, org, user, role)
	return err
}

func insertProject(ctx context.Context, tx pgx.Tx, org uuid.UUID, reference, name, summary, stage, health string, started time.Time) (uuid.UUID, error) {
	var id uuid.UUID
	err := tx.QueryRow(ctx, `
		INSERT INTO projects (organization_id, reference, name, summary, stage, health, started_at)
		VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING id`,
		org, reference, name, summary, stage, health, started).Scan(&id)
	return id, err
}

func insertParticipant(ctx context.Context, tx pgx.Tx, project, org, user uuid.UUID, role string) error {
	_, err := tx.Exec(ctx, `
		INSERT INTO project_participants (project_id, organization_id, user_id, role, visibility)
		VALUES ($1, $2, $3, $4, 'published')`, project, org, user, role)
	return err
}

func insertMilestone(ctx context.Context, tx pgx.Tx, project, org uuid.UUID, title, status string, target time.Time) error {
	// A completed milestone was finished shortly before its target date, not
	// all at once the moment the seeder ran.
	var completed any
	if status == "completed" {
		completed = target.AddDate(0, 0, -3)
	}
	_, err := tx.Exec(ctx, `
		INSERT INTO milestones (project_id, organization_id, title, status, target_at, is_estimate, completed_at)
		VALUES ($1, $2, $3, $4, $5, false, $6)`, project, org, title, status, target, completed)
	return err
}

func insertMilestoneDelay(ctx context.Context, tx pgx.Tx, project, org uuid.UUID, previous, revised time.Time, reason, plan string) error {
	_, err := tx.Exec(ctx, `
		INSERT INTO milestone_delays (milestone_id, organization_id, previous_at, revised_at, reason, recovery_plan)
		SELECT m.id, $2, $3, $4, $5, $6
		  FROM milestones m
		 WHERE m.project_id = $1 AND m.title = 'Order state reconciliation'`,
		project, org, previous, revised, reason, plan)
	return err
}

func insertUpdate(ctx context.Context, tx pgx.Tx, project, org uuid.UUID, title, body, author string, at time.Time, visible bool) error {
	_, err := tx.Exec(ctx, `
		INSERT INTO project_updates (project_id, organization_id, title, body, author_name, client_visible, published_at)
		VALUES ($1, $2, $3, $4, $5, $6, $7)`,
		project, org, title, body, author, visible, at)
	return err
}

func insertConversation(ctx context.Context, tx pgx.Tx, org uuid.UUID, project *uuid.UUID, topic string, creator uuid.UUID, at time.Time) (uuid.UUID, error) {
	kind := "direct"
	if project != nil {
		kind = "project"
	}
	var id uuid.UUID
	err := tx.QueryRow(ctx, `
		INSERT INTO conversations (organization_id, project_id, kind, topic, created_by, last_message_at, created_at)
		VALUES ($1, $2, $3, $4, $5, $6, $6) RETURNING id`,
		org, project, kind, topic, creator, at).Scan(&id)
	return id, err
}

func insertConversationParticipant(ctx context.Context, tx pgx.Tx, conversation, user uuid.UUID) error {
	_, err := tx.Exec(ctx, `
		INSERT INTO conversation_participants (conversation_id, user_id) VALUES ($1, $2)`, conversation, user)
	return err
}

func insertMessage(ctx context.Context, tx pgx.Tx, conversation, org uuid.UUID, author person, kind, body string, at time.Time) error {
	_, err := tx.Exec(ctx, `
		INSERT INTO messages (conversation_id, organization_id, author_id, author_kind, author_name, body, created_at)
		VALUES ($1, $2, $3, $4, $5, $6, $7)`, conversation, org, author.ID, kind, author.Name, body, at)
	return err
}

func insertReadCursor(ctx context.Context, tx pgx.Tx, conversation, user uuid.UUID, at time.Time) error {
	_, err := tx.Exec(ctx, `
		INSERT INTO read_cursors (conversation_id, user_id, last_read_at) VALUES ($1, $2, $3)
		ON CONFLICT (conversation_id, user_id) DO UPDATE SET last_read_at = EXCLUDED.last_read_at`,
		conversation, user, at)
	return err
}

func insertNotification(ctx context.Context, tx pgx.Tx, org uuid.UUID, user uuid.UUID, kind, title, body, href string, read bool, at time.Time) error {
	var readAt any
	if read {
		readAt = at
	}
	_, err := tx.Exec(ctx, `
		INSERT INTO notifications (organization_id, user_id, kind, title, body, href, read_at, created_at)
		VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`, org, user, kind, title, body, href, readAt, at)
	return err
}

func insertEnquiry(ctx context.Context, tx pgx.Tx, reference, name, email, company, status, message string, at time.Time) error {
	_, err := tx.Exec(ctx, `
		INSERT INTO enquiries (reference, name, email, email_normalized, company, message, status, workspace_consent, workspace_consent_at, created_at, updated_at)
		VALUES ($1, $2, $3::citext, lower($3), $4, $5, $6, true, $7, $7, $7)`,
		reference, name, email, company, message, status, at)
	return err
}

func insertInvitation(ctx context.Context, tx pgx.Tx, org uuid.UUID, email, role string, invitedBy uuid.UUID, at time.Time) error {
	var identityID uuid.UUID
	err := tx.QueryRow(ctx, `
		WITH u AS (
		  INSERT INTO users (display_name, status) VALUES ('', 'pending') RETURNING id
		)
		INSERT INTO identities (user_id, email, email_normalized)
		SELECT u.id, $1::citext, lower($1) FROM u
		RETURNING id`, email).Scan(&identityID)
	if err != nil {
		return err
	}

	var credentialID uuid.UUID
	if err := tx.QueryRow(ctx, `
		INSERT INTO credentials (identity_id, purpose, token_digest, expires_at)
		VALUES ($1, 'invitation', $2, now() + interval '7 days') RETURNING id`,
		identityID, fmt.Sprintf("%x", sha256.Sum256([]byte("devseed-"+email)))).Scan(&credentialID); err != nil {
		return err
	}

	_, err = tx.Exec(ctx, `
		INSERT INTO invitations (organization_id, email_normalized, role, invited_by, credential_id, expires_at, created_at)
		VALUES ($1, lower($2), $3, $4, $5, now() + interval '7 days', $6)`,
		org, email, role, invitedBy, credentialID, at)
	return err
}

func insertDelivery(ctx context.Context, tx pgx.Tx, org uuid.UUID, template, recipient, status string, attempts int, lastError string, at time.Time) error {
	var errText any
	if lastError != "" {
		errText = lastError
	}
	_, err := tx.Exec(ctx, `
		INSERT INTO email_deliveries (organization_id, template, recipient, subject, status, attempts, last_error, sent_at, created_at, updated_at)
		VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $8, $8)`,
		org, template, recipient, "Breakthrough Pulse", status, attempts, errText, at)
	return err
}

func insertContact(ctx context.Context, tx pgx.Tx, org uuid.UUID, name, email, title string, at time.Time) error {
	_, err := tx.Exec(ctx, `
		INSERT INTO client_contacts (organization_id, name, email_normalized, title, created_at, updated_at)
		VALUES ($1, $2, lower($3), NULLIF($4, ''), $5, $5)
		ON CONFLICT (organization_id, email_normalized) DO NOTHING`, org, name, email, title, at)
	return err
}

func insertKnowledge(ctx context.Context, tx pgx.Tx, org uuid.UUID, now time.Time) error {
	categories := []struct {
		Slug        string
		Title       string
		Description string
		Position    int
		Articles    []struct {
			Slug    string
			Title   string
			Summary string
			Body    string
			Author  string
			Minutes int
			Days    int
		}
	}{
		{
			Slug:        "getting-started",
			Title:       "Getting started",
			Description: "How the workspace is organised and what happens in the first weeks.",
			Position:    1,
			Articles: []struct {
				Slug    string
				Title   string
				Summary string
				Body    string
				Author  string
				Minutes int
				Days    int
			}{
				{
					Slug:    "how-your-workspace-is-organised",
					Title:   "How your workspace is organised",
					Summary: "Projects, updates, conversations and knowledge, and what belongs where.",
					Author:  "Aneeb Rahman",
					Minutes: 4,
					Days:    6,
					Body: `Your workspace has four parts, and each one has a job.

**Projects** hold the work itself: its stage, its health, its milestones and its team. A project only appears once the studio has started it, and it never shows a milestone that has not been published.

**Updates** are the studio's written record of what changed. They are published against a project, they carry an author, and they are never edited after publication — a correction is a new update.

**Conversations** are where decisions are made. Everything that changes scope, a date or a cost should happen in a thread rather than a call, because a thread is searchable and a call is not.

**Knowledge** is this library. It explains how the platform behaves so that you do not have to ask.

Nothing in your workspace is an estimate unless it is labelled as one. Milestone dates that are still being negotiated are marked, and a date that moves keeps the reason it moved.`,
				},
				{
					Slug:    "how-access-is-granted",
					Title:   "How access is granted",
					Summary: "Membership, participation and why both are required.",
					Author:  "Tomás Ferreira",
					Minutes: 3,
					Days:    6,
					Body: `Access to a project needs three separate things.

First, you need an account, which means a verified email address.

Second, you need to be a member of the organization that owns the project.

Third, you need to be a participant on the project itself, and that participation has to be published rather than internal.

Being a member is not the same as being able to see the work. A person can belong to an organization and still have no access to a given project, which is deliberate: membership answers who you are, participation answers what you may see.

If a project you expected to see is missing, the most likely reason is that participation has not been granted or has been revoked. Ask the studio to check it.`,
				},
			},
		},
		{
			Slug:        "projects-and-delivery",
			Title:       "Projects and delivery",
			Description: "Stages, health, milestones and how delays are recorded.",
			Position:    2,
			Articles: []struct {
				Slug    string
				Title   string
				Summary string
				Body    string
				Author  string
				Minutes int
				Days    int
			}{
				{
					Slug:    "what-the-stages-mean",
					Title:   "What the project stages mean",
					Summary: "Scoping, active, paused, launched and closed.",
					Author:  "Aneeb Rahman",
					Minutes: 3,
					Days:    5,
					Body: `Every project sits in exactly one stage.

**Scoping** means the work is understood but not started. Milestones in scoping are often still estimates.

**Active** means work is happening now. This is the only stage where a milestone is reliably dated.

**Paused** means work has stopped on purpose. A pause is a decision, not a failure, and it should have a reason recorded with it.

**Launched** means the work is in production. The project stays open because there is usually a handover, a warranty window or a follow-up.

**Closed** means the engagement is over and the record is kept for history. Closing a project does not delete anything.

Health is a separate question from stage. A project can be active and at risk, or launched and healthy. Health is set by the studio and is never inferred from progress percentages.`,
				},
				{
					Slug:    "how-delays-are-recorded",
					Title:   "How a delay is recorded",
					Summary: "A published delay always carries a reason and a recovery plan.",
					Author:  "Priya Nair",
					Minutes: 2,
					Days:    4,
					Body: `A milestone date can move. What it cannot do is move silently.

When a date is revised, the platform records the previous date, the revised date, the reason and the recovery plan. All four are visible to you, and the milestone shows the revision rather than only the new date.

This exists because the alternative is a date that quietly changes every few weeks until nobody trusts any of them.

An estimate is different from a commitment. A milestone marked as an estimate is a forecast based on what is known today; a milestone that is not marked has been agreed. The distinction is shown next to every date.`,
				},
				{
					Slug:    "reading-an-update",
					Title:   "Reading a project update",
					Summary: "Updates are the record of what changed and why.",
					Author:  "Aneeb Rahman",
					Minutes: 2,
					Days:    4,
					Body: `An update is published against a project and appears on your Today screen the next time you open it.

Each update has a title, a body, an author and a publication time. It is written by a named person, not by the system.

Updates are append-only. If something in an update turns out to be wrong, the correction is a new update that says so, and the original stays where it is. That is what makes the history usable six months later.

An update marked internal is never shown to you. You will not see a placeholder for it either.`,
				},
			},
		},
		{
			Slug:        "security-and-account",
			Title:       "Security and your account",
			Description: "Sign-in, sessions and what the studio can see.",
			Position:    3,
			Articles: []struct {
				Slug    string
				Title   string
				Summary string
				Body    string
				Author  string
				Minutes int
				Days    int
			}{
				{
					Slug:    "signing-in",
					Title:   "Signing in without a password",
					Summary: "Single-use links, why they expire, and what to do if one fails.",
					Author:  "Tomás Ferreira",
					Minutes: 3,
					Days:    3,
					Body: `There is no password to leak, forget or reuse.

You enter your email address. If it can open a workspace, a single-use link is sent. The link expires after fifteen minutes and works once. Using it a second time fails, which is the point.

If the link does not arrive, check that you used the address the studio knows you by. The sign-in screen deliberately does not confirm whether an address exists, so a silent failure and a successful send look identical. That is a privacy property, not a bug.

Each session is listed on your Account screen with the time it was created and the last time it was seen. You can revoke any of them. Revoking the current session signs you out immediately.`,
				},
				{
					Slug:    "what-the-studio-can-see",
					Title:   "What the studio can see",
					Summary: "The exact boundary of studio access to your data.",
					Author:  "Aneeb Rahman",
					Minutes: 4,
					Days:    3,
					Body: `The studio sees the organization it works with, and nothing outside it.

That boundary is enforced in the database, not only in the application. A query that forgot to check would still be refused by row-level security, because every tenant table carries the organization it belongs to.

Inside an organization, access to a project still requires participation on that project. A studio member who has not been added to a project cannot read its messages or its updates.

What is never exposed: another customer's data, the content of an internal note, a draft you have not sent, or whether an email address belongs to someone.`,
				},
			},
		},
	}

	for _, category := range categories {
		var categoryID uuid.UUID
		if err := tx.QueryRow(ctx, `
			INSERT INTO knowledge_categories (organization_id, slug, title, description, position)
			VALUES ($1, $2, $3, $4, $5) RETURNING id`,
			org, category.Slug, category.Title, category.Description, category.Position).Scan(&categoryID); err != nil {
			return err
		}

		for _, article := range category.Articles {
			if _, err := tx.Exec(ctx, `
				INSERT INTO knowledge_articles (category_id, organization_id, slug, title, summary, body,
				                                status, author_name, reading_minutes, published_at, created_at, updated_at)
				VALUES ($1, $2, $3, $4, $5, $6, 'published', $7, $8, $9, $9, $9)`,
				categoryID, org, article.Slug, article.Title, article.Summary, article.Body,
				article.Author, article.Minutes, now.AddDate(0, 0, -article.Days)); err != nil {
				return err
			}
		}
	}

	return nil
}

// mintSession creates a session row and returns the signed token, mirroring
// what the identity service does.
func mintSession(ctx context.Context, tx pgx.Tx, secret string, userID uuid.UUID, kind string) (string, error) {
	expires := time.Now().Add(72 * time.Hour)

	var sessionID uuid.UUID
	if err := tx.QueryRow(ctx, `
		INSERT INTO sessions (user_id, token_digest, kind, ip, user_agent, expires_at)
		VALUES ($1, 'pending', $2, '127.0.0.1', $3, $4) RETURNING id`,
		userID, kind, "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/141.0 Safari/537.36",
		expires).Scan(&sessionID); err != nil {
		return "", err
	}

	claims := fmt.Sprintf(`{"sid":%q,"uid":%q,"kind":%q,"exp":%d}`,
		sessionID, userID, kind, expires.Unix())
	encoded := base64.RawURLEncoding.EncodeToString([]byte(claims))

	mac := hmac.New(sha256.New, []byte(secret))
	mac.Write([]byte(encoded))
	token := encoded + "." + base64.RawURLEncoding.EncodeToString(mac.Sum(nil))

	sum := sha256.Sum256([]byte(token))
	if _, err := tx.Exec(ctx, `UPDATE sessions SET token_digest = $1 WHERE id = $2`,
		fmt.Sprintf("%x", sum), sessionID); err != nil {
		return "", err
	}

	return token, nil
}
