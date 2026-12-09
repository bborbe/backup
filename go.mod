module github.com/bborbe/backup

go 1.27.5

require (
	github.com/bborbe/collection v1.21.10
	github.com/bborbe/cron v1.9.13
	github.com/bborbe/errors v1.7.2
	github.com/bborbe/http v1.29.0
	github.com/bborbe/k8s v1.17.1
	github.com/bborbe/log v1.7.11
	github.com/bborbe/run v1.13.1
	github.com/bborbe/sentry v1.11.2
	github.com/bborbe/service v1.12.3
	github.com/bborbe/time v1.27.31
	github.com/bborbe/validation v1.5.13
	github.com/getsentry/sentry-go v0.50.0
	github.com/golang/glog v1.2.5
	github.com/gorilla/mux v1.8.1
	github.com/onsi/ginkgo/v2 v2.36.0
	github.com/onsi/gomega v1.45.0
	github.com/prometheus/client_golang v1.25.0
	k8s.io/apiextensions-apiserver v0.37.3
	k8s.io/apimachinery v0.37.3
	k8s.io/client-go v0.37.3
	sigs.k8s.io/structured-merge-diff/v6 v6.4.2
)

require (
	github.com/Masterminds/semver/v3 v3.5.0 // indirect
	github.com/bborbe/argument/v2 v2.13.14 // indirect
	github.com/bborbe/kv v1.21.32 // indirect
	github.com/bborbe/math v1.4.22 // indirect
	github.com/bborbe/parse v1.12.10 // indirect
	github.com/beorn7/perks v1.0.1 // indirect
	github.com/cespare/xxhash/v2 v2.3.0 // indirect
	github.com/davecgh/go-spew v1.1.2-0.20180830191138-d8f796af33cc // indirect
	github.com/emicklei/go-restful/v3 v3.14.0 // indirect
	github.com/fxamacker/cbor/v2 v2.10.0 // indirect
	github.com/go-logr/logr v1.4.4 // indirect
	github.com/go-openapi/jsonpointer v1.0.4 // indirect
	github.com/go-openapi/jsonreference v1.0.3 // indirect
	github.com/go-openapi/swag v0.29.3 // indirect
	github.com/go-openapi/swag/cmdutils v0.29.3 // indirect
	github.com/go-openapi/swag/conv v0.29.3 // indirect
	github.com/go-openapi/swag/fileutils v0.29.3 // indirect
	github.com/go-openapi/swag/jsonutils v0.29.3 // indirect
	github.com/go-openapi/swag/loading v0.29.3 // indirect
	github.com/go-openapi/swag/mangling v0.29.3 // indirect
	github.com/go-openapi/swag/netutils v0.29.3 // indirect
	github.com/go-openapi/swag/pools v0.29.3 // indirect
	github.com/go-openapi/swag/stringutils v0.29.3 // indirect
	github.com/go-openapi/swag/typeutils v0.29.3 // indirect
	github.com/go-openapi/swag/yamlutils v0.29.3 // indirect
	github.com/go-task/slim-sprig/v3 v3.0.0 // indirect
	github.com/google/gnostic-models v0.7.2 // indirect
	github.com/google/go-cmp v0.7.0 // indirect
	github.com/google/pprof v0.0.0-20261207092506-5fc685c84086 // indirect
	github.com/google/uuid v1.6.0 // indirect
	github.com/json-iterator/go v1.1.12 // indirect
	github.com/modern-go/concurrent v0.0.0-20180306012644-bacd9c7ef1dd // indirect
	github.com/modern-go/reflect2 v1.0.3-0.20250322232337-35a7c28c31ee // indirect
	github.com/munnerz/goautoneg v0.0.0-20191010083416-a7dc8b61c822 // indirect
	github.com/pandatix/go-abnf v0.5.5 // indirect
	github.com/pkg/errors v0.9.1 // indirect
	github.com/pmezard/go-difflib v1.0.1-0.20181226105442-5d4384ee4fb2 // indirect
	github.com/prometheus/client_model v0.6.3 // indirect
	github.com/prometheus/common v0.74.0 // indirect
	github.com/prometheus/procfs v0.23.0 // indirect
	github.com/robfig/cron/v3 v3.0.1 // indirect
	github.com/spf13/pflag v1.1.0 // indirect
	github.com/x448/float16 v0.8.4 // indirect
	go.yaml.in/yaml/v2 v2.4.5 // indirect
	go.yaml.in/yaml/v3 v3.0.6 // indirect
	golang.org/x/mod v0.43.0 // indirect
	golang.org/x/net v0.63.0 // indirect
	golang.org/x/oauth2 v0.38.0 // indirect
	golang.org/x/sync v0.25.0 // indirect
	golang.org/x/sys v0.50.0 // indirect
	golang.org/x/term v0.48.0 // indirect
	golang.org/x/text v0.44.0 // indirect
	golang.org/x/time v0.16.0 // indirect
	golang.org/x/tools v0.53.0 // indirect
	google.golang.org/protobuf v1.36.12 // indirect
	gopkg.in/evanphx/json-patch.v4 v4.13.0 // indirect
	gopkg.in/inf.v0 v0.9.1 // indirect
	k8s.io/api v0.37.3 // indirect
	k8s.io/klog/v2 v2.140.0 // indirect
	k8s.io/kube-openapi v0.0.0-20260721132016-d427ff9ee9ad // indirect
	k8s.io/utils v0.0.0-20261203222508-229abab9d2c4 // indirect
	sigs.k8s.io/json v0.0.0-20260909141634-11ed52e25bc5 // indirect
	sigs.k8s.io/randfill v1.0.0 // indirect
	sigs.k8s.io/yaml v1.6.0 // indirect
)

exclude cloud.google.com/go v0.26.0

// kube-openapi builds from 2026-10 onward migrate to structured-merge-diff/v7,
// which is incompatible with the k8s.io v0.37.2 stack (managedfields type
// mismatch in k8s.io/apimachinery). Mirrors the excludes in
// github.com/bborbe/k8s so `go get -u ./...` cannot reintroduce them.
exclude (
	k8s.io/kube-openapi v0.0.0-20261007072838-e2e80c32a35f
	k8s.io/kube-openapi v0.0.0-20261014044854-ca3452a79603
	k8s.io/kube-openapi v0.0.0-20261104182252-5bee61fc5225
	k8s.io/kube-openapi v0.0.0-20261124193638-7c5f465a2be7
)
