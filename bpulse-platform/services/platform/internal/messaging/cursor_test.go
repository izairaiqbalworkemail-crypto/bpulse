package messaging

import (
	"testing"
	"time"

	"github.com/google/uuid"
)

func TestCursorRoundTrip(t *testing.T) {
	at := time.Date(2026, 12, 29, 4, 30, 0, 123456789, time.UTC)
	id := uuid.MustParse("01a2bf00-0000-7000-8000-000000000001")

	encoded := encodeCursor(at, id)

	gotAt, gotID, ok, err := decodeCursor(encoded)
	if err != nil {
		t.Fatalf("decode: %v", err)
	}
	if !ok {
		t.Fatal("decode reported no cursor")
	}
	if !gotAt.Equal(at) {
		t.Fatalf("time = %v, want %v", gotAt, at)
	}
	if gotID != id {
		t.Fatalf("id = %v, want %v", gotID, id)
	}
}

func TestEmptyCursorMeansFirstPage(t *testing.T) {
	_, _, ok, err := decodeCursor("")
	if err != nil {
		t.Fatalf("decode empty: %v", err)
	}
	if ok {
		t.Fatal("an empty cursor was treated as a real cursor")
	}
}

func TestMalformedCursorIsRejected(t *testing.T) {
	for _, bad := range []string{"not-base64!!", "aGVsbG8", "aGVsbG8md29ybGQ"} {
		if _, _, _, err := decodeCursor(bad); err == nil {
			t.Fatalf("decode accepted %q", bad)
		}
	}
}

func TestCursorIsStableForPagination(t *testing.T) {
	// A cursor must encode the exact boundary, including sub-second time,
	// or the next page can skip or repeat a message.
	at := time.Now().UTC()
	id := uuid.New()

	first := encodeCursor(at, id)
	second := encodeCursor(at, id)
	if first != second {
		t.Fatal("cursor encoding is not deterministic")
	}

	// A different message at the same instant must produce a different
	// cursor, because the id breaks the tie.
	other := encodeCursor(at, uuid.New())
	if other == first {
		t.Fatal("two messages at the same instant share a cursor")
	}
}
