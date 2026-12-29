package platform

import (
	"net/mail"
	"strings"
	"testing"
)

func TestStaffSenderAddress(t *testing.T) {
	address := "Breakthrough Pulse <studio@bpulse.example>"
	label, err := senderLabel(address, "Aneeb\r\n<fake@other.example>")
	if err != nil || strings.ContainsAny(label, "\r\n") {
		t.Fatalf("invalid label %q", label)
	}
	parsed, err := mail.ParseAddress(label)
	if err != nil || parsed.Address != "studio@bpulse.example" || !strings.Contains(parsed.Name, "Aneeb") {
		t.Fatal("configured sender changed")
	}
	if normal, err := senderLabel(address, ""); err != nil || normal != address {
		t.Fatal("default sender changed")
	}
}
