package main

import "testing"

func TestDisposableTarget(t *testing.T) {
	t.Setenv("DEVSEED_DATABASE", "bpulse_demo_disposable")
	t.Setenv("DEVSEED_TRUNCATE", "1")
	t.Setenv("DEVSEED_ALLOW_LIVE", "1")
	valid := "postgres://u@127.0.0.1:5432/bpulse_demo_disposable"
	if err := refuseUnsafeSeed(valid); err != nil {
		t.Fatal(err)
	}
	for _, raw := range []string{
		"postgres://u@localhost/bpulse_platform",
		"postgres://localhost@remote/bpulse_demo_disposable",
		"postgres://u@localhost/bpulse_other_disposable",
		"host=localhost dbname=bpulse_demo_disposable",
		valid + "?host=remote", valid + "?dbname=bpulse_platform", valid + "?service=other",
	} {
		if refuseUnsafeSeed(raw) == nil {
			t.Errorf("accepted %q", raw)
		}
	}
	t.Setenv("DEVSEED_DATABASE", "")
	if refuseUnsafeSeed(valid) == nil {
		t.Error("accepted missing database confirmation")
	}
}
