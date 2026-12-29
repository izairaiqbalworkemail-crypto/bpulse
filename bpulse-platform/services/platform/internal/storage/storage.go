// Package storage is the private object store behind documents.
//
// The contract every adapter honours:
//   - A key is opaque to callers and never appears in a URL. Bytes leave
//     only through the API, after authorization and a clean scan verdict.
//   - Put is write-once: a version's bytes are immutable, like the version.
//   - The local adapter serves development and single-host deployments; an
//     S3-compatible adapter implements the same three methods against a
//     bucket. Nothing in the call sites changes.
package storage

import (
	"context"
	"crypto/rand"
	"crypto/sha256"
	"encoding/hex"
	"errors"
	"fmt"
	"io"
	"os"
	"path/filepath"
	"strings"
)

// Store moves bytes in and out of private storage.
type Store interface {
	// Put writes the object and returns its size and SHA-256 checksum.
	Put(ctx context.Context, key string, r io.Reader) (int64, string, error)
	// Open returns the object's bytes. The caller closes the reader.
	Open(ctx context.Context, key string) (io.ReadCloser, error)
	// Delete removes the object. Missing objects are not an error.
	Delete(ctx context.Context, key string) error
}

// NewKey mints an opaque storage key under a tenant prefix. The prefix
// keeps one organization's objects enumerable for export or deletion
// without a database scan.
func NewKey(orgID string) (string, error) {
	raw := make([]byte, 20)
	if _, err := rand.Read(raw); err != nil {
		return "", err
	}
	return orgID + "/" + hex.EncodeToString(raw), nil
}

// Local stores objects as files under one root directory.
type Local struct {
	root string
}

func NewLocal(root string) (*Local, error) {
	if root == "" {
		return nil, errors.New("storage root is required")
	}
	if err := os.MkdirAll(root, 0o700); err != nil {
		return nil, fmt.Errorf("create storage root: %w", err)
	}
	return &Local{root: root}, nil
}

// path refuses traversal: a key is two hex-ish segments, never a path.
func (l *Local) path(key string) (string, error) {
	if key == "" || strings.Contains(key, "..") || strings.HasPrefix(key, "/") {
		return "", errors.New("invalid storage key")
	}
	clean := filepath.Clean(key)
	full := filepath.Join(l.root, clean)
	if !strings.HasPrefix(full, l.root+string(os.PathSeparator)) {
		return "", errors.New("invalid storage key")
	}
	return full, nil
}

func (l *Local) Put(_ context.Context, key string, r io.Reader) (int64, string, error) {
	full, err := l.path(key)
	if err != nil {
		return 0, "", err
	}
	if err := os.MkdirAll(filepath.Dir(full), 0o700); err != nil {
		return 0, "", err
	}

	// Write-once: an existing object is a logic error, never overwritten.
	f, err := os.OpenFile(full, os.O_WRONLY|os.O_CREATE|os.O_EXCL, 0o600)
	if err != nil {
		return 0, "", err
	}

	hash := sha256.New()
	n, err := io.Copy(io.MultiWriter(f, hash), r)
	closeErr := f.Close()
	if err == nil {
		err = closeErr
	}
	if err != nil {
		_ = os.Remove(full)
		return 0, "", err
	}
	return n, hex.EncodeToString(hash.Sum(nil)), nil
}

func (l *Local) Open(_ context.Context, key string) (io.ReadCloser, error) {
	full, err := l.path(key)
	if err != nil {
		return nil, err
	}
	return os.Open(full)
}

func (l *Local) Delete(_ context.Context, key string) error {
	full, err := l.path(key)
	if err != nil {
		return err
	}
	err = os.Remove(full)
	if errors.Is(err, os.ErrNotExist) {
		return nil
	}
	return err
}
