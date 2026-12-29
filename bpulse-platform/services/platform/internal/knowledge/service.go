// Package knowledge serves the customer's product knowledge: categories and
// the articles published inside them.
package knowledge

import (
	"context"
	"errors"
	"strings"
	"time"

	"github.com/google/uuid"
	"github.com/jackc/pgx/v5"

	"github.com/breakthrough-pulse/bpulse-platform/services/platform/internal/audit"
	"github.com/breakthrough-pulse/bpulse-platform/services/platform/internal/platform"
	"github.com/breakthrough-pulse/bpulse-platform/services/platform/internal/realtime"
)

type GuideContext struct {
	Technical     string     `json:"technical"`
	ReviewOn      string     `json:"review_on"`
	DecisionID    *uuid.UUID `json:"decision_id"`
	DeliverableID *uuid.UUID `json:"deliverable_id"`
}

type Revision struct {
	Number  int          `json:"number"`
	Title   string       `json:"title"`
	Summary string       `json:"summary"`
	Body    string       `json:"body"`
	Editor  string       `json:"editor"`
	At      time.Time    `json:"at"`
	Context GuideContext `json:"context"`
}

// Article is one guide in the selected workspace.
type Article struct {
	GuideContext
	Decision       string     `json:"decision"`
	Deliverable    string     `json:"deliverable"`
	History        []Revision `json:"history,omitempty"`
	ProjectID      *uuid.UUID `json:"project_id"`
	ID             uuid.UUID  `json:"id"`
	Slug           string     `json:"slug"`
	Title          string     `json:"title"`
	Summary        string     `json:"summary"`
	Body           string     `json:"body"`
	Status         string     `json:"status"`
	AuthorName     string     `json:"author_name"`
	CategoryID     uuid.UUID  `json:"category_id"`
	CategoryTitle  string     `json:"category_title"`
	ReadingMinutes int        `json:"reading_minutes"`
	PublishedAt    *time.Time `json:"published_at"`
	UpdatedAt      time.Time  `json:"updated_at"`
}

// Category groups articles. It carries its own articles so one request
// renders the whole knowledge index.
type Category struct {
	ID          uuid.UUID `json:"id"`
	Slug        string    `json:"slug"`
	Title       string    `json:"title"`
	Description string    `json:"description"`
	Position    int       `json:"position"`
	Articles    []Article `json:"articles"`
}

type Service struct {
	db *platform.DB
}

func NewService(db *platform.DB) *Service {
	return &Service{db: db}
}

// List returns the knowledge a caller may read, grouped by category.
// A search term filters on title, summary and body.
func (s *Service) List(ctx context.Context, actor platform.Actor, orgID uuid.UUID, query string) ([]Category, error) {
	trimmed := strings.ToLower(strings.TrimSpace(query))
	term := ""
	if trimmed != "" {
		term = "%" + trimmed + "%"
	}

	categories := []Category{}

	err := s.db.Tenant(ctx, orgID, actor, func(ctx context.Context, tx pgx.Tx) error {
		rows, err := tx.Query(ctx, `
			SELECT id, slug, title, coalesce(description, ''), position
			  FROM knowledge_categories
			 WHERE organization_id = $1
			 ORDER BY position, title`, orgID)
		if err != nil {
			return err
		}
		defer rows.Close()

		for rows.Next() {
			var c Category
			if err := rows.Scan(&c.ID, &c.Slug, &c.Title, &c.Description, &c.Position); err != nil {
				return err
			}
			categories = append(categories, c)
		}
		if err := rows.Err(); err != nil {
			return err
		}

		articles, err := tx.Query(ctx, `
			SELECT a.id, a.slug, a.title, a.summary, a.body, a.status, a.author_name,
			       a.category_id, coalesce(c.title, ''), a.reading_minutes,
			       a.published_at, a.updated_at, a.project_id,
 a.technical,coalesce(to_char(a.review_on,'YYYY-MM-DD'),''),a.decision_id,a.deliverable_id,
 coalesce((SELECT d.title FROM decisions d WHERE d.id=a.decision_id AND d.project_id=a.project_id),''),
 coalesce((SELECT d.title FROM deliverables d WHERE d.id=a.deliverable_id AND d.project_id=a.project_id),'')
			  FROM knowledge_articles a
			  LEFT JOIN knowledge_categories c ON c.id = a.category_id
			 WHERE a.organization_id = $1
			   AND ($2 = '' OR lower(a.title) LIKE $2 OR lower(a.summary) LIKE $2 OR lower(a.body) LIKE $2)
			 ORDER BY a.published_at DESC NULLS LAST, a.title`, orgID, term)
		if err != nil {
			return err
		}
		defer articles.Close()

		byCategory := make(map[uuid.UUID][]Article, len(categories))
		for articles.Next() {
			var a Article
			if err := articles.Scan(&a.ID, &a.Slug, &a.Title, &a.Summary, &a.Body, &a.Status,
				&a.AuthorName, &a.CategoryID, &a.CategoryTitle, &a.ReadingMinutes,
				&a.PublishedAt, &a.UpdatedAt, &a.ProjectID, &a.Technical, &a.ReviewOn, &a.DecisionID, &a.DeliverableID, &a.Decision, &a.Deliverable); err != nil {
				return err
			}
			byCategory[a.CategoryID] = append(byCategory[a.CategoryID], a)
		}
		if err := articles.Err(); err != nil {
			return err
		}

		for i := range categories {
			// An empty category is a real result, not a missing one. Encoding
			// it as null would make the client guess.
			if articles := byCategory[categories[i].ID]; articles != nil {
				categories[i].Articles = articles
			} else {
				categories[i].Articles = []Article{}
			}
		}
		return nil
	})
	if err != nil {
		return nil, err
	}

	return categories, nil
}

