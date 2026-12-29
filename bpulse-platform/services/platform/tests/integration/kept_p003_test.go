package integration

import (
	"encoding/json"
	"fmt"
	"io"
	"net/http"
	"net/http/httptest"
	"sync/atomic"
	"testing"
	"time"

	"github.com/breakthrough-pulse/bpulse-platform/services/platform/internal/integrations/kept"
	"github.com/breakthrough-pulse/bpulse-platform/services/platform/internal/integrations/keptsync"
	"github.com/breakthrough-pulse/bpulse-platform/services/platform/internal/platform"
	"github.com/breakthrough-pulse/bpulse-platform/services/platform/internal/projects"
	"github.com/google/uuid"
)

func TestKeptSubjectAndOutage(t *testing.T) {
	ctx := t.Context()
	org := seedOrg(t, "Kept fixture")
	email := uuid.NewString() + "@example.invalid"
	person := seedUser(t, email)
	peer := seedUser(t, uuid.NewString()+"@example.invalid")
	founder := seedUser(t, uuid.NewString()+"@example.invalid")
	for _, id := range []uuid.UUID{person, peer} {
		addMembership(t, org, id, "client")
	}
	if _, err := admin.Exec(ctx, "INSERT INTO studio_grants(organization_id,user_id,role) VALUES ($1,$2,'founder')", org, founder); err != nil {
		t.Fatal(err)
	}
	enquiry := uuid.New()
	if _, err := admin.Exec(ctx, `INSERT INTO enquiries(id,reference,name,email,email_normalized,message)
 VALUES($1,$2,'Fixture',$3::text,$3::text,'Fixture')`, enquiry, enquiry.String(), email); err != nil {
		t.Fatal(err)
	}
	svc := projects.NewService(db, &platform.CaptureMailer{}, "http://localhost")
	svc.EnableKept()
	project, err := svc.Create(ctx, platform.Actor{UserID: founder, Staff: true}, projects.CreateInput{OrganizationID: org, Name: "Kept review", EnquiryID: &enquiry, ActorID: founder})
	if err != nil {
		t.Fatal(err)
	}
	addParticipant(t, project.ID, org, person, "stakeholder", "published")
	addParticipant(t, project.ID, org, peer, "stakeholder", "published")
	const secret = "fixture-12345678901234567890123456789"
	var attempts atomic.Int32
	server := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		body, _ := io.ReadAll(r.Body)
		var input struct {
			SubjectID, Email string
			EnquiryIDs       []string
		}
		if !kept.Verify(secret, r.Method, r.URL.Path, "fixture", r.Header.Get("x-timestamp"), r.Header.Get("x-signature"), body, time.Now()) ||
			json.Unmarshal(body, &input) != nil || input.Email != email || input.SubjectID != person.String() || len(input.EnquiryIDs) != 1 || input.EnquiryIDs[0] != enquiry.String() {
			t.Error("unexpected subject, signature or projection scope")
			w.WriteHeader(403)
			return
		}
		if attempts.Add(1) == 2 {
			w.WriteHeader(503)
			return
		}
		fmt.Fprintf(w, `{"subjectId":"%s","enquiries":[{"id":"%s","status":"active","representative":"lead","private":"omit"}]}`, person, enquiry)
	}))
	defer server.Close()
	syncer := keptsync.New(db, kept.New(kept.Config{Origin: server.URL, Key: "fixture", Secret: secret}))
	for i, want := range []string{"linked", "stale", "linked"} {
		_, err := syncer.Reconcile(ctx)
		if (err != nil) != (i == 1) {
			t.Fatalf("attempt %d err %v", i, err)
		}
		var valid bool
		if err := admin.QueryRow(ctx, `SELECT status=$1 AND metadata='{"status":"active","representative":"lead"}'::jsonb
    FROM integration_bindings WHERE organization_id=$2 AND provider='kept'`, want, org).Scan(&valid); err != nil || !valid {
			t.Fatalf("bad projection at attempt %d: %v", i, err)
		}
	}
	if _, err := admin.Exec(ctx, "UPDATE project_participants SET revoked_at=now() WHERE user_id=$1", person); err != nil {
		t.Fatal(err)
	}
	if _, err := syncer.Reconcile(ctx); err != nil || attempts.Load() != 3 {
		t.Fatal("revoked subject contacted")
	}
}
