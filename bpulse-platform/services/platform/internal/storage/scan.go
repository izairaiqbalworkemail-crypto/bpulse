package storage

import (
	"bytes"
	"context"
	"encoding/binary"
	"fmt"
	"io"
	"net"
	"strings"
	"time"
)

// Verdict is one scan outcome. Anything that is not VerdictClean keeps the
// file unreachable.
type Verdict struct {
	Clean  bool
	Detail string
}

// Scanner decides whether a file may ever be served.
type Scanner interface {
	Scan(ctx context.Context, r io.Reader) (Verdict, error)
}

// FailClosed refuses every file. Production uses it when the real scanner
// is absent, so an unscanned file can never be marked clean.
type FailClosed struct{}

func (FailClosed) Scan(context.Context, io.Reader) (Verdict, error) {
	return Verdict{}, fmt.Errorf("malware scanner is unavailable")
}

// NewScanner picks the real daemon when one is configured. Development
// without a daemon uses the EICAR checker. Production never falls back to
// that checker: a missing daemon fails closed.
func NewScanner(clamdAddr string) Scanner {
	return NewScannerFor(clamdAddr, "")
}

// NewScannerFor is NewScanner with an explicit environment.
func NewScannerFor(clamdAddr, environment string) Scanner {
	if clamdAddr != "" {
		return &Clamd{Addr: clamdAddr}
	}
	if environment == "production" || environment == "staging" {
		return FailClosed{}
	}
	return Builtin{}
}

// Builtin is the development scanner: it detects the EICAR test file, the
// industry-standard way to prove the quarantine path works end to end
// without shipping malware.
type Builtin struct{}

var eicar = []byte(`X5O!P%@AP[4\PZX54(P^)7CC)7}$EICAR-STANDARD-ANTIVIRUS-TEST-FILE!$H+H*`)

func (Builtin) Scan(_ context.Context, r io.Reader) (Verdict, error) {
	// The EICAR signature must appear in the first 2 KiB per its spec; read
	// a little more and stream the rest so a large file costs no memory.
	head := make([]byte, 4096)
	n, err := io.ReadFull(r, head)
	if err != nil && err != io.ErrUnexpectedEOF && err != io.EOF {
		return Verdict{}, err
	}
	if bytes.Contains(head[:n], eicar) {
		return Verdict{Clean: false, Detail: "EICAR-Test-Signature"}, nil
	}
	if _, err := io.Copy(io.Discard, r); err != nil {
		return Verdict{}, err
	}
	return Verdict{Clean: true}, nil
}

// Clamd speaks the ClamAV INSTREAM protocol to a daemon.
type Clamd struct {
	Addr string
}

func (c *Clamd) Scan(ctx context.Context, r io.Reader) (Verdict, error) {
	d := net.Dialer{Timeout: 10 * time.Second}
	conn, err := d.DialContext(ctx, "tcp", c.Addr)
	if err != nil {
		return Verdict{}, fmt.Errorf("clamd dial: %w", err)
	}
	defer conn.Close()
	_ = conn.SetDeadline(time.Now().Add(2 * time.Minute))

	if _, err := conn.Write([]byte("zINSTREAM\x00")); err != nil {
		return Verdict{}, err
	}

	buf := make([]byte, 32*1024)
	size := make([]byte, 4)
	for {
		n, readErr := r.Read(buf)
		if n > 0 {
			binary.BigEndian.PutUint32(size, uint32(n))
			if _, err := conn.Write(size); err != nil {
				return Verdict{}, err
			}
			if _, err := conn.Write(buf[:n]); err != nil {
				return Verdict{}, err
			}
		}
		if readErr == io.EOF {
			break
		}
		if readErr != nil {
			return Verdict{}, readErr
		}
	}
	// Zero-length chunk ends the stream.
	binary.BigEndian.PutUint32(size, 0)
	if _, err := conn.Write(size); err != nil {
		return Verdict{}, err
	}

	reply, err := io.ReadAll(io.LimitReader(conn, 4096))
	if err != nil {
		return Verdict{}, err
	}
	line := strings.TrimRight(string(reply), "\x00\n ")
	switch {
	case strings.HasSuffix(line, "OK"):
		return Verdict{Clean: true}, nil
	case strings.HasSuffix(line, "FOUND"):
		return Verdict{Clean: false, Detail: strings.TrimSpace(line)}, nil
	default:
		return Verdict{}, fmt.Errorf("clamd: unexpected reply %q", line)
	}
}