// Get returns one article by slug. Row-level security removes a draft from a
// client's result even if this query were wrong.
func (s *Service) Get(ctx context.Context, actor platform.Actor, orgID uuid.UUID, slug string) (Article, error) {
	var out Article

	err := s.db.Tenant(ctx, orgID, actor, func(ctx context.Context, tx pgx.Tx) error {
		err := tx.QueryRow(ctx, `
			SELECT a.id, a.slug, a.title, a.summary, a.body, a.status, a.author_name,
			       a.category_id, coalesce(c.title, ''), a.reading_minutes,
			       a.published_at, a.updated_at, a.project_id,
 a.technical,coalesce(to_char(a.review_on,'YYYY-MM-DD'),''),a.decision_id,a.deliverable_id,
 coalesce((SELECT d.title FROM decisions d WHERE d.id=a.decision_id AND d.project_id=a.project_id),''),
 coalesce((SELECT d.title FROM deliverables d WHERE d.id=a.deliverable_id AND d.project_id=a.project_id),'')
			  FROM knowledge_articles a
			  LEFT JOIN knowledge_categories c ON c.id = a.category_id
			 WHERE a.organization_id = $1 AND a.slug = $2`, orgID, slug).
			Scan(&out.ID, &out.Slug, &out.Title, &out.Summary, &out.Body, &out.Status,
				&out.AuthorName, &out.CategoryID, &out.CategoryTitle, &out.ReadingMinutes,
				&out.PublishedAt, &out.UpdatedAt, &out.ProjectID, &out.Technical, &out.ReviewOn, &out.DecisionID, &out.DeliverableID, &out.Decision, &out.Deliverable)
		if err != nil || !actor.Staff {
			return err
		}
		rows, err := tx.Query(ctx, `SELECT revision,title,summary,body,edited_by_name,created_at,context
 FROM knowledge_revisions WHERE article_id=$1 AND organization_id=$2 ORDER BY revision DESC LIMIT 50`, out.ID, orgID)
		if err != nil {
			return err
		}
		defer rows.Close()
		for rows.Next() {
			var item Revision
			if err := rows.Scan(&item.Number, &item.Title, &item.Summary, &item.Body, &item.Editor, &item.At, &item.Context); err != nil {
				return err
			}
			out.History = append(out.History, item)
		}
		return rows.Err()
	})
	if err != nil {
		if errors.Is(err, pgx.ErrNoRows) {
			return out, platform.NotFound("article not found")
		}
		return out, err
	}

	return out, nil
}

// ── Authoring ────────────────────────────────────────────────────────
// The studio writes; a client never authors. Every publish records a
// revision, so what a client once read is always reconstructible.

