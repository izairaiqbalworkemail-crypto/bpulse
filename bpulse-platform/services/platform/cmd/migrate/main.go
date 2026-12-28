// Command migrate applies versioned SQL migrations with a checksum guard.
//
// It refuses to run a file whose contents changed after it was applied, so a
// database cannot silently diverge from the repository. An advisory lock
// means two migrators cannot race.
package main

import (
	"context"
	"flag"
	"fmt"
	"os"
	"time"

	"github.com/breakthrough-pulse/bpulse-platform/services/platform/internal/migrate"
)

func main() {
	dir := flag.String("dir", "database/migrations", "directory containing .sql migrations")
	url := flag.String("url", os.Getenv("DATABASE_URL"), "database url")
	flag.Parse()

	if *url == "" {
		fmt.Fprintln(os.Stderr, "DATABASE_URL is required")
		os.Exit(1)
	}

	ctx, cancel := context.WithTimeout(context.Background(), 5*time.Minute)
	defer cancel()

	res, err := migrate.Apply(ctx, *url, *dir)
	if err != nil {
		fmt.Fprintln(os.Stderr, "migrate: "+err.Error())
		os.Exit(1)
	}

	for _, name := range res.Applied {
		fmt.Println("applied", name)
	}
	fmt.Printf("%d migration(s) present, %d already applied, %d applied now\n",
		res.Present, res.Already, len(res.Applied))
}
