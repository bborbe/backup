// Copyright (c) 2025 Benjamin Borbe All rights reserved.
// Use of this source code is governed by a BSD-style
// license that can be found in the LICENSE file.

package pkg

import (
	"context"
	stderrors "errors"
	"sync"

	"github.com/bborbe/errors"
	"github.com/bborbe/run"
	"github.com/golang/glog"

	v1 "github.com/bborbe/backup/k8s/apis/backup.benjamin-borbe.de/v1"
)

var CleanupAlreadyRunningError = stderrors.New("cleanup already running")

//counterfeiter:generate -o ../mocks/cleanup-trigger.go --fake-name CleanupTrigger . CleanupTrigger

// CleanupTrigger starts a cleanup in the background and returns immediately.
type CleanupTrigger interface {
	// TriggerCleanup starts the cleanup in the background. It returns
	// CleanupAlreadyRunningError when a cleanup is already running.
	TriggerCleanup(ctx context.Context, backupHost v1.BackupHost) error
}

// BackupCleanerTrigger is the only-once cleaner: synchronous Clean for the cron, background
// TriggerCleanup for per-host HTTP triggers.
type BackupCleanerTrigger interface {
	BackupCleaner
	CleanupTrigger
}

func NewBackupCleanerOnlyOnce(
	backupCleaner BackupCleaner,
) BackupCleanerTrigger {
	return &backupCleanerOnlyOnce{
		backupCleaner: backupCleaner,
	}
}

type backupCleanerOnlyOnce struct {
	mux           sync.Mutex
	running       bool
	backupCleaner BackupCleaner
}

func (b *backupCleanerOnlyOnce) Clean(ctx context.Context, backupHost v1.BackupHost) error {
	if err := b.acquire(); err != nil {
		return err
	}
	defer b.release()
	return b.backupCleaner.Clean(ctx, backupHost)
}

func (b *backupCleanerOnlyOnce) TriggerCleanup(
	ctx context.Context,
	backupHost v1.BackupHost,
) error {
	if err := b.acquire(); err != nil {
		return err
	}
	backgroundRunner := run.NewBackgroundRunner(ctx)
	if err := backgroundRunner.Run(func(ctx context.Context) error {
		defer b.release()
		if err := b.backupCleaner.Clean(ctx, backupHost); err != nil {
			return errors.Wrapf(ctx, err, "cleanup %s failed", backupHost)
		}
		glog.V(2).Infof("cleanup %s completed", backupHost)
		return nil
	}); err != nil {
		b.release()
		return errors.Wrapf(ctx, err, "trigger cleanup %s failed", backupHost)
	}
	return nil
}

func (b *backupCleanerOnlyOnce) acquire() error {
	b.mux.Lock()
	defer b.mux.Unlock()
	if b.running {
		return CleanupAlreadyRunningError
	}
	b.running = true
	return nil
}

func (b *backupCleanerOnlyOnce) release() {
	b.mux.Lock()
	b.running = false
	b.mux.Unlock()
}