// AuthorInput creates or updates one article.
type AuthorInput struct {
	GuideContext
	OrganizationID uuid.UUID
	ArticleID      uuid.UUID // zero: create
	CategoryID     uuid.UUID // create: required
	ProjectID      *uuid.UUID
	Slug           string
	Title          string
	Summary        string
	Body           string
	AuthorName     string
	// Publish true publishes immediately; false keeps or returns it to draft.
	Publish bool
	ActorID uuid.UUID
	IP      string
}

// Author writes the article and, when publishing, its revision row.
func (s *Service) Author(ctx context.Context, actor platform.Actor, in AuthorInput) (Article, error) {
	var out Article

	title := strings.TrimSpace(in.Title)
	if len(title) < 2 || len(title) > 160 {
		return out, platform.BadRequest("invalid_title", "give the article a title")
	}
	body := strings.TrimSpace(in.Body)
	if len(body) < 20 {
		return out, platform.BadRequest("invalid_body", "write the article before saving it")
	}
	slug := strings.TrimSpace(strings.ToLower(in.Slug))
	if slug == "" {
		slug = slugify(title)
	}
	if !validSlug(slug) {
		return out, platform.BadRequest("invalid_slug", "use lowercase letters, digits and hyphens")
	}

	status := "draft"
	var publishedAt any
	if in.Publish {
		status = "published"
		publishedAt = time.Now()
	}
	minutes := readingMinutes(body + " " + in.Technical)
	if in.ReviewOn != "" {
		if _, err := time.Parse("2006-01-02", in.ReviewOn); err != nil {
			return out, platform.BadRequest("invalid_date", "choose a review date")
		}
	}
	out.GuideContext = in.GuideContext

	err := s.db.Tenant(ctx, in.OrganizationID, actor, func(ctx context.Context, tx pgx.Tx) error {
		if in.ArticleID != uuid.Nil {
			var original *uuid.UUID
			var previous string
			err := tx.QueryRow(ctx, `SELECT project_id,status FROM knowledge_articles WHERE id=$1 AND organization_id=$2 FOR UPDATE`, in.ArticleID, in.OrganizationID).Scan(&original, &previous)
			if err == pgx.ErrNoRows {
				return platform.NotFound("article not found")
			}
			if err != nil {
				return err
			}
			if in.ProjectID != nil && (original == nil || *original != *in.ProjectID) {
				return platform.BadRequest("wrong_project", "the original project cannot be changed")
			}
			in.ProjectID = original
			if previous == "published" && !in.Publish {
				var project uuid.UUID
				if original != nil {
					project = *original
				}
				if err := realtime.Emit(ctx, tx, realtime.Event{Type: "knowledge.withdrawn", OrganizationID: in.OrganizationID, ProjectID: project, Audience: "org"}); err != nil {
					return err
				}
			}
		}
		if in.DecisionID != nil || in.DeliverableID != nil {
			var valid bool
			if err := tx.QueryRow(ctx, `SELECT ($2::uuid IS NULL OR EXISTS(SELECT FROM decisions WHERE id=$2 AND project_id=$1))
 AND ($3::uuid IS NULL OR EXISTS(SELECT FROM deliverables WHERE id=$3 AND project_id=$1))`, in.ProjectID, in.DecisionID, in.DeliverableID).Scan(&valid); err != nil {
				return err
			}
			if !valid {
				return platform.BadRequest("invalid_context", "choose references from this project")
			}
		}
		if in.ProjectID != nil {
			var ok bool
			if err := tx.QueryRow(ctx, `SELECT EXISTS(SELECT FROM projects WHERE id=$1 AND organization_id=$2)`, in.ProjectID, in.OrganizationID).Scan(&ok); err != nil {
				return err
			}
			if !ok {
				return platform.NotFound("project not found")
			}
		}
		if in.ArticleID == uuid.Nil {
			var categoryOK bool
			if err := tx.QueryRow(ctx, `
				SELECT EXISTS (SELECT 1 FROM knowledge_categories
				                WHERE id = $1 AND organization_id = $2)`,
				in.CategoryID, in.OrganizationID).Scan(&categoryOK); err != nil {
				return err
			}
			if !categoryOK {
				return platform.BadRequest("invalid_category", "that category does not exist")
			}

			if err := tx.QueryRow(ctx, `
				INSERT INTO knowledge_articles
					(category_id, organization_id, project_id, slug, title, summary, body,
					 status, author_name, reading_minutes, published_at)
				VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
				RETURNING id, slug, title, summary, body, status, author_name,
				          category_id, reading_minutes, published_at, updated_at, project_id`,
				in.CategoryID, in.OrganizationID, in.ProjectID, slug, title,
				strings.TrimSpace(in.Summary), body, status, in.AuthorName, minutes, publishedAt).
				Scan(&out.ID, &out.Slug, &out.Title, &out.Summary, &out.Body, &out.Status,
					&out.AuthorName, &out.CategoryID, &out.ReadingMinutes, &out.PublishedAt,
					&out.UpdatedAt, &out.ProjectID); err != nil {
				return err
			}
		} else {
			err := tx.QueryRow(ctx, `
				UPDATE knowledge_articles
				   SET title = $3, summary = $4, body = $5,
				       project_id = COALESCE($6, project_id),
				       status = $7,
				       published_at = CASE WHEN $7 = 'published'
				                           THEN coalesce(published_at, now()) ELSE published_at END,
				       reading_minutes = $8,
				       revision = revision + 1,
				       updated_at = now()
				 WHERE id = $1 AND organization_id = $2
				RETURNING id, slug, title, summary, body, status, author_name,
				          category_id, reading_minutes, published_at, updated_at, project_id`,
				in.ArticleID, in.OrganizationID, title, strings.TrimSpace(in.Summary),
				body, in.ProjectID, status, minutes).
				Scan(&out.ID, &out.Slug, &out.Title, &out.Summary, &out.Body, &out.Status,
					&out.AuthorName, &out.CategoryID, &out.ReadingMinutes, &out.PublishedAt,
					&out.UpdatedAt, &out.ProjectID)
			if err == pgx.ErrNoRows {
				return platform.NotFound("article not found")
			}
			if err != nil {
				return err
			}
		}

		if _, err := tx.Exec(ctx, `UPDATE knowledge_articles SET technical=$2,review_on=nullif($3,'')::date,
 decision_id=$4,deliverable_id=$5 WHERE id=$1`, out.ID, in.Technical, in.ReviewOn, in.DecisionID, in.DeliverableID); err != nil {
			return err
		}
		// The revision trail records every saved shape.
		if _, err := tx.Exec(ctx, `
			INSERT INTO knowledge_revisions
				(article_id, organization_id, revision, title, summary, body, edited_by_name,context)
 SELECT id, organization_id, revision, title, summary, body, $2,
 jsonb_build_object('technical',technical,'review_on',coalesce(to_char(review_on,'YYYY-MM-DD'),''),
 'decision_id',decision_id,'deliverable_id',deliverable_id)
			  FROM knowledge_articles WHERE id = $1
			ON CONFLICT (article_id, revision) DO NOTHING`,
			out.ID, in.AuthorName); err != nil {
			return err
		}

		audience := "staff"
		if status == "published" {
			audience = "org"
		}
		projectID := uuid.Nil
		if out.ProjectID != nil {
			projectID = *out.ProjectID
		}
		if err := realtime.Emit(ctx, tx, realtime.Event{
			Type: "knowledge." + status, OrganizationID: in.OrganizationID, ProjectID: projectID,
			ResourceType: "knowledge_article", ResourceID: out.ID, Audience: audience,
		}); err != nil {
			return err
		}

		return audit.Record(ctx, tx, audit.Event{
			OrganizationID: &in.OrganizationID,
			ActorID:        &in.ActorID,
			ActorKind:      "staff",
			Action:         "knowledge." + status,
			ResourceType:   "knowledge_article",
			ResourceID:     &out.ID,
			Metadata:       map[string]any{"slug": out.Slug},
			IP:             in.IP,
		})
	})
	if err != nil {
		return out, err
	}
	return out, nil
}

