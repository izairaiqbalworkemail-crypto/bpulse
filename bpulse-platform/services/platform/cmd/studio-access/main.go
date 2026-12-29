// Command studio-access manages explicit Studio grants using the migration role.
package main

import (
	"context"
	"flag"
	"fmt"
	"log"
	"os"
	"strings"
	"time"

	"github.com/google/uuid"
	"github.com/jackc/pgx/v5"
)

func main() {
	org := flag.String("org", "", "organization UUID")
	email := flag.String("email", "", "verified staff email")
	role := flag.String("role", "", "staff, project_lead, admin, founder or revoke")
	flag.Parse()
	id, err := uuid.Parse(*org)
	if err != nil || *email == "" || os.Getenv("ADMIN_DATABASE_URL") == "" {
		log.Fatal("provide ADMIN_DATABASE_URL, -org, -email and -role")
	}
	ctx, cancel := context.WithTimeout(context.Background(), 10*time.Second)
	defer cancel()
	conn, err := pgx.Connect(ctx, os.Getenv("ADMIN_DATABASE_URL"))
	if err != nil {
		log.Fatal("could not open administrative database")
	}
	defer conn.Close(ctx)
	err = pgx.BeginFunc(ctx, conn, func(tx pgx.Tx) error {
		var user uuid.UUID
		if err := tx.QueryRow(ctx, `SELECT i.user_id FROM identities i JOIN users u ON u.id=i.user_id
        WHERE i.email_normalized=$1 AND i.verified_at IS NOT NULL AND (u.status='active' OR $2='revoke')`,
			strings.ToLower(strings.TrimSpace(*email)), *role).Scan(&user); err != nil {
			return fmt.Errorf("verified identity required")
		}
		if *role == "revoke" {
			tag, err := tx.Exec(ctx, `UPDATE studio_grants SET revoked_at=now() WHERE organization_id=$1 AND user_id=$2 AND revoked_at IS NULL`, id, user)
			if err != nil {
				return err
			}
			if tag.RowsAffected() != 1 {
				return fmt.Errorf("no active grant")
			}
		} else {
			if _, err := tx.Exec(ctx, `INSERT INTO studio_grants(organization_id,user_id,role) VALUES ($1,$2,$3)
          ON CONFLICT (user_id,organization_id) DO UPDATE SET role=excluded.role,revoked_at=NULL`, id, user, *role); err != nil {
				return err
			}
		}
		_, err := tx.Exec(ctx, `INSERT INTO audit_events (organization_id,actor_kind,action,resource_type,resource_id,metadata)
      VALUES ($1,'system','studio.access','user',$2,jsonb_build_object('role',$3::text,'operator',current_user))`, id, user, *role)
		return err
	})
	if err != nil {
		log.Fatal(err)
	}
	fmt.Println("Studio access updated")
}
