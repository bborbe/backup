// Copyright (c) 2025 Benjamin Borbe All rights reserved.
// Use of this source code is governed by a BSD-style
// license that can be found in the LICENSE file.

package handler

import (
	"context"
	"errors"
	"net/http"

	bberrors "github.com/bborbe/errors"
	libhttp "github.com/bborbe/http"
	"github.com/gorilla/mux"

	"github.com/bborbe/backup/pkg"
)

// ErrorCodeCleanupAlreadyRunning is the stable, machine-readable error code returned when a
// cleanup trigger is refused because a cleanup for the same host is already in flight.
const ErrorCodeCleanupAlreadyRunning = "CLEANUP_ALREADY_RUNNING"

func NewCleanupHandler(
	targetFinder pkg.TargetFinder,
	cleanupTrigger pkg.CleanupTrigger,
) libhttp.WithError {
	return libhttp.WithErrorFunc(
		func(ctx context.Context, resp http.ResponseWriter, req *http.Request) error {
			vars := mux.Vars(req)
			target, err := targetFinder.Target(ctx, vars["name"])
			if err != nil {
				return err
			}
			// Detach from the request context: the cleanup outlives the HTTP response.
			if err := cleanupTrigger.TriggerCleanup(
				context.WithoutCancel(ctx),
				target.Spec.Host,
			); err != nil {
				if errors.Is(err, pkg.CleanupAlreadyRunningError) {
					return libhttp.WrapWithCode(
						bberrors.Errorf(ctx, "cleanup for %s is already running", target.Spec.Host),
						ErrorCodeCleanupAlreadyRunning,
						http.StatusConflict,
					)
				}
				return bberrors.Wrapf(ctx, err, "cleanup %s failed", target.Name)
			}
			libhttp.WriteAndGlog(resp, "cleanup %s triggered", target.Name)
			return nil
		},
	)
}