// SetStatus publishes or withdraws an article.
func (s *Service) SetStatus(ctx context.Context, actor platform.Actor, orgID, articleID uuid.UUID, publish bool, actorID uuid.UUID, ip string) (Article, error) {
	var out Article
	status := "draft"
	if publish {
		status = "published"
	}

	err := s.db.Tenant(ctx, orgID, actor, func(ctx context.Context, tx pgx.Tx) error {
		err := tx.QueryRow(ctx, `
			UPDATE knowledge_articles
			   SET status = $3,
			       published_at = CASE WHEN $3 = 'published'
			                           THEN coalesce(published_at, now()) ELSE published_at END,
			       updated_at = now()
			 WHERE id = $1 AND organization_id = $2
			RETURNING id, slug, title, summary, body, status, author_name,
			          category_id, reading_minutes, published_at, updated_at, project_id`,
			articleID, orgID, status).
			Scan(&out.ID, &out.Slug, &out.Title, &out.Summary, &out.Body, &out.Status,
				&out.AuthorName, &out.CategoryID, &out.ReadingMinutes, &out.PublishedAt, &out.UpdatedAt, &out.ProjectID)
		if err == pgx.ErrNoRows {
			return platform.NotFound("article not found")
		}
		if err != nil {
			return err
		}
		audience := "org"
		eventType := "knowledge.withdrawn"
		if publish {
			audience = "org"
			eventType = "knowledge.published"
		}
		var projectID uuid.UUID
		if out.ProjectID != nil {
			projectID = *out.ProjectID
		}
		if err := realtime.Emit(ctx, tx, realtime.Event{
			Type: eventType, OrganizationID: orgID, ProjectID: projectID,
			ResourceType: "knowledge_article", ResourceID: articleID, Audience: audience,
		}); err != nil {
			return err
		}
		return audit.Record(ctx, tx, audit.Event{
			OrganizationID: &orgID,
			ActorID:        &actorID,
			ActorKind:      "staff",
			Action:         "knowledge." + map[bool]string{true: "published", false: "withdrawn"}[publish],
			ResourceType:   "knowledge_article",
			ResourceID:     &articleID,
			IP:             ip,
		})
	})
	if err != nil {
		return out, err
	}
	return out, nil
}

