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

var BackupAlreadyRunningError = stderrors.New("backup already running")

//counterfeiter:generate -o ../mocks/backup-trigger.go --fake-name BackupTrigger . BackupTrigger

// BackupTrigger starts a backup in the background and returns immediately.
type BackupTrigger interface {
	// TriggerBackup starts the backup in the background. It returns
	// BackupAlreadyRunningError when a backup is already running.
	TriggerBackup(ctx context.Context, target v1.BackupSpec) error
}

// BackupExectuorTrigger is the only-once backup executor: synchronous Backup for the cron,
// background TriggerBackup for per-host HTTP triggers.
type BackupExectuorTrigger interface {
	BackupExectuor
	BackupTrigger
}

func NewBackupExectuorOnlyOnce(
	backupExectuor BackupExectuor,
) BackupExectuorTrigger {
	return &backupExectuorOnlyOnce{
		backupExectuor: backupExectuor,
	}
}

type backupExectuorOnlyOnce struct {
	mux            sync.Mutex
	running        bool
	backupExectuor BackupExectuor
}

func (b *backupExectuorOnlyOnce) Backup(ctx context.Context, target v1.BackupSpec) error {
	if err := b.acquire(); err != nil {
		return err
	}
	defer b.release()
	return b.backupExectuor.Backup(ctx, target)
}

func (b *backupExectuorOnlyOnce) TriggerBackup(ctx context.Context, target v1.BackupSpec) error {
	if err := b.acquire(); err != nil {
		return err
	}
	backgroundRunner := run.NewBackgroundRunner(ctx)
	if err := backgroundRunner.Run(func(ctx context.Context) error {
		defer b.release()
		if err := b.backupExectuor.Backup(ctx, target); err != nil {
			return errors.Wrapf(ctx, err, "backup %s failed", target.Host)
		}
		glog.V(2).Infof("backup %s completed", target.Host)
		return nil
	}); err != nil {
		b.release()
		return errors.Wrapf(ctx, err, "trigger backup %s failed", target.Host)
	}
	return nil
}

func (b *backupExectuorOnlyOnce) acquire() error {
	b.mux.Lock()
	defer b.mux.Unlock()
	if b.running {
		return BackupAlreadyRunningError
	}
	b.running = true
	return nil
}

func (b *backupExectuorOnlyOnce) release() {
	b.mux.Lock()
	b.running = false
	b.mux.Unlock()
}
