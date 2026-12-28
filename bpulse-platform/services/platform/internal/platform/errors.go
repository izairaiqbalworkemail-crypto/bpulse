package platform

import (
	"errors"
	"fmt"
	"net/http"
)

// Problem is an RFC 7807 error body. Every failure the API returns is one
// of these, so a client never has to guess the shape of an error.
type Problem struct {
	Type   string `json:"type"`
	Title  string `json:"title"`
	Status int    `json:"status"`
	Detail string `json:"detail,omitempty"`
	Code   string `json:"code,omitempty"`
}

func (p *Problem) Error() string {
	return fmt.Sprintf("%s: %s", p.Title, p.Detail)
}

const problemBase = "https://docs.bpulse.dev/problems/"

func newProblem(status int, code, detail string) *Problem {
	title := http.StatusText(status)
	return &Problem{
		Type:   problemBase + code,
		Title:  title,
		Status: status,
		Detail: detail,
		Code:   code,
	}
}

func BadRequest(code, detail string) *Problem { return newProblem(http.StatusBadRequest, code, detail) }
func Unauthorized(detail string) *Problem {
	return newProblem(http.StatusUnauthorized, "unauthorized", detail)
}
func Forbidden(detail string) *Problem { return newProblem(http.StatusForbidden, "forbidden", detail) }
func NotFound(detail string) *Problem  { return newProblem(http.StatusNotFound, "not_found", detail) }
func Conflict(code, detail string) *Problem {
	return newProblem(http.StatusConflict, code, detail)
}
func TooManyRequests(detail string) *Problem {
	return newProblem(http.StatusTooManyRequests, "rate_limited", detail)
}
func Internal(detail string) *Problem {
	return newProblem(http.StatusInternalServerError, "internal", detail)
}

// AsProblem extracts a Problem from an error chain.
func AsProblem(err error) (*Problem, bool) {
	var p *Problem
	if errors.As(err, &p) {
		return p, true
	}
	return nil, false
}