// CreateCategory adds one category.
func (s *Service) CreateCategory(ctx context.Context, actor platform.Actor, orgID uuid.UUID, slug, title, description string, actorID uuid.UUID, ip string) (Category, error) {
	var out Category
	t := strings.TrimSpace(title)
	if len(t) < 2 || len(t) > 80 {
		return out, platform.BadRequest("invalid_title", "give the category a title")
	}
	sl := strings.TrimSpace(strings.ToLower(slug))
	if sl == "" {
		sl = slugify(t)
	}
	if !validSlug(sl) {
		return out, platform.BadRequest("invalid_slug", "use lowercase letters, digits and hyphens")
	}

	err := s.db.Tenant(ctx, orgID, actor, func(ctx context.Context, tx pgx.Tx) error {
		if err := tx.QueryRow(ctx, `
			INSERT INTO knowledge_categories (organization_id, slug, title, description)
			VALUES ($1, $2, $3, NULLIF($4, ''))
			RETURNING id, slug, title, coalesce(description, ''), position`,
			orgID, sl, t, strings.TrimSpace(description)).
			Scan(&out.ID, &out.Slug, &out.Title, &out.Description, &out.Position); err != nil {
			return err
		}
		out.Articles = []Article{}
		return audit.Record(ctx, tx, audit.Event{
			OrganizationID: &orgID,
			ActorID:        &actorID,
			ActorKind:      "staff",
			Action:         "knowledge.category_created",
			ResourceType:   "knowledge_category",
			ResourceID:     &out.ID,
			IP:             ip,
		})
	})
	if err != nil {
		return out, err
	}
	return out, nil
}

func slugify(s string) string {
	s = strings.ToLower(strings.TrimSpace(s))
	var b strings.Builder
	lastDash := false
	for _, r := range s {
		switch {
		case r >= 'a' && r <= 'z', r >= '0' && r <= '9':
			b.WriteRune(r)
			lastDash = false
		default:
			if !lastDash && b.Len() > 0 {
				b.WriteByte('-')
				lastDash = true
			}
		}
	}
	out := strings.Trim(b.String(), "-")
	if len(out) > 80 {
		out = out[:80]
	}
	return out
}

func validSlug(s string) bool {
	if len(s) < 2 || len(s) > 80 {
		return false
	}
	for _, r := range s {
		if (r < 'a' || r > 'z') && (r < '0' || r > '9') && r != '-' {
			return false
		}
	}
	return true
}

func readingMinutes(body string) int {
	words := len(strings.Fields(body))
	minutes := (words + 199) / 200
	if minutes < 1 {
		minutes = 1
	}
	return minutes
}
